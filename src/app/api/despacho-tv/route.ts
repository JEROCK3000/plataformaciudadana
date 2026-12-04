import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { getSession } from '@/lib/auth/session';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    let tenantId = session.tenantId;
    if (session.role === 'SUPERADMIN' && !tenantId) {
      const cookieStore = await cookies();
      const overrideSlug = cookieStore.get('superadmin_tenant_override')?.value;
      const tenant = overrideSlug
        ? await prisma.tenant.findUnique({ where: { slug: overrideSlug } })
        : await prisma.tenant.findFirst({ where: { isActive: true } });
      tenantId = tenant?.id ?? null;
    }

    if (!tenantId) {
      return NextResponse.json({ error: 'Tenant no disponible' }, { status: 400 });
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [tenant, reports, procedures, directions] = await Promise.all([
      prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { name: true, canton: true, province: true, slug: true, parishes: true, candidateName: true },
      }),
      prisma.report.findMany({
        where: { tenantId, moderationStatus: { not: 'DISCARDED' } },
        include: {
          direction: { select: { shortName: true, color: true } },
          assignedTo: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 150,
      }),
      prisma.citizenProcedure.findMany({
        where: { tenantId },
        include: {
          direction: { select: { shortName: true, color: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.municipalDirection.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    const parishesList = Array.isArray(tenant?.parishes)
      ? (tenant.parishes as string[])
      : ['Baeza', 'Cosanga', 'Cuyuja', 'Papallacta', 'San Francisco de Borja', 'Sumaco'];

    const parishStats = parishesList.map((parish) => {
      const pReports = reports.filter((r) => r.parish === parish);
      const pResolved = pReports.filter((r) => r.status === 'RESOLVED').length;
      const pUrgent = pReports.filter((r) => r.urgency === 'HIGH' && r.status !== 'RESOLVED').length;
      return {
        parish,
        total: pReports.length,
        resolved: pResolved,
        pending: pReports.length - pResolved,
        urgent: pUrgent,
      };
    });

    const directionPulse = directions.map((dir) => {
      const dReports = reports.filter((r) => r.directionId === dir.id);
      const dProcs = procedures.filter((p) => p.directionId === dir.id);
      const total = dReports.length + dProcs.length;
      const resolved =
        dReports.filter((r) => r.status === 'RESOLVED').length +
        dProcs.filter((p) => p.status === 'FINALIZADO').length;
      const overdue =
        dReports.filter(
          (r) => r.status !== 'RESOLVED' && r.status !== 'REJECTED' && r.slaDueAt && r.slaDueAt < now
        ).length +
        dProcs.filter(
          (p) => p.status !== 'FINALIZADO' && p.status !== 'RECHAZADO' && p.slaDueAt && p.slaDueAt < now
        ).length;

      return {
        id: dir.id,
        shortName: dir.shortName,
        color: dir.color,
        total,
        resolved,
        overdue,
        rate: total > 0 ? Math.round((resolved / total) * 100) : 100,
      };
    });

    const todayReports = reports.filter((r) => r.createdAt >= startOfToday).length;
    const resolvedReports = reports.filter((r) => r.status === 'RESOLVED').length;
    const urgentPending = reports.filter((r) => r.urgency === 'HIGH' && r.status !== 'RESOLVED').length;
    const activeProcedures = procedures.filter(
      (p) => p.status !== 'FINALIZADO' && p.status !== 'RECHAZADO'
    ).length;

    return NextResponse.json({
      timestamp: now.toISOString(),
      tenant: {
        name: tenant?.name || 'GAD Municipal del Cantón Quijos',
        canton: tenant?.canton || 'Quijos',
        province: tenant?.province || 'Napo',
        mayorName: tenant?.candidateName || 'Brandon Aliaga',
      },
      kpis: {
        totalReports: reports.length,
        todayReports,
        resolvedReports,
        urgentPending,
        totalProcedures: procedures.length,
        activeProcedures,
        resolutionRate: reports.length > 0 ? Math.round((resolvedReports / reports.length) * 100) : 0,
      },
      parishStats,
      directionPulse,
      recentReports: reports.slice(0, 10).map((r) => ({
        id: r.id,
        ticketCode: r.ticketCode,
        title: r.title,
        parish: r.parish,
        neighborhood: r.neighborhood,
        urgency: r.urgency,
        status: r.status,
        directionName: r.direction?.shortName || 'Por asignar',
        directionColor: r.direction?.color || '#64748b',
        assignedTo: r.assignedTo?.name || null,
        createdAt: r.createdAt.toISOString(),
      })),
      recentProcedures: procedures.slice(0, 6).map((p) => ({
        id: p.id,
        procedureCode: p.procedureCode,
        title: p.title,
        citizenName: p.citizenName,
        parish: p.parish,
        status: p.status,
        directionName: p.direction?.shortName || 'Ventanilla',
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error('Error in /api/despacho-tv:', error);
    return NextResponse.json({ error: 'Error interno al obtener telemetría' }, { status: 500 });
  }
}
