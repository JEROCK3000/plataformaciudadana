'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { Urgency, WorkOrderStatus } from '@prisma/client';

const createWorkOrderSchema = z.object({
  title: z.string().min(4).max(180),
  description: z.string().min(4).max(2500),
  parish: z.string().min(2).max(80),
  location: z.string().max(200).optional().nullable(),
  priority: z.nativeEnum(Urgency).default('MEDIUM'),
  reportId: z.string().optional().nullable(),
  directionId: z.string().min(1, 'Seleccione una dirección'),
  supervisorId: z.string().optional().nullable(),
  crewName: z.string().max(140).optional().nullable(),
  scheduledDate: z.string().optional().nullable(),
  estimatedCost: z.coerce.number().min(0).default(0),
});

export async function getWorkOrdersWorkspaceAction() {
  const { tenantId } = await requireTenantAdmin();

  const [workOrders, directions, staff, openReports, tenant] = await Promise.all([
    prisma.workOrder.findMany({
      where: { tenantId },
      include: {
        direction: { select: { id: true, shortName: true, color: true } },
        supervisor: { select: { id: true, name: true } },
        report: { select: { id: true, ticketCode: true, title: true } },
        _count: {
          select: {
            inventoryMovements: true,
            fuelDispatches: true,
            mobilizationOrders: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.municipalDirection.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, jobTitle: true },
      orderBy: { name: 'asc' },
    }),
    prisma.report.findMany({
      where: { tenantId, status: { in: ['RECEIVED', 'IN_REVIEW', 'IN_PROGRESS'] } },
      select: { id: true, ticketCode: true, title: true, parish: true, directionId: true },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { parishes: true, slug: true } }),
  ]);

  const parishes = Array.isArray(tenant?.parishes) ? (tenant.parishes as string[]) : ['Baeza'];
  return { success: true, workOrders, directions, staff, openReports, parishes };
}

export async function createWorkOrderAction(raw: z.input<typeof createWorkOrderSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = createWorkOrderSchema.parse(raw);

    const [tenant, count] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.workOrder.count({ where: { tenantId } }),
    ]);

    const prefix = (tenant?.slug || 'GAD').slice(0, 3).toUpperCase();
    const year = new Date().getFullYear();
    const orderCode = `OT-${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;

    const created = await prisma.workOrder.create({
      data: {
        tenantId,
        orderCode,
        title: data.title,
        description: data.description,
        parish: data.parish,
        location: data.location || null,
        priority: data.priority,
        reportId: data.reportId || null,
        directionId: data.directionId,
        supervisorId: data.supervisorId || session.id,
        crewName: data.crewName || null,
        scheduledDate: data.scheduledDate ? new Date(data.scheduledDate) : null,
        estimatedCost: data.estimatedCost,
      },
    });

    if (data.reportId) {
      await prisma.report.updateMany({
        where: { id: data.reportId, tenantId },
        data: { status: 'IN_PROGRESS' },
      });
    }

    writeLog('AUDIT', tenantId, session.id, `Orden de Trabajo creada: ${orderCode} (${data.title})`);
    revalidatePath('/admin/ordenes-trabajo');
    revalidatePath('/admin');
    return { success: true, workOrder: created };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al crear Orden de Trabajo',
    };
  }
}

export async function updateWorkOrderStatusAction(
  id: string,
  status: WorkOrderStatus,
  notes?: string
) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const existing = await prisma.workOrder.findFirst({ where: { id, tenantId } });
    if (!existing) return { success: false, error: 'Orden de Trabajo no encontrada.' };

    await prisma.workOrder.update({
      where: { id: existing.id },
      data: {
        status,
        notes: notes !== undefined ? notes : existing.notes,
        completedAt: status === 'COMPLETADA' ? new Date() : existing.completedAt,
      },
    });

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Orden de Trabajo ${existing.orderCode} actualizada a ${status}`
    );
    revalidatePath('/admin/ordenes-trabajo');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar estado de OT',
    };
  }
}
