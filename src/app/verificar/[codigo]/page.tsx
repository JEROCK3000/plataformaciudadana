import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/db/prisma';
import { ShieldCheck, XCircle, Download, Building2, CheckCircle2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function VerifyDocumentPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const cleanCode = decodeURIComponent(codigo).trim().toUpperCase();

  const payment = await prisma.paymentTransaction.findUnique({
    where: { verificationCode: cleanCode },
    include: {
      tenant: { select: { name: true, canton: true, province: true, slug: true } },
      obligation: true,
    },
  });

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        {payment ? (
          <>
            <div className="bg-emerald-600 text-white p-6 text-center">
              <ShieldCheck className="w-12 h-12 mx-auto mb-2" />
              <h1 className="text-xl font-extrabold">Documento Municipal Auténtico y Verificado</h1>
              <p className="text-xs text-emerald-100 mt-1">
                {payment.tenant.name} • Cantón {payment.tenant.canton}, {payment.tenant.province}
              </p>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Estado de Validación
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {payment.status}
                </span>
              </div>

              <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Código Verificación QR</dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-white">
                    {payment.verificationCode}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Nº Comprobante</dt>
                  <dd className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {payment.receiptCode}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Título de Crédito</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                    {payment.obligation.titleCode}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Concepto</dt>
                  <dd className="font-semibold text-right text-slate-900 dark:text-white">
                    {payment.obligation.concept}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Contribuyente</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">
                    {payment.payerName} ({payment.payerCedula})
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Monto Cancelado</dt>
                  <dd className="font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                    ${payment.amountPaid.toFixed(2)} USD
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Fecha y Hora de Pago</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {new Date(payment.paidAt).toLocaleString('es-EC')}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/${payment.tenant.slug}/pagos`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-600"
                >
                  <Building2 className="w-4 h-4" /> Ir a Pagos en Línea
                </Link>
                <a
                  href={`/api/payments/receipt-pdf/${payment.verificationCode}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" /> Descargar Comprobante PDF
                </a>
              </div>
            </div>
          </>
        ) : (
          <div className="p-8 text-center space-y-3">
            <XCircle className="w-12 h-12 text-red-500 mx-auto" />
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Código de Verificación No Encontrado
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              El código <span className="font-mono font-bold">{cleanCode}</span> no corresponde a
              ningún comprobante oficial emitido por la Tesorería Municipal.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
