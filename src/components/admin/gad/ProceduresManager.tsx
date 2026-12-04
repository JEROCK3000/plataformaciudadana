'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ClipboardList,
  Plus,
  Search,
  ArrowLeft,
  Clock,
  CheckCircle2,
  X,
  UserCheck,
  Building2,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { ProcedureStatus, Urgency } from '@prisma/client';
import { createProcedureAction, updateProcedureStatusAction } from '@/lib/actions/procedures';

interface ProcedureItem {
  id: string;
  procedureCode: string;
  title: string;
  description: string | null;
  citizenName: string;
  citizenCedula: string;
  citizenPhone: string | null;
  parish: string;
  status: ProcedureStatus;
  priority: Urgency;
  slaDueAt: Date | string | null;
  createdAt: Date | string;
  resolutionNotes: string | null;
  directionId: string | null;
  assignedToId: string | null;
  catalog: { id: string; name: string; code: string; feeAmount: number; estimatedDays: number } | null;
  direction: { id: string; shortName: string; name: string; color: string } | null;
  assignedTo: { id: string; name: string; jobTitle: string | null } | null;
  history: Array<{
    id: string;
    status: ProcedureStatus;
    note: string | null;
    createdAt: Date | string;
    performedBy: { name: string } | null;
  }>;
}

interface CatalogItem {
  id: string;
  code: string;
  name: string;
  description: string;
  directionId: string | null;
  feeAmount: number;
  estimatedDays: number;
}

