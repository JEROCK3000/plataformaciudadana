'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Landmark,
  Plus,
  ArrowLeft,
  Download,
  ExternalLink,
  CheckCircle2,
  QrCode,
  X,
  DollarSign,
  Receipt,
} from 'lucide-react';
import { ObligationStatus, PaymentMethod, TaxCategory } from '@prisma/client';
import { collectInCashierAction, createTaxObligationAction } from '@/lib/actions/treasury';

interface ObligationRow {
  id: string;
  titleCode: string;
  category: TaxCategory;
  concept: string;
  taxpayerName: string;
  taxpayerCedula: string;
  referenceKey: string | null;
  parish: string;
  totalAmount: number;
  dueDate: Date | string;
  status: ObligationStatus;
  payment: {
    receiptCode: string;
    verificationCode: string;
    method: PaymentMethod;
    paidAt: Date | string;
  } | null;
}

interface TransactionRow {
  id: string;
  receiptCode: string;
  verificationCode: string;
  amountPaid: number;
  method: PaymentMethod;
  payerName: string;
  payerCedula: string;
  status: string;
  paidAt: Date | string;
  obligation: {
    titleCode: string;
    category: TaxCategory;
    concept: string;
    referenceKey: string | null;
    parish: string;
  };
}

const TAX_LABELS: Record<TaxCategory, string> = {
  PREDIAL_URBANO: 'Predial Urbano',
  PREDIAL_RURAL: 'Predial Rural',
  AGUA_USAPA: 'Agua Potable USAPA',
  RECONEXION_AGUA: 'Reconexión USAPA',
  TASA_BASURA: 'Tasa Basura',
  RTV_MATRICULACION: 'Centro RTV Borja',
  PATENTE_MUNICIPAL: 'Patente Municipal',
  CERTIFICADO_NO_ADEUDAR: 'No Adeudar',
  MULTA_MUNICIPAL: 'Multa Municipal',
  TRAMITE_ADMINISTRATIVO: 'Tasa Trámite',
};

export default function TreasuryManager({
  obligations,
  transactions,
  tenantSlug,
  parishes,
  summary,
}: {
  obligations: ObligationRow[];
  transactions: TransactionRow[];
  tenantSlug: string;
  parishes: string[];
  summary: {
    totalCollected: number;
    todayCollected: number;
    pendingReceivable: number;
    transactionsCount: number;
  };
}) {
  const [tab, setTab] = useState<'obligations' | 'transactions'>('obligations');
  const [modalOpen, setModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    category: 'AGUA_USAPA' as TaxCategory,
    concept: '',
    taxpayerName: '',
    taxpayerCedula: '',
    referenceKey: '',
    parish: parishes[0] || 'Baeza',
    periodYear: 2026,
    baseAmount: 10,
    interestAmount: 0,
    discountAmount: 0,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const handleCreateTitle = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const res = await createTaxObligationAction(form);
      if (!res.success) {
        setErrorMsg(res.error || 'Error al emitir título');
        return;
      }
      setModalOpen(false);
      window.location.reload();
    });
  };

  const handleCashierCollect = (id: string) => {
    startTransition(async () => {
      const res = await collectInCashierAction(id);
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
            <Landmark className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Tesorería Digital y Recaudación en Línea
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Emisión de títulos de crédito, cobros en ventanilla/en línea y cierre de caja auditable con QR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${tenantSlug}/pagos`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
          >
            <ExternalLink className="w-4 h-4" />
            Portal Pagos Ciudadano
          </Link>
          <a
            href="/api/reports/export/tesoreria-excel"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Cierre Caja (.xlsx)
          </a>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Emitir Título de Crédito
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">RECAUDADO HOY</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            ${summary.todayCollected.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Acreditación en tiempo real</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">RECAUDACIÓN ACUMULADA</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            ${summary.totalCollected.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{summary.transactionsCount} comprobantes emitidos</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">CARTERA POR COBRAR</div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            ${summary.pendingReceivable.toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Títulos pendientes</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">TÍTULOS EMITIDOS</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {obligations.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Predial, USAPA, RTV, Patentes</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setTab('obligations')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'obligations'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Receipt className="w-4 h-4" /> Títulos de Crédito ({obligations.length})
        </button>
        <button
          onClick={() => setTab('transactions')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'transactions'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <DollarSign className="w-4 h-4" /> Recaudación y Comprobantes ({transactions.length})
        </button>
      </div>

      {tab === 'obligations' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Título</th>
                  <th className="px-4 py-3">Contribuyente / Ref</th>
                  <th className="px-4 py-3">Rubro / Concepto</th>
                  <th className="px-4 py-3 text-right">Total USD</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {obligations.map((ob) => (
                  <tr key={ob.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {ob.titleCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {ob.taxpayerName}
                      </div>
                      <div className="text-slate-500">
                        CI: {ob.taxpayerCedula} {ob.referenceKey ? `• ${ob.referenceKey}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        {TAX_LABELS[ob.category]}
                      </span>
                      <div className="text-slate-500 line-clamp-1">{ob.concept}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold">
                      ${ob.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          ob.status === 'PAGADO'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                        }`}
                      >
                        {ob.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {ob.status === 'PAGADO' && ob.payment ? (
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`/api/payments/receipt-pdf/${ob.payment.verificationCode}`}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-emerald-600 hover:text-white"
                          >
                            PDF
                          </a>
                          <Link
                            href={`/verificar/${ob.payment.verificationCode}`}
                            className="p-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400"
                            title="Verificar QR"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      ) : (
                        <button
                          disabled={isPending}
                          onClick={() => handleCashierCollect(ob.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Cobrar Caja
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Comprobante</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Pagador / Título</th>
                  <th className="px-4 py-3">Canal</th>
                  <th className="px-4 py-3 text-right">Monto USD</th>
                  <th className="px-4 py-3 text-right">Verificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {t.receiptCode}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(t.paidAt).toLocaleString('es-EC')}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {t.payerName} ({t.payerCedula})
                      </div>
                      <div className="text-slate-500">
                        {t.obligation.titleCode} • {t.obligation.concept}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{t.method}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ${t.amountPaid.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <a
                        href={`/api/payments/receipt-pdf/${t.verificationCode}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-emerald-600 hover:text-white"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Emitir Título */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">Emitir Nuevo Título de Crédito</h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTitle} className="p-6 space-y-4">
              {errorMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{errorMsg}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Rubro Municipal</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as TaxCategory })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {Object.entries(TAX_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Parroquia</label>
                  <select
                    value={form.parish}
                    onChange={(e) => setForm({ ...form, parish: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {parishes.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Concepto / Detalle del Cobro</label>
                <input
                  required
                  value={form.concept}
                  onChange={(e) => setForm({ ...form, concept: e.target.value })}
                  placeholder="Ej: Planilla Agua Potable USAPA - Diciembre 2026"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Contribuyente</label>
                  <input
                    required
                    value={form.taxpayerName}
                    onChange={(e) => setForm({ ...form, taxpayerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cédula / RUC</label>
                  <input
                    required
                    value={form.taxpayerCedula}
                    onChange={(e) => setForm({ ...form, taxpayerCedula: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Ref. (Placa/Medidor)</label>
                  <input
                    value={form.referenceKey}
                    onChange={(e) => setForm({ ...form, referenceKey: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Valor Base USD</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0.5}
                    required
                    value={form.baseAmount}
                    onChange={(e) => setForm({ ...form, baseAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Vencimiento</label>
                  <input
                    type="date"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Emitiendo...' : 'Emitir Título'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
