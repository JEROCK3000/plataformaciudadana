import { NextResponse } from 'next/server';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { getInstitutionalEfficiencyAction } from '@/lib/actions/efficiency';
import { writeLog } from '@/lib/logs';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenantAdmin();

    const [tenant, efficiency, workOrders, fleetCount, fuelAgg, treasuryAgg] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId } }),
      getInstitutionalEfficiencyAction(),
      prisma.workOrder.findMany({ where: { tenantId }, select: { status: true, actualCost: true } }),
      prisma.fleetVehicle.count({ where: { tenantId, isActive: true } }),
      prisma.fuelDispatch.aggregate({
        where: { tenantId },
        _sum: { gallons: true, totalCost: true },
        _count: { id: true },
      }),
      prisma.paymentTransaction.aggregate({
        where: { tenantId, status: 'APROBADO' },
        _sum: { amountPaid: true },
        _count: { id: true },
      }),
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Portada / Membrete Institucional
    doc.setFillColor(6, 95, 70);
    doc.rect(0, 0, 210, 38, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text((tenant?.name || 'GAD MUNICIPAL DEL CANTÓN QUIJOS').toUpperCase(), 14, 15);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'normal');
    doc.text('INFORME CONSOLIDADO DE RENDICIÓN DE CUENTAS (CPCCS / COOTAD ART. 266)', 14, 23);
    doc.setFontSize(9);
    doc.text(
      `Alcaldía: ${tenant?.candidateName || 'Brandon Aliaga'} | Fecha de corte: ${todayStr} | Cantón ${tenant?.canton || 'Quijos'}, ${tenant?.province || 'Napo'}`,
      14,
      31
    );

    // 1. Resumen Ejecutivo Consolidado
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('1. RESUMEN EJECUTIVO DE GESTIÓN INSTITUCIONAL', 14, 48);

    const completedOt = workOrders.filter((w) => w.status === 'COMPLETADA').length;
    const totalOtCost = workOrders.reduce((acc, w) => acc + w.actualCost, 0);

    autoTable(doc, {
      startY: 52,
      head: [['Eje de Gestión Municipal', 'Indicador Clave', 'Resultado Consolidado']],
      body: [
        [
          'Atención Ciudadana (G-CRM)',
          'Reportes resueltos / totales',
          `${efficiency.summary.resolvedReports} / ${efficiency.summary.totalReports} (${efficiency.summary.globalResolutionRate}% global)`,
        ],
        [
          'Ventanilla Única de Trámites',
          'Trámites finalizados / ingresados',
          `${efficiency.summary.completedProcedures} / ${efficiency.summary.totalProcedures}`,
        ],
        [
          'Obra Pública y Cuadrillas (OT)',
          'Órdenes de Trabajo y costo ejecutado',
          `${workOrders.length} OTs (${completedOt} cerradas) • $${totalOtCost.toFixed(2)} USD`,
        ],
        [
          'Flota, Maquinaria y Combustible',
          'Unidades activas y consumo registrado',
          `${fleetCount} unidades • ${(fuelAgg._sum.gallons || 0).toFixed(1)} gal ($${(fuelAgg._sum.totalCost || 0).toFixed(2)})`,
        ],
        [
          'Tesorería Digital y Recaudación',
          'Comprobantes QR y recaudación',
          `${treasuryAgg._count.id} comprobantes • $${(treasuryAgg._sum.amountPaid || 0).toFixed(2)} USD`,
        ],
      ],
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 9 },
    });

    // 2. Eficiencia por Dirección Departamental
    const nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 115;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('2. DESEMPEÑO Y CUMPLIMIENTO SLA POR DIRECCIÓN DEPARTAMENTAL', 14, nextY + 12);

    autoTable(doc, {
      startY: nextY + 16,
      head: [['Dirección', 'Director / Jefe', 'Rep.', 'Trám.', '% Resol.', '% SLA']],
      body: efficiency.directionMetrics.map((d) => [
        d.shortName,
        d.directorName,
        `${d.resolvedReports}/${d.totalReports}`,
        `${d.completedProcedures}/${d.totalProcedures}`,
        `${d.resolutionRate}%`,
        `${d.slaComplianceRate}%`,
      ]),
      headStyles: { fillColor: [6, 95, 70] },
      styles: { fontSize: 8.5 },
    });

    // Numeración de páginas
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Plataforma GovTech SOLINTEEC — Informe Oficial de Rendición de Cuentas | Página ${i} de ${pageCount}`,
        14,
        290
      );
    }

    const pdfBytes = doc.output('arraybuffer');
    const filename = `Rendicion-Cuentas-CPCCS-${tenant?.slug || 'quijos'}-${todayStr}.pdf`;
    writeLog('AUDIT', tenantId, session.id, `Informe PDF Rendición de Cuentas generado: ${filename}`);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error generating CPCCS PDF:', error);
    return NextResponse.json({ error: 'Error al generar Informe de Rendición de Cuentas' }, { status: 500 });
  }
}
