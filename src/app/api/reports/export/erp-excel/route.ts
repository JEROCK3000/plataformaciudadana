import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/db/prisma';
import { requireTenantAdmin } from '@/lib/auth/session';
import { writeLog } from '@/lib/logs';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { session, tenantId } = await requireTenantAdmin();

    const [items, vehicles, dispatches] = await Promise.all([
      prisma.inventoryItem.findMany({ where: { tenantId, isActive: true }, orderBy: { sku: 'asc' } }),
      prisma.fleetVehicle.findMany({
        where: { tenantId, isActive: true },
        include: { direction: { select: { shortName: true } } },
        orderBy: { code: 'asc' },
      }),
      prisma.fuelDispatch.findMany({
        where: { tenantId },
        include: { vehicle: { select: { code: true, name: true } }, workOrder: { select: { orderCode: true } } },
        orderBy: { dispatchedAt: 'desc' },
        take: 200,
      }),
    ]);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SOLINTEEC G-ERP Municipal';
    const todayStr = new Date().toISOString().slice(0, 10);

    // Hoja 1: Bodega
    const s1 = workbook.addWorksheet('Bodega y Existencias');
    s1.mergeCells('A1:H1');
    s1.getCell('A1').value = `INVENTARIO MULTI-ALMACÉN GAD — ${todayStr}`;
    s1.getCell('A1').font = { size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    s1.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    s1.getRow(1).height = 26;

    const h1 = s1.addRow(['SKU', 'Descripción', 'Categoría', 'Bodega', 'Unidad', 'Stock', 'Mínimo', 'Valor Total USD']);
    h1.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    });
    for (const i of items) {
      s1.addRow([i.sku, i.name, i.category, i.warehouseName, i.unit, i.currentStock, i.minStock, Number((i.currentStock * i.unitCost).toFixed(2))]);
    }
    s1.columns = [{ width: 16 }, { width: 38 }, { width: 20 }, { width: 24 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 16 }];

    // Hoja 2: Flota
    const s2 = workbook.addWorksheet('Flota y Maquinaria');
    const h2 = s2.addRow(['Código', 'Placa', 'Unidad', 'Tipo', 'Estado', 'Medidor', 'Lectura', 'Dirección', 'Operador']);
    h2.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    });
    for (const v of vehicles) {
      s2.addRow([v.code, v.plate || '', v.name, v.type, v.status, v.meterUnit, v.currentMeter, v.direction?.shortName || '', v.assignedDriver || '']);
    }
    s2.columns = [{ width: 12 }, { width: 12 }, { width: 34 }, { width: 20 }, { width: 16 }, { width: 10 }, { width: 12 }, { width: 20 }, { width: 24 }];

    // Hoja 3: Combustibles
    const s3 = workbook.addWorksheet('Vales de Combustible');
    const h3 = s3.addRow(['Vale', 'Fecha', 'Unidad', 'OT', 'Tipo', 'Galones', 'Total USD', 'Lectura', 'Anomalía']);
    h3.eachCell((c) => {
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF92400E' } };
    });
    for (const d of dispatches) {
      s3.addRow([
        d.voucherCode,
        d.dispatchedAt.toISOString().slice(0, 10),
        `${d.vehicle.code} - ${d.vehicle.name}`,
        d.workOrder?.orderCode || '',
        d.fuelType,
        d.gallons,
        d.totalCost,
        d.meterReading,
        d.isAnomaly ? d.anomalyReason || 'SÍ' : 'OK',
      ]);
    }
    s3.columns = [{ width: 18 }, { width: 12 }, { width: 32 }, { width: 18 }, { width: 12 }, { width: 10 }, { width: 12 }, { width: 12 }, { width: 30 }];

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `G-ERP-Bodega-Flota-${todayStr}.xlsx`;
    writeLog('INFO', tenantId, session.id, `Reporte XLSX G-ERP generado: ${filename}`);

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error generating ERP excel:', error);
    return NextResponse.json({ error: 'Error al generar Excel G-ERP' }, { status: 500 });
  }
}
