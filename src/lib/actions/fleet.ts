'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { FleetStatus, FleetType, FuelType } from '@prisma/client';

const upsertVehicleSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2).max(30).transform((v) => v.trim().toUpperCase()),
  plate: z.string().max(20).optional().nullable(),
  name: z.string().min(3).max(140),
  brand: z.string().min(2).max(60),
  model: z.string().min(1).max(60),
  year: z.coerce.number().int().min(1970).max(2035).optional().nullable(),
  type: z.nativeEnum(FleetType),
  status: z.nativeEnum(FleetStatus).default('OPERATIVO'),
  fuelType: z.nativeEnum(FuelType).default('DIESEL'),
  meterUnit: z.enum(['KM', 'HORAS']).default('KM'),
  currentMeter: z.coerce.number().min(0).default(0),
  nextServiceMeter: z.coerce.number().min(0).optional().nullable(),
  expectedEfficiency: z.coerce.number().positive().optional().nullable(),
  assignedDriver: z.string().max(120).optional().nullable(),
  directionId: z.string().optional().nullable(),
});

const fuelDispatchSchema = z.object({
  vehicleId: z.string().min(1),
  workOrderId: z.string().optional().nullable(),
  fuelType: z.nativeEnum(FuelType),
  gallons: z.coerce.number().positive('Los galones deben ser mayores a cero'),
  unitPrice: z.coerce.number().positive('Ingrese precio unitario válido'),
  meterReading: z.coerce.number().min(0),
  driverName: z.string().min(2).max(120),
  stationName: z.string().max(120).optional().nullable(),
});

const mobilizationSchema = z.object({
  vehicleId: z.string().min(1),
  workOrderId: z.string().optional().nullable(),
  driverName: z.string().min(2).max(120),
  destination: z.string().min(2).max(160),
  purpose: z.string().min(4).max(1000),
  departureAt: z.string().min(1),
  startMeter: z.coerce.number().min(0).optional().nullable(),
});

