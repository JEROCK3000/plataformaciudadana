import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { getInstitutionalEfficiencyAction } from '@/lib/actions/efficiency';
import { requireTenantAdmin } from '@/lib/auth/session';
import { writeLog } from '@/lib/logs';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenantAdmin();
    const data = await getInstitutionalEfficiencyAction();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SOLINTEEC Plataforma GAD Enterprise';
    workbook.created = new Date();

    const todayStr = new Date().toISOString().slice(0, 10);

    // Hoja 1: Eficiencia por Dirección
    const sheetDir = workbook.addWorksheet('Eficiencia por Dirección');
    sheetDir.mergeCells('A1:K1');
    sheetDir.getCell('A1').value = 'INFORME DE EFICIENCIA INSTITUCIONAL POR DIRECCIÓN DEPARTAMENTAL';
    sheetDir.getCell('A1').font = { size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    sheetDir.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    sheetDir.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
    sheetDir.getRow(1).height = 28;

    sheetDir.mergeCells('A2:K2');
    sheetDir.getCell('A2').value = `Generado el ${todayStr} | Resolución Global: ${data.summary.globalResolutionRate}% | Casos Vencidos SLA: ${data.summary.totalOverdue}`;
    sheetDir.getCell('A2').font = { size: 10, italic: true, color: { argb: 'FF334155' } };

    sheetDir.addRow([]);
    const dirHeaders = [
      'Dirección',
      'Director / Jefe',
      'SLA (h)',
      'Reportes',
      'Rep. Resueltos',
      'Trámites',
      'Trám. Finalizados',
      'Vencidos SLA',
      '% Resolución',
      '% Cumpl. SLA',
      'Prom. Cierre (h)',
    ];
    const headerRow = sheetDir.addRow(dirHeaders);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    headerRow.height = 22;

    for (const d of data.directionMetrics) {
      sheetDir.addRow([
        d.name,
        d.directorName,
        d.slaHours,
        d.totalReports,
        d.resolvedReports,
        d.totalProcedures,
        d.completedProcedures,
        d.overdueReports + d.overdueProcedures,
        `${d.resolutionRate}%`,
        `${d.slaComplianceRate}%`,
        d.avgResolutionHours,
      ]);
    }

    sheetDir.columns = [
      { width: 42 },
      { width: 26 },
      { width: 10 },
      { width: 12 },
      { width: 14 },
      { width: 12 },
      { width: 16 },
      { width: 14 },
      { width: 14 },
      { width: 14 },
      { width: 16 },
    ];

    // Hoja 2: Eficiencia por Funcionario
    const sheetOff = workbook.addWorksheet('Eficiencia por Funcionario');
    sheetOff.mergeCells('A1:I1');
    sheetOff.getCell('A1').value = 'EVALUACIÓN DE DESEMPEÑO POR FUNCIONARIO MUNICIPAL';
    sheetOff.getCell('A1').font = { size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    sheetOff.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    sheetOff.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
    sheetOff.getRow(1).height = 28;

    sheetOff.addRow([]);
    const offHeaderRow = sheetOff.addRow([
      'Funcionario',
      'Cargo',
      'Dirección',
      'Reportes Asig.',
      'Rep. Resueltos',
      'Trámites Asig.',
      'Trám. Finalizados',
      'Vencidos SLA',
      '% Eficiencia',
    ]);
    offHeaderRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    offHeaderRow.height = 22;

    for (const o of data.officialMetrics) {
      sheetOff.addRow([
        o.name,
        o.jobTitle,
        o.directionName,
        o.assignedReports,
        o.resolvedReports,
        o.assignedProcedures,
        o.completedProcedures,
        o.overdueCount,
        `${o.efficiencyRate}%`,
      ]);
    }

    sheetOff.columns = [
      { width: 28 },
      { width: 28 },
      { width: 24 },
      { width: 14 },
      { width: 14 },
      { width: 14 },
      { width: 16 },
      { width: 14 },
      { width: 14 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `Eficiencia-GAD-${todayStr}.xlsx`;

    writeLog('INFO', tenantId, session.id, `Reporte XLSX de eficiencia generado: ${filename}`);

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error generating efficiency Excel:', error);
    return NextResponse.json({ error: 'Error al generar reporte Excel de eficiencia' }, { status: 500 });
  }
}
