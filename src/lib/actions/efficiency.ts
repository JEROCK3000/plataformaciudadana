'use server';

import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';

export interface DirectionEfficiencyMetric {
  id: string;
  code: string;
  name: string;
  shortName: string;
  color: string;
  slaHours: number;
  directorName: string;
  totalReports: number;
  resolvedReports: number;
  inProgressReports: number;
  overdueReports: number;
  totalProcedures: number;
  completedProcedures: number;
  overdueProcedures: number;
  totalCases: number;
  totalResolved: number;
  resolutionRate: number;
  slaComplianceRate: number;
  avgResolutionHours: number;
  avgRating: number | null;
}

export interface OfficialEfficiencyMetric {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  role: string;
  directionName: string;
  assignedReports: number;
  resolvedReports: number;
  assignedProcedures: number;
  completedProcedures: number;
  totalAssigned: number;
  totalCompleted: number;
  overdueCount: number;
  efficiencyRate: number;
  avgResolutionHours: number;
  avgRating: number | null;
}

export async function getInstitutionalEfficiencyAction() {
  const { tenantId } = await requireTenantAdmin();
  const now = new Date();

  const [directions, users, reports, procedures] = await Promise.all([
    prisma.municipalDirection.findMany({
      where: { tenantId, isActive: true },
      include: { director: { select: { name: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.user.findMany({
      where: { tenantId, isActive: true },
      include: { direction: { select: { shortName: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.report.findMany({
      where: { tenantId, moderationStatus: { not: 'DISCARDED' } },
      select: {
        id: true,
        directionId: true,
        assignedToId: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        slaDueAt: true,
        citizenRating: true,
        parish: true,
      },
    }),
    prisma.citizenProcedure.findMany({
      where: { tenantId },
      select: {
        id: true,
        directionId: true,
        assignedToId: true,
        status: true,
        createdAt: true,
        completedAt: true,
        slaDueAt: true,
        citizenRating: true,
        parish: true,
      },
    }),
  ]);

  const directionMetrics: DirectionEfficiencyMetric[] = directions.map((dir) => {
    const dirReports = reports.filter((r) => r.directionId === dir.id);
    const dirProcedures = procedures.filter((p) => p.directionId === dir.id);

    const resolvedReports = dirReports.filter((r) => r.status === 'RESOLVED');
    const inProgressReports = dirReports.filter(
      (r) => r.status === 'IN_PROGRESS' || r.status === 'IN_REVIEW'
    );
    const overdueReports = dirReports.filter(
      (r) => r.status !== 'RESOLVED' && r.status !== 'REJECTED' && r.slaDueAt && r.slaDueAt < now
    );

    const completedProcedures = dirProcedures.filter((p) => p.status === 'FINALIZADO');
    const overdueProcedures = dirProcedures.filter(
      (p) => p.status !== 'FINALIZADO' && p.status !== 'RECHAZADO' && p.slaDueAt && p.slaDueAt < now
    );

    const totalCases = dirReports.length + dirProcedures.length;
    const totalResolved = resolvedReports.length + completedProcedures.length;
    const resolutionRate = totalCases > 0 ? Math.round((totalResolved / totalCases) * 100) : 0;

    // Cumplimiento SLA
    let onTimeCount = 0;
    let evaluatedSlaCount = 0;
    const resolutionHoursList: number[] = [];

    for (const r of dirReports) {
      if (r.slaDueAt) {
        evaluatedSlaCount++;
        if (r.status === 'RESOLVED' && r.resolvedAt) {
          if (r.resolvedAt <= r.slaDueAt) onTimeCount++;
        } else if (r.status !== 'REJECTED' && now <= r.slaDueAt) {
          onTimeCount++;
        }
      }
      if (r.status === 'RESOLVED' && r.resolvedAt) {
        const hrs = Math.max(0.5, (r.resolvedAt.getTime() - r.createdAt.getTime()) / 3600000);
        resolutionHoursList.push(hrs);
      }
    }

    for (const p of dirProcedures) {
      if (p.slaDueAt) {
        evaluatedSlaCount++;
        if (p.status === 'FINALIZADO' && p.completedAt) {
          if (p.completedAt <= p.slaDueAt) onTimeCount++;
        } else if (p.status !== 'RECHAZADO' && now <= p.slaDueAt) {
          onTimeCount++;
        }
      }
      if (p.status === 'FINALIZADO' && p.completedAt) {
        const hrs = Math.max(0.5, (p.completedAt.getTime() - p.createdAt.getTime()) / 3600000);
        resolutionHoursList.push(hrs);
      }
    }

    const slaComplianceRate =
      evaluatedSlaCount > 0 ? Math.round((onTimeCount / evaluatedSlaCount) * 100) : 100;

    const avgResolutionHours =
      resolutionHoursList.length > 0
        ? Number(
            (resolutionHoursList.reduce((a, b) => a + b, 0) / resolutionHoursList.length).toFixed(1)
          )
        : 0;

    const ratings = [
      ...dirReports.map((r) => r.citizenRating).filter((v): v is number => typeof v === 'number'),
      ...dirProcedures.map((p) => p.citizenRating).filter((v): v is number => typeof v === 'number'),
    ];
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
        : null;

    return {
      id: dir.id,
      code: dir.code,
      name: dir.name,
      shortName: dir.shortName,
      color: dir.color,
      slaHours: dir.slaHours,
      directorName: dir.director?.name || 'Sin asignar',
      totalReports: dirReports.length,
      resolvedReports: resolvedReports.length,
      inProgressReports: inProgressReports.length,
      overdueReports: overdueReports.length,
      totalProcedures: dirProcedures.length,
      completedProcedures: completedProcedures.length,
      overdueProcedures: overdueProcedures.length,
      totalCases,
      totalResolved,
      resolutionRate,
      slaComplianceRate,
      avgResolutionHours,
      avgRating,
    };
  });

  const officialMetrics: OfficialEfficiencyMetric[] = users.map((u) => {
    const uReports = reports.filter((r) => r.assignedToId === u.id);
    const uProcedures = procedures.filter((p) => p.assignedToId === u.id);

    const resolvedReports = uReports.filter((r) => r.status === 'RESOLVED');
    const completedProcedures = uProcedures.filter((p) => p.status === 'FINALIZADO');

    const overdueCount =
      uReports.filter(
        (r) => r.status !== 'RESOLVED' && r.status !== 'REJECTED' && r.slaDueAt && r.slaDueAt < now
      ).length +
      uProcedures.filter(
        (p) => p.status !== 'FINALIZADO' && p.status !== 'RECHAZADO' && p.slaDueAt && p.slaDueAt < now
      ).length;

    const totalAssigned = uReports.length + uProcedures.length;
    const totalCompleted = resolvedReports.length + completedProcedures.length;
    const efficiencyRate = totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 0;

    const hours: number[] = [];
    for (const r of resolvedReports) {
      if (r.resolvedAt) {
        hours.push(Math.max(0.5, (r.resolvedAt.getTime() - r.createdAt.getTime()) / 3600000));
      }
    }
    for (const p of completedProcedures) {
      if (p.completedAt) {
        hours.push(Math.max(0.5, (p.completedAt.getTime() - p.createdAt.getTime()) / 3600000));
      }
    }

    const avgResolutionHours =
      hours.length > 0 ? Number((hours.reduce((a, b) => a + b, 0) / hours.length).toFixed(1)) : 0;

    const ratings = [
      ...uReports.map((r) => r.citizenRating).filter((v): v is number => typeof v === 'number'),
      ...uProcedures.map((p) => p.citizenRating).filter((v): v is number => typeof v === 'number'),
    ];
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
        : null;

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      jobTitle: u.jobTitle || u.role,
      role: u.role,
      directionName: u.direction?.shortName || 'Transversal / Alcaldía',
      assignedReports: uReports.length,
      resolvedReports: resolvedReports.length,
      assignedProcedures: uProcedures.length,
      completedProcedures: completedProcedures.length,
      totalAssigned,
      totalCompleted,
      overdueCount,
      efficiencyRate,
      avgResolutionHours,
      avgRating,
    };
  });

  // Ordenar por eficiencia y volumen
  directionMetrics.sort((a, b) => b.totalCases - a.totalCases || b.resolutionRate - a.resolutionRate);
  officialMetrics.sort((a, b) => b.totalAssigned - a.totalAssigned || b.efficiencyRate - a.efficiencyRate);

  const totalReports = reports.length;
  const resolvedReports = reports.filter((r) => r.status === 'RESOLVED').length;
  const totalProcedures = procedures.length;
  const completedProcedures = procedures.filter((p) => p.status === 'FINALIZADO').length;
  const totalOverdue =
    reports.filter(
      (r) => r.status !== 'RESOLVED' && r.status !== 'REJECTED' && r.slaDueAt && r.slaDueAt < now
    ).length +
    procedures.filter(
      (p) => p.status !== 'FINALIZADO' && p.status !== 'RECHAZADO' && p.slaDueAt && p.slaDueAt < now
    ).length;

  const globalTotal = totalReports + totalProcedures;
  const globalResolved = resolvedReports + completedProcedures;
  const globalResolutionRate = globalTotal > 0 ? Math.round((globalResolved / globalTotal) * 100) : 0;

  return {
    success: true,
    summary: {
      totalReports,
      resolvedReports,
      totalProcedures,
      completedProcedures,
      totalOverdue,
      globalResolutionRate,
      activeDirections: directions.length,
      activeOfficials: users.length,
    },
    directionMetrics,
    officialMetrics,
  };
}
