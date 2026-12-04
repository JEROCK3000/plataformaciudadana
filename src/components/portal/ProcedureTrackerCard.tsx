'use client';

import React, { useState, useTransition } from 'react';
import { ClipboardList, Search, Clock, Building2, CheckCircle2 } from 'lucide-react';
import { lookupPublicProcedureAction } from '@/lib/actions/procedures';

interface PublicProcedureResult {
  procedureCode: string;
  title: string;
  status: string;
  parish: string;
  createdAt: Date | string;
  slaDueAt: Date | string | null;
  completedAt: Date | string | null;
  resolutionNotes: string | null;
  direction: { name: string; shortName: string } | null;
  history: Array<{ id: string; status: string; note: string | null; createdAt: Date | string }>;
}

export default function ProcedureTrackerCard({ tenantSlug }: { tenantSlug: string }) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<PublicProcedureResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    startTransition(async () => {
      const res = await lookupPublicProcedureAction(tenantSlug, code);
      if (!res.success || !res.procedure) {
        setError(res.error || 'Trámite no encontrado.');
        return;
      }
      setResult(res.procedure as PublicProcedureResult);
    });
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          Consultar Trámite de Ventanilla Única (TRM)
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Ingresa tu código de trámite municipal (ej. <span className="font-mono font-semibold">TRM-QUI-2026-0002</span>) para verificar su estado y dirección responsable.
        </p>
      </div>

      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="TRM-QUI-2026-0001"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-mono text-gray-900 dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
        >
          {isPending ? 'Buscando...' : 'Consultar Trámite'}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs">
          {error}
        </div>
      )}

      {result && (
        <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">
              {result.procedureCode}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> {result.status}
            </span>
          </div>
          <h4 className="text-sm font-bold text-gray-900 dark:text-white">{result.title}</h4>
          <div className="flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-300">
            {result.direction && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Building2 className="w-3.5 h-3.5 text-sky-600" /> {result.direction.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Ingreso:{' '}
              {new Date(result.createdAt).toLocaleDateString('es-EC')}
            </span>
          </div>

          {result.history.length > 0 && (
            <div className="pt-2 border-t border-sky-200/70 dark:border-sky-800 space-y-2">
              <div className="text-[11px] font-bold uppercase text-gray-500">Historial Público</div>
              {result.history.map((h) => (
                <div key={h.id} className="text-xs bg-white dark:bg-gray-900 p-2.5 rounded-lg border border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-gray-800 dark:text-gray-200">{h.status}</span>
                    <span className="text-gray-400">
                      {new Date(h.createdAt).toLocaleString('es-EC')}
                    </span>
                  </div>
                  {h.note && <p className="text-gray-600 dark:text-gray-300 mt-1">{h.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
