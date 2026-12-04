'use server';

import crypto from 'crypto';
import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';
import { PaymentMethod, TaxCategory } from '@prisma/client';

const createObligationSchema = z.object({
  category: z.nativeEnum(TaxCategory),
  concept: z.string().min(4).max(200),
  taxpayerName: z.string().min(3).max(140),
  taxpayerCedula: z.string().min(10).max(13),
  referenceKey: z.string().max(60).optional().nullable(),
  parish: z.string().min(2).max(80).default('Baeza'),
  periodYear: z.coerce.number().int().min(2020).max(2035).default(2026),
  periodMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  baseAmount: z.coerce.number().positive(),
  interestAmount: z.coerce.number().min(0).default(0),
  discountAmount: z.coerce.number().min(0).default(0),
  dueDate: z.string().min(1),
});

const processOnlinePaymentSchema = z.object({
  tenantSlug: z.string().min(1),
  obligationId: z.string().min(1),
  method: z.nativeEnum(PaymentMethod),
  payerName: z.string().min(3).max(140),
  payerCedula: z.string().min(10).max(13),
  payerEmail: z.string().email().optional().or(z.literal('')).nullable(),
});

function buildVerificationCode(prefix: string): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `VER-${prefix}-${rand}`;
}

export async function lookupPublicObligationsAction(tenantSlug: string, query: string) {
  const clean = query.trim();
  if (clean.length < 4) {
    return {
      success: false,
      error: 'Ingrese al menos 4 caracteres (Cédula, RUC, Placa, Clave Catastral o Cuenta USAPA).',
    };
  }

  const tenant = await prisma.tenant.findUnique({
    where: { slug: tenantSlug },
    select: { id: true, name: true, slug: true, enablePayments: true },
  });
  if (!tenant) return { success: false, error: 'Municipio no encontrado.' };

  const obligations = await prisma.taxObligation.findMany({
    where: {
      tenantId: tenant.id,
      status: { not: 'ANULADO' },
      OR: [
        { taxpayerCedula: { equals: clean } },
        { referenceKey: { equals: clean } },
        { titleCode: { equals: clean.toUpperCase() } },
      ],
    },
    include: {
      payment: {
        select: {
          receiptCode: true,
          verificationCode: true,
          method: true,
          paidAt: true,
        },
      },
    },
    orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
  });

  const pendingTotal = obligations
    .filter((o) => o.status === 'PENDIENTE' || o.status === 'VENCIDO')
    .reduce((acc, o) => acc + o.totalAmount, 0);

  return {
    success: true,
    obligations,
    pendingTotal: Number(pendingTotal.toFixed(2)),
    hasNoDebt: obligations.length > 0 && pendingTotal === 0,
  };
}

