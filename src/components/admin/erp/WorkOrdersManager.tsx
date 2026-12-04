'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Wrench,
  Plus,
  Search,
  ArrowLeft,
  X,
  Package,
  Fuel,
  Truck,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { Urgency, WorkOrderStatus } from '@prisma/client';
import { createWorkOrderAction, updateWorkOrderStatusAction } from '@/lib/actions/work-orders';

interface WorkOrderRow {
  id: string;
  orderCode: string;
  title: string;
  description: string;
  parish: string;
  location: string | null;
  status: WorkOrderStatus;
  priority: Urgency;
  crewName: string | null;
  estimatedCost: number;
  actualCost: number;
  scheduledDate: Date | string | null;
  direction: { id: string; shortName: string; color: string } | null;
  supervisor: { id: string; name: string } | null;
  report: { id: string; ticketCode: string | null; title: string } | null;
  _count: { inventoryMovements: number; fuelDispatches: number; mobilizationOrders: number };
}

const STATUS_BADGE: Record<WorkOrderStatus, { label: string; cls: string }> = {
  PENDIENTE: {
    label: 'Pendiente',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  EN_EJECUCION: {
    label: 'En Ejecución',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  },
  PAUSADA: {
    label: 'Pausada',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  COMPLETADA: {
    label: 'Completada',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  CANCELADA: {
    label: 'Cancelada',
    cls: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  },
};

export default function WorkOrdersManager({
  initialOrders,
  directions,
  staff,
  openReports,
  parishes,
}: {
  initialOrders: WorkOrderRow[];
  directions: Array<{ id: string; name: string; shortName: string }>;
  staff: Array<{ id: string; name: string; jobTitle: string | null }>;
  openReports: Array<{ id: string; ticketCode: string | null; title: string; parish: string; directionId: string | null }>;
  parishes: string[];
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    title: '',
    description: '',
    parish: parishes[0] || 'Baeza',
    location: '',
    priority: 'MEDIUM' as Urgency,
    reportId: '',
    directionId: directions[0]?.id || '',
    supervisorId: '',
    crewName: '',
    scheduledDate: '',
    estimatedCost: 0,
  });

  const filtered = initialOrders.filter((ot) => {
    if (statusFilter !== 'ALL' && ot.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        ot.orderCode.toLowerCase().includes(q) ||
        ot.title.toLowerCase().includes(q) ||
        ot.parish.toLowerCase().includes(q) ||
        (ot.crewName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleReportSelect = (reportId: string) => {
    const rep = openReports.find((r) => r.id === reportId);
    setForm((prev) => ({
      ...prev,
      reportId,
      title: rep ? `Atención: ${rep.title}` : prev.title,
      parish: rep ? rep.parish : prev.parish,
      directionId: rep?.directionId || prev.directionId,
    }));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await createWorkOrderAction({
        ...form,
        reportId: form.reportId || null,
        supervisorId: form.supervisorId || null,
        scheduledDate: form.scheduledDate || null,
      });
      if (!res.success) {
        setFeedback(res.error || 'Error al crear Orden de Trabajo');
        return;
      }
      setModalOpen(false);
      window.location.reload();
    });
  };

  const handleStatusChange = (id: string, nextStatus: WorkOrderStatus) => {
    startTransition(async () => {
      const res = await updateWorkOrderStatusAction(id, nextStatus);
      if (res.success) window.location.reload();
    });
  };

  return (
    <div className="space-y-6">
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
            <Wrench className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Órdenes de Trabajo (OT) — Cuadrillas y Obra Pública
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Conecta los reportes ciudadanos con cuadrillas en territorio, egresos de bodega, maquinaria y costo real ejecutado.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva Orden de Trabajo
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código OT, obra, parroquia o cuadrilla..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
        >
          <option value="ALL">Todos los Estados</option>
          {Object.entries(STATUS_BADGE).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((ot) => {
          const badge = STATUS_BADGE[ot.status];
          return (
            <div
              key={ot.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {ot.orderCode}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                  {ot.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {ot.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                    {ot.parish} {ot.location ? `• ${ot.location}` : ''}
                  </span>
                  {ot.direction && (
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {ot.direction.shortName}
                    </span>
                  )}
                  {ot.report?.ticketCode && (
                    <span className="font-mono px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300">
                      Ticket: {ot.report.ticketCode}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300" title="Despachos de bodega">
                    <Package className="w-3.5 h-3.5 text-amber-500" /> {ot._count.inventoryMovements}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300" title="Vales de combustible">
                    <Fuel className="w-3.5 h-3.5 text-sky-500" /> {ot._count.fuelDispatches}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300" title="Órdenes de movilización">
                    <Truck className="w-3.5 h-3.5 text-indigo-500" /> {ot._count.mobilizationOrders}
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Costo real: ${ot.actualCost.toFixed(2)} / Est: ${ot.estimatedCost.toFixed(2)}
                  </span>
                </div>

                <select
                  value={ot.status}
                  disabled={isPending}
                  onChange={(e) => handleStatusChange(ot.id, e.target.value as WorkOrderStatus)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {Object.entries(STATUS_BADGE).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Crear OT */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Crear Orden de Trabajo (OT)
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Vincular a Reporte Ciudadano (Opcional)
                </label>
                <select
                  value={form.reportId}
                  onChange={(e) => handleReportSelect(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  <option value="">-- Orden de trabajo directa (sin ticket previo) --</option>
                  {openReports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.ticketCode || 'TICKET'} — {r.title} ({r.parish})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Título de la Intervención / Obra
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dirección Ejecutora
                  </label>
                  <select
                    required
                    value={form.directionId}
                    onChange={(e) => setForm({ ...form, directionId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {directions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Supervisor Técnico
                  </label>
                  <select
                    value={form.supervisorId}
                    onChange={(e) => setForm({ ...form, supervisorId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Usuario actual</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Parroquia
                  </label>
                  <select
                    value={form.parish}
                    onChange={(e) => setForm({ ...form, parish: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {parishes.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cuadrilla / Frente
                  </label>
                  <input
                    value={form.crewName}
                    onChange={(e) => setForm({ ...form, crewName: e.target.value })}
                    placeholder="Ej: Cuadrilla Vial #1"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Presupuesto Est. (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.estimatedCost}
                    onChange={(e) => setForm({ ...form, estimatedCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Descripción Técnica del Trabajo
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isPending ? 'Creando...' : 'Emitir Orden de Trabajo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
