import { NextResponse } from 'next/server';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const cleanCode = decodeURIComponent(code).trim().toUpperCase();

    const payment = await prisma.paymentTransaction.findUnique({
      where: { verificationCode: cleanCode },
      include: {
        tenant: { select: { name: true, canton: true, province: true } },
        obligation: true,
      },
    });

    if (!payment) {
      return NextResponse.json({ error: 'Comprobante no encontrado' }, { status: 404 });
    }

    const origin = new URL(request.url).origin;
    const verifyUrl = `${origin}/verificar/${payment.verificationCode}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1 });

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Encabezado Institucional
    doc.setFillColor(6, 95, 70);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.text(payment.tenant.name.toUpperCase(), 14, 15);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `TESORERÍA MUNICIPAL — COMPROBANTE ELECTRÓNICO DE RECAUDACIÓN`,
      14,
      23
    );
    doc.text(`Cantón ${payment.tenant.canton}, Provincia de ${payment.tenant.province}`, 14, 29);

    // Bloque Datos Principales
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`COMPROBANTE Nº ${payment.receiptCode}`, 14, 48);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Código de Verificación QR: ${payment.verificationCode}`, 14, 55);
    doc.text(`Fecha y Hora de Pago: ${new Date(payment.paidAt).toLocaleString('es-EC')}`, 14, 61);
    doc.text(`Canal de Pago: ${payment.method} (${payment.gatewayProvider})`, 14, 67);

    // QR a la derecha
    doc.addImage(qrDataUrl, 'PNG', 155, 40, 40, 40);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Escanee para validar autenticidad', 153, 84);

    // Detalle del contribuyente y rubro
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 92, 196, 92);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('DATOS DEL CONTRIBUYENTE Y OBLIGACIÓN', 14, 102);

    const rows: Array<[string, string]> = [
      ['Contribuyente:', payment.payerName],
      ['Cédula / RUC:', payment.payerCedula],
      ['Título de Crédito:', payment.obligation.titleCode],
      ['Rubro:', payment.obligation.category],
      ['Concepto:', payment.obligation.concept],
      ['Referencia / Clave / Placa:', payment.obligation.referenceKey || 'N/A'],
      ['Parroquia:', payment.obligation.parish],
      ['Valor Base:', `$${payment.obligation.baseAmount.toFixed(2)} USD`],
      ['Descuento:', `-$${payment.obligation.discountAmount.toFixed(2)} USD`],
      ['Interés:', `$${payment.obligation.interestAmount.toFixed(2)} USD`],
    ];

    let y = 112;
    doc.setFontSize(10);
    for (const [k, v] of rows) {
      doc.setFont('helvetica', 'bold');
      doc.text(k, 14, y);
      doc.setFont('helvetica', 'normal');
      doc.text(v, 68, y);
      y += 8;
    }

    // Total Cancelado
    doc.setFillColor(236, 253, 245);
    doc.roundedRect(14, y + 4, 182, 16, 3, 3, 'F');
    doc.setTextColor(6, 95, 70);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL CANCELADO: $${payment.amountPaid.toFixed(2)} USD`, 20, y + 14);

    // Pie institucional
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Verificación pública en línea: ${verifyUrl}`,
      14,
      275
    );
    doc.text(
      'Documento generado electrónicamente por la Plataforma GovTech SOLINTEEC — Válido sin firma manuscrita.',
      14,
      281
    );

    const pdfBytes = doc.output('arraybuffer');
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Comprobante-${payment.receiptCode}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Error generating receipt PDF:', error);
    return NextResponse.json({ error: 'Error al generar comprobante PDF' }, { status: 500 });
  }
}
