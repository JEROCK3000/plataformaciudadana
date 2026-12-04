'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { ProcedureStatus, Urgency } from '@prisma/client';

const createProcedureSchema = z.object({
  catalogId: z.string().optional().nullable(),
  directionId: z.string().min(1, 'Seleccione una dirección responsable'),
  assignedToId: z.string().optional().nullable(),
  title: z.string().min(4, 'Ingrese un título descriptivo').max(180),
  description: z.string().max(2000).optional().nullable(),
  citizenName: z.string().min(3, 'Ingrese el nombre completo del ciudadano').max(140),
  citizenCedula: z.string().min(10, 'Ingrese una cédula o RUC válido').max(13),
  citizenEmail: z.string().email().optional().or(z.literal('')).nullable(),
  citizenPhone: z.string().max(20).optional().nullable(),
  parish: z.string().min(2).max(80).default('Baeza'),
  priority: z.nativeEnum(Urgency).default('MEDIUM'),
});

const updateProcedureSchema = z.object({
  id: z.string().min(1),
  status: z.nativeEnum(ProcedureStatus),
  directionId: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  note: z.string().min(3, 'Ingrese una observación de avance').max(2000),
  resolutionNotes: z.string().max(2000).optional().nullable(),
  isPublic: z.boolean().default(true),
});

async function generateProcedureCode(tenantId: string, tenantSlug: string): Promise<string> {
  const prefix = tenantSlug.slice(0, 3).toUpperCase();
  const year = new Date().getFullYear();
  const count = await prisma.citizenProcedure.count({ where: { tenantId } });
  const seq = String(count + 1).padStart(4, '0');
  return `TRM-${prefix}-${year}-${seq}`;
}

export async function getProceduresWorkspaceAction() {
  const { tenantId } = await requireTenantAdmin();

  const [procedures, catalog, directions, staff, tenant] = await Promise.all([
    prisma.citizenProcedure.findMany({
      where: { tenantId },
      include: {
        catalog: { select: { id: true, name: true, code: true, feeAmount: true, estimatedDays: true } },
        direction: { select: { id: true, shortName: true, name: true, color: true } },
        assignedTo: { select: { id: true, name: true, jobTitle: true } },
        history: {
          include: { performedBy: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.municipalProcedureCatalog.findMany({
      where: { tenantId, isActive: true },
      include: { direction: { select: { id: true, shortName: true } } },
      orderBy: { name: 'asc' },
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
    prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { parishes: true, slug: true, name: true },
    }),
  ]);

  const parishes = Array.isArray(tenant?.parishes) ? (tenant.parishes as string[]) : ['Baeza'];

  return {
    success: true,
    procedures,
    catalog,
    directions,
    staff,
    parishes,
  };
}

export async function createProcedureAction(raw: z.input<typeof createProcedureSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = createProcedureSchema.parse(raw);

    const [tenant, direction, catalogItem] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.municipalDirection.findFirst({ where: { id: data.directionId, tenantId } }),
      data.catalogId
        ? prisma.municipalProcedureCatalog.findFirst({ where: { id: data.catalogId, tenantId } })
        : Promise.resolve(null),
    ]);

    if (!direction) return { success: false, error: 'Dirección responsable no válida.' };

    const procedureCode = await generateProcedureCode(tenantId, tenant?.slug || 'GAD');
    const slaHours = catalogItem ? catalogItem.estimatedDays * 24 : direction.slaHours;
    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const created = await prisma.citizenProcedure.create({
      data: {
        tenantId,
        procedureCode,
        catalogId: catalogItem?.id ?? null,
        directionId: direction.id,
        assignedToId: data.assignedToId || direction.directorId || null,
        title: data.title,
        description: data.description || null,
        citizenName: data.citizenName,
        citizenCedula: data.citizenCedula.trim(),
        citizenEmail: data.citizenEmail || null,
        citizenPhone: data.citizenPhone || null,
        parish: data.parish,
        status: 'INGRESADO',
        priority: data.priority,
        slaDueAt,
        history: {
          create: {
            status: 'INGRESADO',
            note: `Trámite ingresado y derivado automáticamente a ${direction.shortName}.`,
            performedById: session.id,
            isPublic: true,
          },
        },
      },
    });

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Nuevo trámite registrado: ${created.procedureCode} -> ${direction.shortName}`
    );

    revalidatePath('/admin/tramites');
    revalidatePath('/admin/eficiencia');
    revalidatePath('/admin/despacho-tv');
    return { success: true, procedure: created };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al crear el trámite';
    return { success: false, error: message };
  }
}

export async function updateProcedureStatusAction(raw: z.input<typeof updateProcedureSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = updateProcedureSchema.parse(raw);

    const existing = await prisma.citizenProcedure.findFirst({
      where: { id: data.id, tenantId },
    });

    if (!existing) return { success: false, error: 'Trámite no encontrado.' };

    const isDone = data.status === 'FINALIZADO';

    await prisma.$transaction([
      prisma.citizenProcedure.update({
        where: { id: existing.id },
        data: {
          status: data.status,
          directionId: data.directionId || existing.directionId,
          assignedToId: data.assignedToId !== undefined ? data.assignedToId || null : existing.assignedToId,
          resolutionNotes: data.resolutionNotes ?? existing.resolutionNotes,
          completedAt: isDone ? new Date() : existing.completedAt,
        },
      }),
      prisma.procedureHistory.create({
        data: {
          procedureId: existing.id,
          status: data.status,
          note: data.note,
          performedById: session.id,
          isPublic: data.isPublic,
        },
      }),
    ]);

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Trámite ${existing.procedureCode} actualizado a estado ${data.status}`
    );

    revalidatePath('/admin/tramites');
    revalidatePath('/admin/eficiencia');
    revalidatePath('/admin/despacho-tv');
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al actualizar trámite';
    return { success: false, error: message };
  }
}

// Consulta pública de trámite por código (para portal ciudadano)
export async function lookupPublicProcedureAction(tenantSlug: string, code: string) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return { success: false, error: 'Ingrese un código de trámite.' };

  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug }, select: { id: true } });
  if (!tenant) return { success: false, error: 'Municipio no encontrado.' };

  const procedure = await prisma.citizenProcedure.findFirst({
    where: { tenantId: tenant.id, procedureCode: cleanCode },
    select: {
      procedureCode: true,
      title: true,
      status: true,
      parish: true,
      createdAt: true,
      slaDueAt: true,
      completedAt: true,
      resolutionNotes: true,
      direction: { select: { name: true, shortName: true } },
      history: {
        where: { isPublic: true },
        select: { id: true, status: true, note: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!procedure) return { success: false, error: 'No se encontró ningún trámite con ese código.' };
  return { success: true, procedure };
}