interface DirectionOption {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

interface StaffOption {
  id: string;
  name: string;
  jobTitle: string | null;
  directionId: string | null;
}

const STATUS_LABELS: Record<ProcedureStatus, { label: string; cls: string }> = {
  INGRESADO: {
    label: 'Ingresado',
    cls: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  EN_REVISION: {
    label: 'En Revisión',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  },
  SUBSANACION: {
    label: 'Subsanación',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  EN_PROCESO: {
    label: 'En Proceso',
    cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  },
  LISTO_ENTREGA: {
    label: 'Listo Entrega',
    cls: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  },
  FINALIZADO: {
    label: 'Finalizado',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  RECHAZADO: {
    label: 'Rechazado',
    cls: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  },
};

export default function ProceduresManager({
  initialProcedures,
  catalog,
  directions,
  staff,
  parishes,
}: {
  initialProcedures: ProcedureItem[];
  catalog: CatalogItem[];
  directions: DirectionOption[];
  staff: StaffOption[];
  parishes: string[];
}) {
  const [procedures, setProcedures] = useState<ProcedureItem[]>(initialProcedures);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [directionFilter, setDirectionFilter] = useState<string>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<ProcedureItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const [createForm, setCreateForm] = useState({
    catalogId: '',
    directionId: directions[0]?.id || '',
    assignedToId: '',
    title: '',
    description: '',
    citizenName: '',
    citizenCedula: '',
    citizenPhone: '',
    parish: parishes[0] || 'Baeza',
    priority: 'MEDIUM' as Urgency,
  });

  const [updateForm, setUpdateForm] = useState({
    status: 'EN_PROCESO' as ProcedureStatus,
    directionId: '',
    assignedToId: '',
    note: '',
    resolutionNotes: '',
    isPublic: true,
  });

  const filtered = procedures.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (directionFilter !== 'ALL' && p.directionId !== directionFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.procedureCode.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.citizenName.toLowerCase().includes(q) ||
        p.citizenCedula.includes(q)
      );
    }
    return true;
  });

  const handleCatalogChange = (catalogId: string) => {
    const item = catalog.find((c) => c.id === catalogId);
    setCreateForm((prev) => ({
      ...prev,
      catalogId,
      directionId: item?.directionId || prev.directionId,
      title: item ? item.name : prev.title,
    }));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createProcedureAction({
        ...createForm,
        catalogId: createForm.catalogId || null,
        assignedToId: createForm.assignedToId || null,
      });
      if (!res.success) {
        setFeedback({ type: 'err', msg: res.error || 'Error al registrar trámite' });
        return;
      }
      setFeedback({
        type: 'ok',
        msg: `Trámite ${res.procedure?.procedureCode} ingresado y derivado correctamente.`,
      });
      setCreateOpen(false);
      window.location.reload();
    });
  };

  const openDetail = (item: ProcedureItem) => {
    setSelected(item);
    setUpdateForm({
      status: item.status,
      directionId: item.directionId || '',
      assignedToId: item.assignedToId || '',
      note: '',
      resolutionNotes: item.resolutionNotes || '',
      isPublic: true,
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateProcedureStatusAction({
        id: selected.id,
        status: updateForm.status,
        directionId: updateForm.directionId || null,
        assignedToId: updateForm.assignedToId || null,
        note: updateForm.note,
        resolutionNotes: updateForm.resolutionNotes || null,
        isPublic: updateForm.isPublic,
      });
      if (!res.success) {
        setFeedback({ type: 'err', msg: res.error || 'Error al actualizar trámite' });
        return;
      }
      setFeedback({
        type: 'ok',
        msg: `Trámite ${selected.procedureCode} actualizado a ${STATUS_LABELS[updateForm.status].label}.`,
      });
      setSelected(null);
      window.location.reload();
    });
  };

  const now = new Date();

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
            <ClipboardList className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Ventanilla Única de Trámites Municipales
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Control de trámites ciudadanos (No Adeudar, USAPA, RTV Borja, Patentes, Uso de Suelo) con trazabilidad y SLA.
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nuevo Trámite
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm flex items-center justify-between ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{feedback.msg}</span>
          <button onClick={() => setFeedback(null)} className="text-xs underline cursor-pointer">
            Cerrar
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código TRM, cédula, ciudadano o asunto..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
        >
          <option value="ALL">Todas las Direcciones</option>
          {directions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.shortName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
        >
          <option value="ALL">Todos los Estados</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Trámite / Ciudadano</th>
                <th className="px-4 py-3">Dirección</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Estado / SLA</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                    No se encontraron trámites con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const slaDate = item.slaDueAt ? new Date(item.slaDueAt) : null;
                  const isOverdue =
                    slaDate &&
                    item.status !== 'FINALIZADO' &&
                    item.status !== 'RECHAZADO' &&
                    slaDate < now;
                  const badge = STATUS_LABELS[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {item.procedureCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.citizenName} • CI: {item.citizenCedula} • {item.parish}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.direction ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: item.direction.color }}
                            />
                            {item.direction.shortName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.assignedTo?.name || 'Por asignar'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {isOverdue && (
                          <div className="inline-flex items-center gap-1 ml-2 text-xs font-semibold text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-3.5 h-3.5" /> SLA Vencido
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => openDetail(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Gestionar
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nuevo Trámite */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Ingresar Nuevo Trámite Municipal
              </h2>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catálogo Oficial de Trámites (Opcional)
                </label>
                <select
                  value={createForm.catalogId}
                  onChange={(e) => handleCatalogChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  <option value="">-- Trámite personalizado / Ventanilla --</option>
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Tasa ref. \${c.feeAmount.toFixed(2)} • {c.estimatedDays}d)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Asunto / Título del Trámite
                </label>
                <input
                  required
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  placeholder="Ej: Certificado de No Adeudar - Solicitud Bancaria"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dirección Destino
                  </label>
                  <select
                    required
                    value={createForm.directionId}
                    onChange={(e) => setCreateForm({ ...createForm, directionId: e.target.value })}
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
                    Funcionario Asignado
                  </label>
                  <select
                    value={createForm.assignedToId}
                    onChange={(e) => setCreateForm({ ...createForm, assignedToId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Asignar automáticamente al Director</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.jobTitle || 'Funcionario'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nombre del Ciudadano / Contribuyente
                  </label>
                  <input
                    required
                    value={createForm.citizenName}
                    onChange={(e) => setCreateForm({ ...createForm, citizenName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cédula / RUC
                  </label>
                  <input
                    required
                    value={createForm.citizenCedula}
                    onChange={(e) => setCreateForm({ ...createForm, citizenCedula: e.target.value })}
                    placeholder="1500XXXXXX"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Parroquia
                  </label>
                  <select
                    value={createForm.parish}
                    onChange={(e) => setCreateForm({ ...createForm, parish: e.target.value })}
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
                    WhatsApp / Teléfono
                  </label>
                  <input
                    value={createForm.citizenPhone}
                    onChange={(e) => setCreateForm({ ...createForm, citizenPhone: e.target.value })}
                    placeholder="099XXXXXXX"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Prioridad
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, priority: e.target.value as Urgency })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="LOW">Baja</option>
                    <option value="MEDIUM">Media</option>
                    <option value="HIGH">Alta / Urgente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Detalle / Observaciones Iniciales
                </label>
                <textarea
                  rows={2}
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Registrando...' : 'Registrar y Derivar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Gestionar Trámite */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {selected.procedureCode}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {selected.title}
                </h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl">
                <div>
                  <span className="text-slate-500">Ciudadano:</span>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selected.citizenName}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Cédula:</span>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selected.citizenCedula}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Parroquia:</span>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selected.parish}
                  </div>
                </div>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nuevo Estado
                    </label>
                    <select
                      value={updateForm.status}
                      onChange={(e) =>
                        setUpdateForm({ ...updateForm, status: e.target.value as ProcedureStatus })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      {Object.entries(STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Dirección
                    </label>
                    <select
                      value={updateForm.directionId}
                      onChange={(e) =>
                        setUpdateForm({ ...updateForm, directionId: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      {directions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Funcionario
                    </label>
                    <select
                      value={updateForm.assignedToId}
                      onChange={(e) =>
                        setUpdateForm({ ...updateForm, assignedToId: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="">Sin asignar</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bitácora de Avance (Visible al ciudadano)
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={updateForm.note}
                    onChange={(e) => setUpdateForm({ ...updateForm, note: e.target.value })}
                    placeholder="Ej: Inspección técnica aprobada por USAPA, pasa a emisión de orden de instalación."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    {isPending ? 'Actualizando...' : 'Guardar Avance'}
                  </button>
                </div>
              </form>

              {/* Timeline */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Historial de Trazabilidad
                </h3>
                <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                  {selected.history.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {STATUS_LABELS[h.status]?.label || h.status}
                        </span>
                        <span className="text-slate-400">
                          {new Date(h.createdAt).toLocaleString('es-EC')}
                        </span>
                      </div>
                      {h.note && (
                        <p className="text-slate-600 dark:text-slate-300 mt-1">{h.note}</p>
                      )}
                      {h.performedBy && (
                        <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                          <UserCheck className="w-3 h-3" /> {h.performedBy.name}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
