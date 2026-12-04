'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  Search,
  ShieldCheck,
  CheckCircle2,
  Download,
  QrCode,
  ArrowLeft,
  Building2,
  Lock,
  X,
  Receipt,
} from 'lucide-react';
import { ObligationStatus, PaymentMethod, TaxCategory } from '@prisma/client';
import {
  lookupPublicObligationsAction,
  processPublicOnlinePaymentAction,
} from '@/lib/actions/treasury';

interface PublicObligation {
  id: string;
  titleCode: string;
  category: TaxCategory;
  concept: string;
  taxpayerName: string;
  taxpayerCedula: string;
  referenceKey: string | null;
  parish: string;
  periodYear: number;
  baseAmount: number;
  interestAmount: number;
  discountAmount: number;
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

const TAX_LABELS: Record<TaxCategory, string> = {
  PREDIAL_URBANO: 'Impuesto Predial Urbano',
  PREDIAL_RURAL: 'Impuesto Predial Rural',
  AGUA_USAPA: 'Agua Potable y Alcantarillado (USAPA)',
  RECONEXION_AGUA: 'Reconexión de Agua (USAPA)',
  TASA_BASURA: 'Tasa de Recolección de Basura',
  RTV_MATRICULACION: 'Centro RTV Borja / Matriculación',
  PATENTE_MUNICIPAL: 'Patente Municipal',
  CERTIFICADO_NO_ADEUDAR: 'Certificado de No Adeudar',
  MULTA_MUNICIPAL: 'Multa Municipal',
  TRAMITE_ADMINISTRATIVO: 'Tasa Administrativa',
};

export default function OnlinePaymentsPortal({
  tenantSlug,
  tenantName,
  canton,
}: {
  tenantSlug: string;
  tenantName: string;
  canton: string;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicObligation[] | null>(null);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [payingItem, setPayingItem] = useState<PublicObligation | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<{
    receiptCode: string;
    verificationCode: string;
    concept: string;
    amount: number;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const [payForm, setPayForm] = useState({
    method: 'TARJETA_ONLINE' as PaymentMethod,
    payerName: '',
    payerCedula: '',
    payerEmail: '',
  });

  const runSearch = (q: string) => {
    setErrorMsg(null);
    setSuccessReceipt(null);
    startTransition(async () => {
      const res = await lookupPublicObligationsAction(tenantSlug, q);
      if (!res.success) {
        setErrorMsg(res.error || 'Error al consultar obligaciones');
        setResults(null);
        return;
      }
      setResults((res.obligations as PublicObligation[]) || []);
      setPendingTotal(res.pendingTotal || 0);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const openPayModal = (item: PublicObligation) => {
    setPayingItem(item);
    setPayForm({
      method: 'TARJETA_ONLINE',
      payerName: item.taxpayerName,
      payerCedula: item.taxpayerCedula,
      payerEmail: '',
    });
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingItem) return;
    setErrorMsg(null);

    startTransition(async () => {
      const res = await processPublicOnlinePaymentAction({
        tenantSlug,
        obligationId: payingItem.id,
        method: payForm.method,
        payerName: payForm.payerName,
        payerCedula: payForm.payerCedula,
        payerEmail: payForm.payerEmail || null,
      });

      if (!res.success || !res.receiptCode || !res.verificationCode) {
        setErrorMsg(res.error || 'No se pudo procesar el pago.');
        return;
      }

      setSuccessReceipt({
        receiptCode: res.receiptCode,
        verificationCode: res.verificationCode,
        concept: payingItem.concept,
        amount: payingItem.totalAmount,
      });
      setPayingItem(null);
      runSearch(query || payingItem.taxpayerCedula);
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16">
      {/* Header Institucional */}
      <header className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 text-white border-b border-emerald-500/30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <Link
            href={`/${tenantSlug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-white mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Portal Ciudadano de {canton}
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                Tesorería Digital Oficial — Pagos en Tiempo Real
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Consulta y Pagos en Línea — {tenantName}
              </h1>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Paga sin filas ni traslados: Impuesto Predial, planillas de Agua Potable (USAPA),
                Tasa de Basura, Centro RTV Borja, Patentes y Certificado de No Adeudar con comprobante QR verificable.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 -mt-5 space-y-6">
        {/* Buscador */}
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-lg space-y-3"
        >
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Consulta tus Obligaciones Municipales
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ingresa tu Cédula, RUC, Placa vehicular (RTV), Clave Catastral o Cuenta USAPA..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isPending ? 'Consultando...' : 'Consultar Valores'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <span>Ejemplos de consulta rápida:</span>
            {[
              { label: 'Cédula Predial/Agua (1500452319)', val: '1500452319' },
              { label: 'Placa RTV Borja (NAA-1245)', val: 'NAA-1245' },
              { label: 'Patente Papallacta (1500823410)', val: '1500823410' },
            ].map((ex) => (
              <button
                key={ex.val}
                type="button"
                onClick={() => {
                  setQuery(ex.val);
                  runSearch(ex.val);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </form>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
            {errorMsg}
          </div>
        )}

        {/* Comprobante de pago recién aprobado */}
        {successReceipt && (
          <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 dark:border-emerald-600 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                  ¡Pago Aprobado en Tiempo Real! — Comprobante {successReceipt.receiptCode}
                </h2>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                  {successReceipt.concept} • Monto cancelado:{' '}
                  <strong>${successReceipt.amount.toFixed(2)} USD</strong> • Código QR:{' '}
                  <span className="font-mono font-bold">{successReceipt.verificationCode}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`/api/payments/receipt-pdf/${successReceipt.verificationCode}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Descargar PDF
              </a>
              <Link
                href={`/verificar/${successReceipt.verificationCode}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs font-bold"
              >
                <QrCode className="w-4 h-4" />
                Verificar QR
              </Link>
            </div>
          </div>
        )}

        {/* Resultados */}
        {results !== null && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                Obligaciones Encontradas ({results.length})
              </h2>
              {pendingTotal > 0 ? (
                <div className="px-4 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-300 text-sm font-bold">
                  Total Pendiente: ${pendingTotal.toFixed(2)} USD
                </div>
              ) : results.length > 0 ? (
                <div className="px-4 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Al día con el GAD Municipal
                </div>
              ) : null}
            </div>

            {results.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-500">
                No se encontraron títulos de crédito pendientes o pagados para esa consulta.
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((item) => {
                  const isPaid = item.status === 'PAGADO';
                  return (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            {item.titleCode}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {TAX_LABELS[item.category]}
                          </span>
                          {item.referenceKey && (
                            <span className="text-xs font-mono text-slate-500">
                              Ref: {item.referenceKey}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {item.concept}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Contribuyente: <strong>{item.taxpayerName}</strong> ({item.taxpayerCedula}) •{' '}
                          {item.parish} • Vence: {new Date(item.dueDate).toLocaleDateString('es-EC')}
                        </p>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                        <div className="text-right">
                          <div className="text-xs text-slate-500">Valor Total</div>
                          <div className="text-xl font-black text-slate-900 dark:text-white">
                            ${item.totalAmount.toFixed(2)}
                          </div>
                        </div>

                        {isPaid && item.payment ? (
                          <div className="flex items-center gap-2">
                            <a
                              href={`/api/payments/receipt-pdf/${item.payment.verificationCode}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors"
                            >
                              <Download className="w-4 h-4" />
                              PDF
                            </a>
                            <Link
                              href={`/verificar/${item.payment.verificationCode}`}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-xs font-bold"
                            >
                              <QrCode className="w-4 h-4" />
                              QR
                            </Link>
                          </div>
                        ) : (
                          <button
                            onClick={() => openPayModal(item)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-4 h-4" />
                            Pagar Ahora
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Bloques informativos de beneficios */}
        {results === null && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {[
              {
                title: 'Ahorra Tiempo y Pasajes',
                desc: 'Cancela desde Papallacta, Cosanga, Cuyuja, Borja o Sumaco sin viajar hasta el Palacio Municipal en Baeza.',
              },
              {
                title: 'Comprobante con QR Verificable',
                desc: 'Cada pago genera al instante un comprobante PDF oficial con código QR auditable ante bancos y entidades públicas.',
              },
              {
                title: 'Acreditación en Tiempo Real',
                desc: 'Tu pago se refleja inmediatamente en la Tesorería Municipal y habilita trámites como RTV Borja o No Adeudar.',
              },
            ].map((b) => (
              <div
                key={b.title}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs"
              >
                <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-2" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{b.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{b.desc}</p>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Pasarela de Pago */}
      {payingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-bold">Pasarela Segura de Pago Municipal</h2>
              </div>
              <button
                onClick={() => setPayingItem(null)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                  {payingItem.titleCode}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {payingItem.concept}
                </div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
                  ${payingItem.totalAmount.toFixed(2)} USD
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Método de Pago</label>
                <select
                  value={payForm.method}
                  onChange={(e) =>
                    setPayForm({ ...payForm, method: e.target.value as PaymentMethod })
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="TARJETA_ONLINE">Tarjeta de Débito / Crédito (Visa / Mastercard)</option>
                  <option value="PAYPHONE">PayPhone Ecuador</option>
                  <option value="BOTON_BANCARIO">Botón de Pagos Bancario (BanEcuador / Pichincha / Pacífico)</option>
                  <option value="TRANSFERENCIA_BANCARIA">Transferencia Bancaria Directa</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nombre del Pagador</label>
                  <input
                    required
                    value={payForm.payerName}
                    onChange={(e) => setPayForm({ ...payForm, payerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cédula / RUC</label>
                  <input
                    required
                    value={payForm.payerCedula}
                    onChange={(e) => setPayForm({ ...payForm, payerCedula: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Correo Electrónico para Comprobante (Opcional)
                </label>
                <input
                  type="email"
                  value={payForm.payerEmail}
                  onChange={(e) => setPayForm({ ...payForm, payerEmail: e.target.value })}
                  placeholder="correo@ejemplo.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isPending ? 'Procesando...' : `Confirmar Pago ($${payingItem.totalAmount.toFixed(2)})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
