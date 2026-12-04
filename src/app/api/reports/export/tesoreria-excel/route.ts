import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { writeLog } from '@/lib/logs';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenantAdmin();

    const transactions = await prisma.paymentTransaction.findMany({
      where: { tenantId },
      include: { obligation: true },
      orderBy: { paidAt: 'desc' },
      take: 500,
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SOLINTEEC Tesorería Digital';
    const todayStr = new Date().toISOString().slice(0, 10);

    const sheet = workbook.addWorksheet('Cierre de Caja y Recaudación');
    sheet.mergeCells('A1:I1');
    sheet.getCell('A1').value = `REPORTE OFICIAL DE RECAUDACIÓN Y TESORERÍA — ${todayStr}`;
    sheet.getCell('A1').font = { size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    sheet.getRow(1).height = 26;

    const header = sheet.addRow([
      'Comprobante',
      'Fecha',
      'Título',
      'Rubro',
      'Contribuyente',
      'Cédula/RUC',
      'Canal Pago',
      'Código QR',
      'Monto USD',
    ]);
    header.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    });

    let total = 0;
    for (const t of transactions) {
      total += t.amountPaid;
      sheet.addRow([
        t.receiptCode,
        t.paidAt.toISOString().slice(0, 19).replace('T', ' '),
        t.obligation.titleCode,
        t.obligation.category,
        t.payerName,
        t.payerCedula,
        t.method,
        t.verificationCode,
        t.amountPaid,
      ]);
    }

    const totalRow = sheet.addRow(['', '', '', '', '', '', '', 'TOTAL RECAUDADO:', Number(total.toFixed(2))]);
    totalRow.font = { bold: true };

    sheet.columns = [
      { width: 18 },
      { width: 20 },
      { width: 18 },
      { width: 22 },
      { width: 28 },
      { width: 15 },
      { width: 20 },
      { width: 18 },
      { width: 14 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `Tesoreria-Recaudacion-${todayStr}.xlsx`;
    writeLog('INFO', tenantId, session.id, `Reporte XLSX de Tesorería generado: ${filename}`);

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error generating treasury excel:', error);
    return NextResponse.json({ error: 'Error al generar Excel de Tesorería' }, { status: 500 });
  }
}
