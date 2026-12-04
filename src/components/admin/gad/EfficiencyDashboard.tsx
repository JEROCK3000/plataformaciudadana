'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  ArrowLeft,
  Download,
  Building2,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Star,
  ClipboardList,
  FileText,
} from 'lucide-react';
import type {
  DirectionEfficiencyMetric,
  OfficialEfficiencyMetric,
} from '@/lib/actions/efficiency';

interface Summary {
  totalReports: number;
  resolvedReports: number;
  totalProcedures: number;
  completedProcedures: number;
  totalOverdue: number;
  globalResolutionRate: number;
  activeDirections: number;
  activeOfficials: number;
}

export default function EfficiencyDashboard({
  summary,
  directionMetrics,
  officialMetrics,
}: {
  summary: Summary;
  directionMetrics: DirectionEfficiencyMetric[];
  officialMetrics: OfficialEfficiencyMetric[];
}) {
  const [tab, setTab] = useState<'directions' | 'officials'>('directions');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Panel Principal
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Dashboard de Eficiencia Institucional y Desempeño
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Control ejecutivo de cumplimiento SLA, resolución de peticiones y productividad por Dirección y Funcionario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/reports/export/rendicion-cuentas-pdf"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <FileText className="w-4 h-4 text-amber-400" />
            Rendición Cuentas CPCCS (PDF)
          </a>
          <a
            href="/api/reports/export/eficiencia-excel"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            Exportar Informe (.xlsx)
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>RESOLUCIÓN GLOBAL</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.globalResolutionRate}%
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.resolvedReports + summary.completedProcedures} de{' '}
            {summary.totalReports + summary.totalProcedures} casos cerrados
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>REPORTES CIUDADANOS</span>
            <FileText className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.totalReports}
          </div>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            {summary.resolvedReports} solucionados en territorio
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>TRÁMITES VENTANILLA</span>
            <ClipboardList className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.totalProcedures}
          </div>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">
            {summary.completedProcedures} finalizados y entregados
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>ALERTAS SLA VENCIDO</span>
            <AlertTriangle
              className={`w-4 h-4 ${summary.totalOverdue > 0 ? 'text-red-500' : 'text-emerald-500'}`}
            />
          </div>
          <div
            className={`text-3xl font-extrabold mt-2 ${
              summary.totalOverdue > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {summary.totalOverdue}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.activeDirections} direcciones • {summary.activeOfficials} funcionarios activos
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setTab('directions')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'directions'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Por Dirección Departamental ({directionMetrics.length})
        </button>
        <button
          onClick={() => setTab('officials')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === 'officials'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          Por Funcionario Municipal ({officialMetrics.length})
        </button>
      </div>

      {/* Vista Direcciones */}
      {tab === 'directions' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Dirección / Director</th>
                  <th className="px-4 py-3 text-center">Reportes</th>
                  <th className="px-4 py-3 text-center">Trámites</th>
                  <th className="px-4 py-3 text-center">Vencidos</th>
                  <th className="px-4 py-3">Resolución</th>
                  <th className="px-4 py-3 text-center">Cumpl. SLA</th>
                  <th className="px-4 py-3 text-center">Prom. Cierre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {directionMetrics.map((d) => {
                  const overdue = d.overdueReports + d.overdueProcedures;
                  return (
                    <tr
                      key={d.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: d.color }}
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {d.shortName}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {d.directorName} • SLA {d.slaHours}h
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-800 dark:text-slate-200">
                        {d.resolvedReports}/{d.totalReports}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-800 dark:text-slate-200">
                        {d.completedProcedures}/{d.totalProcedures}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                            overdue > 0
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                          }`}
                        >
                          {overdue}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 min-w-[150px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${d.resolutionRate}%`,
                                backgroundColor: d.color,
                              }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 w-9 text-right">
                            {d.resolutionRate}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            d.slaComplianceRate >= 85
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : d.slaComplianceRate >= 65
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                          }`}
                        >
                          {d.slaComplianceRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {d.avgResolutionHours > 0 ? `${d.avgResolutionHours}h` : '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vista Funcionarios */
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Funcionario / Cargo</th>
                  <th className="px-4 py-3">Dirección</th>
                  <th className="px-4 py-3 text-center">Reportes</th>
                  <th className="px-4 py-3 text-center">Trámites</th>
                  <th className="px-4 py-3 text-center">Vencidos</th>
                  <th className="px-4 py-3 text-center">Eficiencia</th>
                  <th className="px-4 py-3 text-center">Calificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {officialMetrics.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900 dark:text-white">{o.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{o.jobTitle}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {o.directionName}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-800 dark:text-slate-200">
                      {o.resolvedReports}/{o.assignedReports}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-800 dark:text-slate-200">
                      {o.completedProcedures}/{o.assignedProcedures}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-bold ${
                          o.overdueCount > 0
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {o.overdueCount}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {o.efficiencyRate}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center text-xs">
                      {o.avgRating ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {o.avgRating}/5
                        </span>
                      ) : (
                        <span className="text-slate-400">Sin evaluar</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
