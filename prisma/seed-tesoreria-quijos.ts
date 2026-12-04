import 'dotenv/config';
import { prisma } from '../src/lib/db/prisma';
import { ObligationStatus, TaxCategory } from '@prisma/client';

async function main() {
  console.log('--- Iniciando Seed Fase 3 Tesorería Digital GAD Quijos ---');

  const quijos = await prisma.tenant.findUnique({ where: { slug: 'quijos' } });
  if (!quijos) throw new Error('Tenant quijos no encontrado.');

  await prisma.tenant.update({
    where: { id: quijos.id },
    data: { enablePayments: true },
  });

  const existing = await prisma.taxObligation.count({ where: { tenantId: quijos.id } });
  if (existing === 0) {
    const obligations: Array<{
      titleCode: string;
      category: TaxCategory;
      concept: string;
      taxpayerName: string;
      taxpayerCedula: string;
      referenceKey: string;
      parish: string;
      periodYear: number;
      periodMonth?: number;
      baseAmount: number;
      interestAmount?: number;
      discountAmount?: number;
      totalAmount: number;
      dueDate: Date;
      status: ObligationStatus;
    }> = [
      {
        titleCode: 'TIT-QUI-2026-0001',
        category: 'PREDIAL_URBANO',
        concept: 'Impuesto Predial Urbano 2026 — Predio Cabecera Baeza',
        taxpayerName: 'Luis Fernando Caiza',
        taxpayerCedula: '1500452319',
        referenceKey: 'CAT-150750-0102',
        parish: 'Baeza',
        periodYear: 2026,
        baseAmount: 64.5,
        discountAmount: 6.45,
        totalAmount: 58.05,
        dueDate: new Date('2026-12-31'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0002',
        category: 'AGUA_USAPA',
        concept: 'Planilla Agua Potable y Alcantarillado USAPA — Noviembre 2026',
        taxpayerName: 'Luis Fernando Caiza',
        taxpayerCedula: '1500452319',
        referenceKey: 'USAPA-00418',
        parish: 'Baeza',
        periodYear: 2026,
        periodMonth: 11,
        baseAmount: 11.2,
        totalAmount: 11.2,
        dueDate: new Date('2026-12-20'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0003',
        category: 'TASA_BASURA',
        concept: 'Tasa de Recolección de Desechos Sólidos — Noviembre 2026',
        taxpayerName: 'Luis Fernando Caiza',
        taxpayerCedula: '1500452319',
        referenceKey: 'USAPA-00418',
        parish: 'Baeza',
        periodYear: 2026,
        periodMonth: 11,
        baseAmount: 3.5,
        totalAmount: 3.5,
        dueDate: new Date('2026-12-20'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0004',
        category: 'RTV_MATRICULACION',
        concept: 'Tasa Revisión Técnica Vehicular (Centro RTV Borja) y Rodaje Municipal',
        taxpayerName: 'Segundo Bolívar Andy',
        taxpayerCedula: '1500391028',
        referenceKey: 'NAA-1245',
        parish: 'Cosanga',
        periodYear: 2026,
        baseAmount: 27.0,
        totalAmount: 27.0,
        dueDate: new Date('2026-12-28'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0005',
        category: 'PATENTE_MUNICIPAL',
        concept: 'Patente Municipal Anual 2026 — Hostal Termas Papallacta',
        taxpayerName: 'Carmen Lucía Vinueza',
        taxpayerCedula: '1500823410',
        referenceKey: 'PAT-2026-0089',
        parish: 'Papallacta',
        periodYear: 2026,
        baseAmount: 85.0,
        totalAmount: 85.0,
        dueDate: new Date('2026-12-31'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0006',
        category: 'RECONEXION_AGUA',
        concept: 'Tasa de Reconexión de Servicio de Agua Potable USAPA',
        taxpayerName: 'María Elena Licuy',
        taxpayerCedula: '1500678124',
        referenceKey: 'USAPA-01105',
        parish: 'San Francisco de Borja',
        periodYear: 2026,
        baseAmount: 10.0,
        totalAmount: 10.0,
        dueDate: new Date('2026-12-25'),
        status: 'PENDIENTE',
      },
      {
        titleCode: 'TIT-QUI-2026-0007',
        category: 'CERTIFICADO_NO_ADEUDAR',
        concept: 'Emisión de Certificado de No Adeudar al GAD Municipal',
        taxpayerName: 'María Elena Licuy',
        taxpayerCedula: '1500678124',
        referenceKey: 'CERT-2026-0007',
        parish: 'San Francisco de Borja',
        periodYear: 2026,
        baseAmount: 3.0,
        totalAmount: 3.0,
        dueDate: new Date('2026-12-31'),
        status: 'PAGADO',
      },
    ];

    for (const ob of obligations) {
      const created = await prisma.taxObligation.create({
        data: {
          tenantId: quijos.id,
          ...ob,
          paidAt: ob.status === 'PAGADO' ? new Date() : null,
        },
      });

      if (ob.status === 'PAGADO') {
        await prisma.paymentTransaction.create({
          data: {
            tenantId: quijos.id,
            receiptCode: 'REC-QUI-2026-0001',
            verificationCode: 'VER-QUI-9A4B7C21',
            obligationId: created.id,
            amountPaid: created.totalAmount,
            method: 'TARJETA_ONLINE',
            gatewayProvider: 'PASARELA_GAD_ONLINE',
            gatewayTxId: 'TX-20261204-0001',
            payerName: created.taxpayerName,
            payerCedula: created.taxpayerCedula,
            status: 'APROBADO',
          },
        });
      }
    }
    console.log(`✔ ${obligations.length} títulos tributarios del GAD Quijos creados.`);
  }

  console.log('--- Seed Fase 3 Tesorería Digital finalizado con éxito ---');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
