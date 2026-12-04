'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { ReportStatus } from '@prisma/client';

const directionSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2).max(40).transform((v) => v.trim().toUpperCase().replace(/\s+/g, '_')),
  name: z.string().min(3).max(160),
  shortName: z.string().min(2).max(60),
  description: z.string().max(1000).optional().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#059669'),
  slaHours: z.coerce.number().int().min(1).max(720).default(72),
  directorId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export async function getDirectionsWithMetricsAction() {
  const { tenantId } = await requireTenantAdmin();

  const [directions, staff] = await Promise.all([
    prisma.municipalDirection.findMany({
      where: { tenantId },
      include: {
        director: { select: { id: true, name: true, email: true, jobTitle: true } },
        _count: {
          select: {
            staff: true,
            reports: true,
            procedures: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, email: true, role: true, jobTitle: true, directionId: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  const resolvedByDir = await prisma.report.groupBy({
    by: ['directionId'],
    where: { tenantId, status: 'RESOLVED', directionId: { not: null } },
    _count: { id: true },
  });
  const resolvedMap = new Map(resolvedByDir.map((r) => [r.directionId, r._count.id]));

  const enriched = directions.map((d) => ({
    ...d,
    resolvedReports: resolvedMap.get(d.id) ?? 0,
  }));

  return { success: true, directions: enriched, staff };
}

export async function upsertDirectionAction(raw: z.input<typeof directionSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin(['SUPERADMIN', 'ADMIN', 'ALCALDE']);
    const data = directionSchema.parse(raw);

    let saved;
    if (data.id) {
      const existing = await prisma.municipalDirection.findFirst({
        where: { id: data.id, tenantId },
      });
      if (!existing) {
        return { success: false, error: 'Dirección no encontrada en este municipio.' };
      }

      saved = await prisma.municipalDirection.update({
        where: { id: data.id },
        data: {
          code: data.code,
          name: data.name,
          shortName: data.shortName,
          description: data.description || null,
          color: data.color,
          slaHours: data.slaHours,
          directorId: data.directorId || null,
          isActive: data.isActive,
        },
      });
    } else {
      saved = await prisma.municipalDirection.create({
        data: {
          tenantId,
          code: data.code,
          name: data.name,
          shortName: data.shortName,
          description: data.description || null,
          color: data.color,
          slaHours: data.slaHours,
          directorId: data.directorId || null,
          isActive: data.isActive,
        },
      });
    }

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `${data.id ? 'Actualizada' : 'Creada'} Dirección GAD: ${saved.code} (${saved.name})`
    );

    revalidatePath('/admin/direcciones');
    revalidatePath('/admin');
    revalidatePath('/admin/eficiencia');
    return { success: true, direction: saved };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al guardar dirección';
    return { success: false, error: message };
  }
}

const routeReportSchema = z.object({
  reportId: z.string().min(1),
  directionId: z.string().min(1),
  assignedToId: z.string().optional().nullable(),
  newStatus: z.nativeEnum(ReportStatus).optional(),
  note: z.string().min(3, 'Ingrese una nota técnica o instrucción de derivación').max(2000),
  isPublic: z.boolean().default(true),
});

export async function routeReportToDirectionAction(raw: z.input<typeof routeReportSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = routeReportSchema.parse(raw);

    const [report, targetDirection] = await Promise.all([
      prisma.report.findFirst({ where: { id: data.reportId, tenantId } }),
      prisma.municipalDirection.findFirst({ where: { id: data.directionId, tenantId } }),
    ]);

    if (!report) return { success: false, error: 'Reporte no encontrado.' };
    if (!targetDirection) return { success: false, error: 'Dirección destino no válida.' };

    const nextStatus = data.newStatus ?? (report.status === 'RECEIVED' ? 'IN_REVIEW' : report.status);
    const slaDueAt = new Date(Date.now() + targetDirection.slaHours * 60 * 60 * 1000);

    const isReassignment = report.directionId && report.directionId !== targetDirection.id;
    const actionLabel = isReassignment ? 'REASIGNADO' : 'DERIVADO';

    await prisma.$transaction([
      prisma.report.update({
        where: { id: report.id },
        data: {
          directionId: targetDirection.id,
          assignedToId: data.assignedToId || targetDirection.directorId || null,
          status: nextStatus,
          slaDueAt: report.slaDueAt ?? slaDueAt,
          firstResponseAt: report.firstResponseAt ?? new Date(),
          resolvedAt: nextStatus === 'RESOLVED' ? new Date() : report.resolvedAt,
        },
      }),
      prisma.reportRoutingLog.create({
        data: {
          tenantId,
          reportId: report.id,
          fromDirectionId: report.directionId,
          toDirectionId: targetDirection.id,
          assignedToId: data.assignedToId || targetDirection.directorId || null,
          performedById: session.id,
          action: actionLabel,
          previousStatus: report.status,
          newStatus: nextStatus,
          note: data.note,
          isPublic: data.isPublic,
        },
      }),
    ]);

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Reporte ${report.ticketCode || report.id} ${actionLabel} a ${targetDirection.shortName} (Estado: ${nextStatus})`
    );

    revalidatePath('/admin');
    revalidatePath(`/admin/report/${report.id}`);
    revalidatePath(`/report/${report.id}`);
    revalidatePath('/admin/eficiencia');
    revalidatePath('/admin/despacho-tv');
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al derivar reporte';
    return { success: false, error: message };
  }
}

export async function getReportRoutingContextAction(reportId: string) {
  const { tenantId } = await requireTenantAdmin();

  const [report, directions, staff, logs] = await Promise.all([
    prisma.report.findFirst({
      where: { id: reportId, tenantId },
      include: {
        direction: true,
        assignedTo: { select: { id: true, name: true, jobTitle: true } },
      },
    }),
    prisma.municipalDirection.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, jobTitle: true, directionId: true, role: true },
      orderBy: { name: 'asc' },
    }),
    prisma.reportRoutingLog.findMany({
      where: { tenantId, reportId },
      include: {
        fromDirection: { select: { shortName: true } },
        toDirection: { select: { shortName: true, color: true } },
        assignedTo: { select: { name: true } },
        performedBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { success: true, report, directions, staff, logs };
}
