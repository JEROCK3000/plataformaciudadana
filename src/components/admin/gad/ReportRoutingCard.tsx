'use client';

import React, { useState, useTransition } from 'react';
import { Building2, Send, Clock, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { ReportStatus } from '@prisma/client';
import { routeReportToDirectionAction } from '@/lib/actions/directions';

interface DirectionOption {
  id: string;
  name: string;
  shortName: string;
  color: string;
  slaHours: number;
}

interface StaffOption {
  id: string;
  name: string;
  jobTitle: string | null;
  directionId: string | null;
}

interface RoutingLogRow {
  id: string;
  action: string;
  note: string | null;
  createdAt: Date | string;
  fromDirection: { shortName: string } | null;
  toDirection: { shortName: string; color: string } | null;
  assignedTo: { name: string } | null;
  performedBy: { name: string } | null;
}

export default function ReportRoutingCard({
  reportId,
  currentDirectionId,
  currentAssignedToId,
  currentStatus,
  slaDueAt,
  directions,
  staff,
  logs,
}: {
  reportId: string;
  currentDirectionId: string | null;
  currentAssignedToId: string | null;
  currentStatus: ReportStatus;
  slaDueAt: Date | string | null;
  directions: DirectionOption[];
  staff: StaffOption[];
  logs: RoutingLogRow[];
}) {
  const [directionId, setDirectionId] = useState(currentDirectionId || directions[0]?.id || '');
  const [assignedToId, setAssignedToId] = useState(currentAssignedToId || '');
  const [newStatus, setNewStatus] = useState<ReportStatus>(currentStatus);
  const [note, setNote] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await routeReportToDirectionAction({
        reportId,
        directionId,
        assignedToId: assignedToId || null,
        newStatus,
        note,
        isPublic,
      });
      if (!res.success) {
        setMsg({ ok: false, text: res.error || 'Error al derivar reporte' });
        return;
      }
      setMsg({ ok: true, text: 'Reporte derivado y registrado en bitácora institucional.' });
      setNote('');
      window.location.reload();
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Enrutamiento a Dirección GAD y Control SLA
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Deriva esta petición a la Dirección competente y asigna un funcionario responsable con trazabilidad ciudadana.
          </p>
        </div>
        {slaDueAt && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <Clock className="w-3.5 h-3.5" />
            SLA: {new Date(slaDueAt).toLocaleDateString('es-EC')}
          </div>
        )}
      </div>

      {msg && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            msg.ok
              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
          }`}
        >
          {msg.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Dirección Destino
            </label>
            <select
              required
              value={directionId}
              onChange={(e) => setDirectionId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              {directions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName} (SLA {d.slaHours}h)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Funcionario Responsable
            </label>
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="">Director del Área (automático)</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.jobTitle || 'Funcionario'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Estado del Proceso
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as ReportStatus)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="RECEIVED">Recibido</option>
              <option value="IN_REVIEW">En Revisión Técnica</option>
              <option value="IN_PROGRESS">En Ejecución / Cuadrilla</option>
              <option value="RESOLVED">Resuelto</option>
              <option value="REJECTED">Improcedente / Fuera Competencia</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Instrucción / Nota de Derivación
          </label>
          <textarea
            required
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej: Derivado a USAPA para inspección de fuga en tubería matriz y programación de cuadrilla."
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Visible en el seguimiento público del ciudadano
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {isPending ? 'Derivando...' : 'Derivar y Registrar'}
          </button>
        </div>
      </form>

      {/* Bitácora */}
      {logs.length > 0 && (
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Bitácora de Derivaciones ({logs.length})
          </h3>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {logs.map((l) => (
              <div
                key={l.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {l.action} → {l.toDirection?.shortName || 'Dirección'}
                  </span>
                  <span className="text-slate-400">
                    {new Date(l.createdAt).toLocaleString('es-EC')}
                  </span>
                </div>
                {l.note && <p className="text-slate-600 dark:text-slate-300 mt-1">{l.note}</p>}
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                  {l.performedBy && (
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="w-3 h-3" /> Por: {l.performedBy.name}
                    </span>
                  )}
                  {l.assignedTo && <span>Asignado a: {l.assignedTo.name}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
