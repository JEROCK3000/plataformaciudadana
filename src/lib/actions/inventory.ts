'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { InventoryCategory, InventoryMovementType } from '@prisma/client';

const upsertItemSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(2).max(40).transform((v) => v.trim().toUpperCase()),
  name: z.string().min(3).max(160),
  category: z.nativeEnum(InventoryCategory),
  warehouseName: z.string().min(2).max(100),
  unit: z.string().min(1).max(40),
  currentStock: z.coerce.number().min(0).default(0),
  minStock: z.coerce.number().min(0).default(5),
  unitCost: z.coerce.number().min(0).default(0),
  locationBin: z.string().max(40).optional().nullable(),
});

const movementSchema = z.object({
  itemId: z.string().min(1),
  type: z.nativeEnum(InventoryMovementType),
  quantity: z.coerce.number().positive('La cantidad debe ser mayor a cero'),
  unitCost: z.coerce.number().min(0).optional(),
  workOrderId: z.string().optional().nullable(),
  vehicleId: z.string().optional().nullable(),
  recipientName: z.string().max(120).optional().nullable(),
  documentRef: z.string().max(80).optional().nullable(),
  note: z.string().max(1000).optional().nullable(),
});

export async function getInventoryWorkspaceAction() {
  const { tenantId } = await requireTenantAdmin();

  const [items, movements, workOrders, vehicles] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    }),
    prisma.inventoryMovement.findMany({
      where: { tenantId },
      include: {
        item: { select: { sku: true, name: true, unit: true, category: true } },
        workOrder: { select: { orderCode: true, title: true } },
        vehicle: { select: { code: true, name: true } },
        performedBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
    prisma.workOrder.findMany({
      where: { tenantId, status: { in: ['PENDIENTE', 'EN_EJECUCION', 'PAUSADA'] } },
      select: { id: true, orderCode: true, title: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.fleetVehicle.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true, plate: true },
      orderBy: { code: 'asc' },
    }),
  ]);

  const totalValuation = items.reduce((acc, i) => acc + i.currentStock * i.unitCost, 0);
  const lowStockCount = items.filter((i) => i.currentStock <= i.minStock).length;

  return {
    success: true,
    items,
    movements,
    workOrders,
    vehicles,
    summary: {
      totalItems: items.length,
      lowStockCount,
      totalValuation: Number(totalValuation.toFixed(2)),
      warehousesCount: new Set(items.map((i) => i.warehouseName)).size,
    },
  };
}

export async function upsertInventoryItemAction(raw: z.input<typeof upsertItemSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = upsertItemSchema.parse(raw);

    let saved;
    if (data.id) {
      const existing = await prisma.inventoryItem.findFirst({ where: { id: data.id, tenantId } });
      if (!existing) return { success: false, error: 'Ítem no encontrado en bodega.' };

      saved = await prisma.inventoryItem.update({
        where: { id: data.id },
        data: {
          sku: data.sku,
          name: data.name,
          category: data.category,
          warehouseName: data.warehouseName,
          unit: data.unit,
          minStock: data.minStock,
          unitCost: data.unitCost,
          locationBin: data.locationBin || null,
        },
      });
    } else {
      saved = await prisma.inventoryItem.create({
        data: {
          tenantId,
          sku: data.sku,
          name: data.name,
          category: data.category,
          warehouseName: data.warehouseName,
          unit: data.unit,
          currentStock: data.currentStock,
          minStock: data.minStock,
          unitCost: data.unitCost,
          locationBin: data.locationBin || null,
        },
      });
    }

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `${data.id ? 'Actualizado' : 'Registrado'} ítem de bodega: ${saved.sku} (${saved.name})`
    );

    revalidatePath('/admin/bodega');
    return { success: true, item: saved };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al guardar ítem de inventario',
    };
  }
}

export async function registerInventoryMovementAction(raw: z.input<typeof movementSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = movementSchema.parse(raw);

    const item = await prisma.inventoryItem.findFirst({
      where: { id: data.itemId, tenantId },
    });
    if (!item) return { success: false, error: 'Ítem no encontrado en inventario.' };

    if (data.type === 'EGRESO_OT' && !data.workOrderId && !data.vehicleId) {
      return {
        success: false,
        error: 'Todo egreso operativo debe estar vinculado a una Orden de Trabajo (OT) o a un Vehículo/Maquinaria.',
      };
    }

    const isOutbound = data.type === 'EGRESO_OT' || data.type === 'EGRESO_INTERNO';
    if (isOutbound && item.currentStock < data.quantity) {
      return {
        success: false,
        error: `Stock insuficiente. Disponible: ${item.currentStock} ${item.unit}.`,
      };
    }

    const nextBalance =
      data.type === 'INGRESO'
        ? item.currentStock + data.quantity
        : isOutbound
        ? item.currentStock - data.quantity
        : data.quantity; // AJUSTE establece nuevo saldo

    const effectiveUnitCost = data.unitCost ?? item.unitCost;
    const totalCost = Number((data.quantity * effectiveUnitCost).toFixed(2));

    await prisma.$transaction(async (tx) => {
      await tx.inventoryItem.update({
        where: { id: item.id },
        data: {
          currentStock: nextBalance,
          unitCost: data.type === 'INGRESO' && data.unitCost ? data.unitCost : item.unitCost,
        },
      });

      await tx.inventoryMovement.create({
        data: {
          tenantId,
          itemId: item.id,
          type: data.type,
          quantity: data.quantity,
          unitCost: effectiveUnitCost,
          totalCost,
          balanceAfter: nextBalance,
          workOrderId: data.workOrderId || null,
          vehicleId: data.vehicleId || null,
          recipientName: data.recipientName || null,
          documentRef: data.documentRef || null,
          note: data.note || null,
          performedById: session.id,
        },
      });

      // Sumar costo real a la Orden de Trabajo si fue egreso a OT
      if (data.type === 'EGRESO_OT' && data.workOrderId) {
        await tx.workOrder.updateMany({
          where: { id: data.workOrderId, tenantId },
          data: { actualCost: { increment: totalCost } },
        });
      }
    });

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Kardex ${data.type}: ${item.sku} cant=${data.quantity} saldo=${nextBalance} ($${totalCost})`
    );

    revalidatePath('/admin/bodega');
    revalidatePath('/admin/ordenes-trabajo');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al registrar movimiento Kardex',
    };
  }
}
