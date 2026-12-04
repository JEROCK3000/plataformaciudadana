'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Building2,
  Plus,
  Search,
  Edit3,
  Clock,
  Users,
  FileText,
  ClipboardList,
  CheckCircle2,
  X,
  ArrowLeft,
} from 'lucide-react';
import { upsertDirectionAction } from '@/lib/actions/directions';

interface DirectionRow {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string | null;
  color: string;
  slaHours: number;
  isActive: boolean;
  directorId: string | null;
  director: { id: string; name: string; email: string; jobTitle: string | null } | null;
  _count: { staff: number; reports: number; procedures: number };
  resolvedReports: number;
}

interface StaffOption {
  id: string;
  name: string;
  email: string;
  role: string;
  jobTitle: string | null;
}

export default function DirectionsManager({
  initialDirections,
  staff,
}: {
  initialDirections: DirectionRow[];
  staff: StaffOption[];
}) {
  const [directions, setDirections] = useState<DirectionRow[]>(initialDirections);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DirectionRow | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    code: '',
    name: '',
    shortName: '',
    description: '',
    color: '#059669',
    slaHours: 72,
    directorId: '',
    isActive: true,
  });

  const filtered = directions.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.shortName.toLowerCase().includes(search.toLowerCase()) ||
      d.code.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setErrorMsg(null);
    setForm({
      code: '',
      name: '',
      shortName: '',
      description: '',
      color: '#059669',
      slaHours: 72,
      directorId: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (d: DirectionRow) => {
    setEditing(d);
    setErrorMsg(null);
    setForm({
      code: d.code,
      name: d.name,
      shortName: d.shortName,
      description: d.description || '',
      color: d.color,
      slaHours: d.slaHours,
      directorId: d.directorId || '',
      isActive: d.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const res = await upsertDirectionAction({
        id: editing?.id,
        code: form.code,
        name: form.name,
        shortName: form.shortName,
        description: form.description || null,
        color: form.color,
        slaHours: Number(form.slaHours),
        directorId: form.directorId || null,
        isActive: form.isActive,
      });

      if (!res.success || !res.direction) {
        setErrorMsg(res.error || 'No se pudo guardar la dirección.');
        return;
      }

      const dirObj = res.direction;
      const directorObj = staff.find((s) => s.id === dirObj.directorId) || null;

      if (editing) {
        setDirections((prev) =>
          prev.map((item) =>
            item.id === dirObj.id
              ? {
                  ...item,
                  ...dirObj,
                  director: directorObj
                    ? {
                        id: directorObj.id,
                        name: directorObj.name,
                        email: directorObj.email,
                        jobTitle: directorObj.jobTitle,
                      }
                    : null,
                }
              : item
          )
        );
        setSuccessMsg(`Dirección "${dirObj.shortName}" actualizada correctamente.`);
      } else {
        setDirections((prev) => [
          ...prev,
          {
            ...dirObj,
            director: directorObj
              ? {
                  id: directorObj.id,
                  name: directorObj.name,
                  email: directorObj.email,
                  jobTitle: directorObj.jobTitle,
                }
              : null,
            _count: { staff: 0, reports: 0, procedures: 0 },
            resolvedReports: 0,
          },
        ]);
        setSuccessMsg(`Dirección "${dirObj.shortName}" creada correctamente.`);
      }
      setModalOpen(false);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Panel Principal
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Direcciones Departamentales del GAD
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Organigrama operativo para enrutamiento de reportes ciudadanos, trámites y control de SLA.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nueva Dirección
        </button>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </span>
          <button onClick={() => setSuccessMsg(null)} className="text-xs underline cursor-pointer">
            Cerrar
          </button>
        </div>
      )}

      {/* Buscador */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar dirección por nombre o código..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Grid de Direcciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((dir) => {
          const rate =
            dir._count.reports > 0 ? Math.round((dir.resolvedReports / dir._count.reports) * 100) : 0;
          return (
            <div
              key={dir.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: dir.color }}
                    />
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {dir.code}
                    </span>
                  </div>
                  <button
                    onClick={() => openEdit(dir)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Editar dirección"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-3">
                  {dir.name}
                </h3>
                {dir.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2">
                    {dir.description}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Director / Jefe:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {dir.director?.name || 'Sin asignar'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> SLA Institucional:
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {dir.slaHours} horas
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
                    <FileText className="w-3 h-3" /> Reportes
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {dir._count.reports}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
                    <ClipboardList className="w-3 h-3" /> Trámites
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {dir._count.procedures}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
                    <Users className="w-3 h-3" /> Resueltos
                  </div>
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {rate}%
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Crear / Editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Editar Dirección Departamental' : 'Nueva Dirección Departamental'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Código Interno
                  </label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="Ej: OBRAS_PUBLICAS"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nombre Corto
                  </label>
                  <input
                    required
                    value={form.shortName}
                    onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                    placeholder="Ej: Obras Públicas"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nombre Oficial de la Dirección
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ej: Dirección de Obras Públicas e Infraestructura"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Competencias y Descripción
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Director / Responsable
                  </label>
                  <select
                    value={form.directorId}
                    onChange={(e) => setForm({ ...form, directorId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Sin asignar</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.jobTitle || s.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    SLA (Horas)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    required
                    value={form.slaHours}
                    onChange={(e) => setForm({ ...form, slaHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Color identificador:</span>
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    className="w-8 h-8 rounded cursor-pointer border-0"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    {isPending ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