export async function processPublicOnlinePaymentAction(
  raw: z.input<typeof processOnlinePaymentSchema>
) {
  try {
    const data = processOnlinePaymentSchema.parse(raw);

    const tenant = await prisma.tenant.findUnique({
      where: { slug: data.tenantSlug },
      select: { id: true, slug: true },
    });
    if (!tenant) return { success: false, error: 'Municipio no encontrado.' };

    const obligation = await prisma.taxObligation.findFirst({
      where: { id: data.obligationId, tenantId: tenant.id },
      include: { payment: true },
    });

    if (!obligation) return { success: false, error: 'Título de crédito no encontrado.' };
    if (obligation.status === 'PAGADO' || obligation.payment) {
      return { success: false, error: 'Esta obligación ya se encuentra cancelada.' };
    }
    if (obligation.status === 'ANULADO') {
      return { success: false, error: 'Esta obligación está anulada.' };
    }

    const prefix = tenant.slug.slice(0, 3).toUpperCase();
    const year = new Date().getFullYear();
    const txCount = await prisma.paymentTransaction.count({ where: { tenantId: tenant.id } });
    const receiptCode = `REC-${prefix}-${year}-${String(txCount + 1).padStart(4, '0')}`;
    const verificationCode = buildVerificationCode(prefix);
    const gatewayTxId = `GW-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const payment = await prisma.$transaction(async (tx) => {
      await tx.taxObligation.update({
        where: { id: obligation.id },
        data: { status: 'PAGADO', paidAt: new Date() },
      });

      return tx.paymentTransaction.create({
        data: {
          tenantId: tenant.id,
          receiptCode,
          verificationCode,
          obligationId: obligation.id,
          amountPaid: obligation.totalAmount,
          method: data.method,
          gatewayProvider:
            data.method === 'PAYPHONE'
              ? 'PAYPHONE_EC'
              : data.method === 'BOTON_BANCARIO'
              ? 'BOTON_BANCARIO_EC'
              : 'PASARELA_GAD_ONLINE',
          gatewayTxId,
          payerName: data.payerName,
          payerCedula: data.payerCedula.trim(),
          payerEmail: data.payerEmail || null,
          status: 'APROBADO',
        },
      });
    });

    writeLog(
      'AUDIT',
      tenant.id,
      `citizen:${data.payerCedula}`,
      `Pago en línea aprobado: ${receiptCode} (${obligation.titleCode}) por $${obligation.totalAmount.toFixed(2)} vía ${data.method}`
    );

    revalidatePath(`/${tenant.slug}/pagos`);
    revalidatePath('/admin/tesoreria');
    return {
      success: true,
      receiptCode: payment.receiptCode,
      verificationCode: payment.verificationCode,
      gatewayTxId: payment.gatewayTxId,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al procesar pago en línea',
    };
  }
}

export async function getTreasuryWorkspaceAction() {
  const { tenantId } = await requireTenantAdmin();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [obligations, transactions, tenant] = await Promise.all([
    prisma.taxObligation.findMany({
      where: { tenantId },
      include: {
        payment: {
          select: {
            receiptCode: true,
            verificationCode: true,
            method: true,
            paidAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.paymentTransaction.findMany({
      where: { tenantId },
      include: {
        obligation: {
          select: { titleCode: true, category: true, concept: true, referenceKey: true, parish: true },
        },
      },
      orderBy: { paidAt: 'desc' },
      take: 100,
    }),
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true, parishes: true } }),
  ]);

  const totalCollected = transactions
    .filter((t) => t.status === 'APROBADO')
    .reduce((acc, t) => acc + t.amountPaid, 0);
  const todayCollected = transactions
    .filter((t) => t.status === 'APROBADO' && t.paidAt >= startOfToday)
    .reduce((acc, t) => acc + t.amountPaid, 0);
  const pendingReceivable = obligations
    .filter((o) => o.status === 'PENDIENTE' || o.status === 'VENCIDO')
    .reduce((acc, o) => acc + o.totalAmount, 0);

  const parishes = Array.isArray(tenant?.parishes) ? (tenant.parishes as string[]) : ['Baeza'];

  return {
    success: true,
    obligations,
    transactions,
    tenantSlug: tenant?.slug || 'quijos',
    parishes,
    summary: {
      totalCollected: Number(totalCollected.toFixed(2)),
      todayCollected: Number(todayCollected.toFixed(2)),
      pendingReceivable: Number(pendingReceivable.toFixed(2)),
      transactionsCount: transactions.length,
    },
  };
}

export async function createTaxObligationAction(raw: z.input<typeof createObligationSchema>) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = createObligationSchema.parse(raw);

    const [tenant, count] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.taxObligation.count({ where: { tenantId } }),
    ]);

    const prefix = (tenant?.slug || 'GAD').slice(0, 3).toUpperCase();
    const titleCode = `TIT-${prefix}-${data.periodYear}-${String(count + 1).padStart(4, '0')}`;
    const totalAmount = Number(
      Math.max(0, data.baseAmount + data.interestAmount - data.discountAmount).toFixed(2)
    );

    await prisma.taxObligation.create({
      data: {
        tenantId,
        titleCode,
        category: data.category,
        concept: data.concept,
        taxpayerName: data.taxpayerName,
        taxpayerCedula: data.taxpayerCedula.trim(),
        referenceKey: data.referenceKey || null,
        parish: data.parish,
        periodYear: data.periodYear,
        periodMonth: data.periodMonth ?? null,
        baseAmount: data.baseAmount,
        interestAmount: data.interestAmount,
        discountAmount: data.discountAmount,
        totalAmount,
        dueDate: new Date(data.dueDate),
        status: 'PENDIENTE',
      },
    });

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Título de crédito emitido: ${titleCode} (${data.category}) por $${totalAmount}`
    );

    revalidatePath('/admin/tesoreria');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al emitir título de crédito',
    };
  }
}

export async function collectInCashierAction(obligationId: string) {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const obligation = await prisma.taxObligation.findFirst({
      where: { id: obligationId, tenantId },
      include: { payment: true },
    });
    if (!obligation) return { success: false, error: 'Título no encontrado.' };
    if (obligation.status === 'PAGADO' || obligation.payment) {
      return { success: false, error: 'Este título ya está pagado.' };
    }

    const [tenant, txCount] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } }),
      prisma.paymentTransaction.count({ where: { tenantId } }),
    ]);

    const prefix = (tenant?.slug || 'GAD').slice(0, 3).toUpperCase();
    const year = new Date().getFullYear();
    const receiptCode = `REC-${prefix}-${year}-${String(txCount + 1).padStart(4, '0')}`;
    const verificationCode = buildVerificationCode(prefix);

    await prisma.$transaction([
      prisma.taxObligation.update({
        where: { id: obligation.id },
        data: { status: 'PAGADO', paidAt: new Date() },
      }),
      prisma.paymentTransaction.create({
        data: {
          tenantId,
          receiptCode,
          verificationCode,
          obligationId: obligation.id,
          amountPaid: obligation.totalAmount,
          method: 'VENTANILLA_CAJA',
          gatewayProvider: 'CAJA_MUNICIPAL',
          payerName: obligation.taxpayerName,
          payerCedula: obligation.taxpayerCedula,
          processedById: session.id,
          status: 'APROBADO',
        },
      }),
    ]);

    writeLog(
      'AUDIT',
      tenantId,
      session.id,
      `Cobro en ventanilla registrado: ${receiptCode} (${obligation.titleCode}) por $${obligation.totalAmount.toFixed(2)}`
    );

    revalidatePath('/admin/tesoreria');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al registrar cobro en ventanilla',
    };
  }
}