export async function getFleetWorkspaceAction() {
  const { tenantId } = await requireTenantAdmin();

  const [vehicles, dispatches, mobilizations, directions, workOrders] = await Promise.all([
    prisma.fleetVehicle.findMany({
      where: { tenantId, isActive: true },
      include: {
        direction: { select: { id: true, shortName: true } },
        _count: { select: { fuelDispatches: true, maintenances: true, mobilizationOrders: true } },
      },
      orderBy: { code: 'asc' },
    }),
    prisma.fuelDispatch.findMany({
      where: { tenantId },
      include: {
        vehicle: { select: { code: true, name: true, plate: true, meterUnit: true } },
        workOrder: { select: { orderCode: true } },
        authorizedBy: { select: { name: true } },
      },
      orderBy: { dispatchedAt: 'desc' },
      take: 60,
    }),
    prisma.mobilizationOrder.findMany({
      where: { tenantId },
      include: {
        vehicle: { select: { code: true, name: true, plate: true } },
        workOrder: { select: { orderCode: true } },
        authorizedBy: { select: { name: true } },
      },
      orderBy: { departureAt: 'desc' },
      take: 40,
    }),
    prisma.municipalDirection.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    }),
    prisma.workOrder.findMany({
      where: { tenantId, status: { in: ['PENDIENTE', 'EN_EJECUCION'] } },
      select: { id: true, orderCode: true, title: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const totalGallons = dispatches.reduce((acc, d) => acc + d.gallons, 0);
  const totalFuelSpend = dispatches.reduce((acc, d) => acc + d.totalCost, 0);
  const anomaliesCount = dispatches.filter((d) => d.isAnomaly).length;
  const maintenanceDueCount = vehicles.filter(
    (v) => v.nextServiceMeter !== null && v.currentMeter >= v.nextServiceMeter - (v.meterUnit === 'HORAS' ? 25 : 500)
  ).length;

  return {
    success: true,
    vehicles,
    dispatches,
    mobilizations,
    directions,
    workOrders,
    summary: {
      totalVehicles: vehicles.length,
      operationalCount: vehicles.filter((v) => v.status === 'OPERATIVO').length,
      totalGallons: Number(totalGallons.toFixed(1)),
      totalFuelSpend: Number(totalFuelSpend.toFixed(2)),
      anomaliesCount,
      maintenanceDueCount,
    },
  };
}

export async function upsertVehicleAction(raw: z.input<typeof upsertVehicleSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = upsertVehicleSchema.parse(raw);

    let saved;
    if (data.id) {
      const existing = await prisma.fleetVehicle.findFirst({ where: { id: data.id, tenantId } });
      if (!existing) return { success: false, error: 'Unidad no encontrada.' };

      saved = await prisma.fleetVehicle.update({
        where: { id: data.id },
        data: {
          code: data.code,
          plate: data.plate || null,
          name: data.name,
          brand: data.brand,
          model: data.model,
          year: data.year || null,
          type: data.type,
          status: data.status,
          fuelType: data.fuelType,
          meterUnit: data.meterUnit,
          currentMeter: data.currentMeter,
          nextServiceMeter: data.nextServiceMeter ?? null,
          expectedEfficiency: data.expectedEfficiency ?? null,
          assignedDriver: data.assignedDriver || null,
          directionId: data.directionId || null,
        },
      });
    } else {
      saved = await prisma.fleetVehicle.create({
        data: {
          tenantId,
          code: data.code,
          plate: data.plate || null,
          name: data.name,
          brand: data.brand,
          model: data.model,
          year: data.year || null,
          type: data.type,
          status: data.status,
          fuelType: data.fuelType,
          meterUnit: data.meterUnit,
          currentMeter: data.currentMeter,
          nextServiceMeter: data.nextServiceMeter ?? null,
          expectedEfficiency: data.expectedEfficiency ?? null,
          assignedDriver: data.assignedDriver || null,
          directionId: data.directionId || null,
        },
      });
    }

    writeLog('AUDIT', tenantId, session.id, `Unidad de flota guardada: ${saved.code} (${saved.name})`);
    revalidatePath('/admin/flota');
    return { success: true, vehicle: saved };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al guardar unidad de flota',
    };
  }
}

export async function registerFuelDispatchAction(raw: z.input<typeof fuelDispatchSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = fuelDispatchSchema.parse(raw);

    const [vehicle, tenant, count] = await Promise.all([
      prisma.fleetVehicle.findFirst({ where: { id: data.vehicleId, tenantId } }),
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.fuelDispatch.count({ where: { tenantId } }),
    ]);

    if (!vehicle) return { success: false, error: 'Vehículo o maquinaria no encontrado.' };

    const previousMeter = vehicle.currentMeter;
    const delta = data.meterReading - previousMeter;
    let calculatedEfficiency: number | null = null;
    let isAnomaly = false;
    let anomalyReason: string | null = null;

    if (delta < 0) {
      isAnomaly = true;
      anomalyReason = `Lectura menor a la anterior (${data.meterReading} < ${previousMeter})`;
    } else if (delta > 0) {
      if (vehicle.meterUnit === 'KM') {
        // km / galón
        calculatedEfficiency = Number((delta / data.gallons).toFixed(2));
        if (vehicle.expectedEfficiency && calculatedEfficiency < vehicle.expectedEfficiency * 0.65) {
          isAnomaly = true;
          anomalyReason = `Rendimiento bajo: ${calculatedEfficiency} km/gal vs esperado ${vehicle.expectedEfficiency} km/gal`;
        }
      } else {
        // galones / hora
        calculatedEfficiency = Number((data.gallons / delta).toFixed(2));
        if (vehicle.expectedEfficiency && calculatedEfficiency > vehicle.expectedEfficiency * 1.4) {
          isAnomaly = true;
          anomalyReason = `Consumo alto: ${calculatedEfficiency} gal/h vs esperado ${vehicle.expectedEfficiency} gal/h`;
        }
      }
    }

    const totalCost = Number((data.gallons * data.unitPrice).toFixed(2));
    const prefix = (tenant?.slug || 'GAD').slice(0, 3).toUpperCase();
    const year = new Date().getFullYear();
    const voucherCode = `CMB-${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;

    await prisma.$transaction(async (tx) => {
      await tx.fuelDispatch.create({
        data: {
          tenantId,
          voucherCode,
          vehicleId: vehicle.id,
          workOrderId: data.workOrderId || null,
          fuelType: data.fuelType,
          gallons: data.gallons,
          unitPrice: data.unitPrice,
          totalCost,
          meterReading: data.meterReading,
          previousMeter,
          calculatedEfficiency,
          isAnomaly,
          anomalyReason,
          driverName: data.driverName,
          stationName: data.stationName || 'Estación de Servicio Convenio GAD',
          authorizedById: session.id,
        },
      });

      if (data.meterReading > vehicle.currentMeter) {
        await tx.fleetVehicle.update({
          where: { id: vehicle.id },
          data: { currentMeter: data.meterReading },
        });
      }

      if (data.workOrderId) {
        await tx.workOrder.updateMany({
          where: { id: data.workOrderId, tenantId },
          data: { actualCost: { increment: totalCost } },
        });
      }
    });

    writeLog(
      isAnomaly ? 'WARN' : 'AUDIT',
      tenantId,
      session.id,
      `Vale combustible ${voucherCode} (${vehicle.code}): ${data.gallons} gal ($${totalCost})${isAnomaly ? ` [ANOMALÍA: ${anomalyReason}]` : ''}`
    );

    revalidatePath('/admin/flota');
    revalidatePath('/admin/ordenes-trabajo');
    return { success: true, isAnomaly, anomalyReason };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al registrar despacho de combustible',
    };
  }
}

export async function createMobilizationOrderAction(raw: z.input<typeof mobilizationSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = mobilizationSchema.parse(raw);

    const [vehicle, tenant, count] = await Promise.all([
      prisma.fleetVehicle.findFirst({ where: { id: data.vehicleId, tenantId } }),
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.mobilizationOrder.count({ where: { tenantId } }),
    ]);

    if (!vehicle) return { success: false, error: 'Vehículo no encontrado.' };

    const prefix = (tenant?.slug || 'GAD').slice(0, 3).toUpperCase();
    const year = new Date().getFullYear();
    const orderCode = `MOV-${prefix}-${year}-${String(count + 1).padStart(4, '0')}`;

    await prisma.mobilizationOrder.create({
      data: {
        tenantId,
        orderCode,
        vehicleId: vehicle.id,
        workOrderId: data.workOrderId || null,
        driverName: data.driverName,
        destination: data.destination,
        purpose: data.purpose,
        departureAt: new Date(data.departureAt),
        startMeter: data.startMeter ?? vehicle.currentMeter,
        status: 'AUTORIZADA',
        authorizedById: session.id,
      },
    });

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Orden de movilización CGE emitida: ${orderCode} (${vehicle.code} -> ${data.destination})`
    );

    revalidatePath('/admin/flota');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al emitir orden de movilización',
    };
  }
}
