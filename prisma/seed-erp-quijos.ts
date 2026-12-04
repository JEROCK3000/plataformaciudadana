import 'dotenv/config';
import { prisma } from '../src/lib/db/prisma';
import { FleetStatus, FleetType, FuelType, InventoryCategory } from '@prisma/client';

async function main() {
  console.log('--- Iniciando Seed Fase 2 G-ERP Operativo GAD Quijos ---');

  const quijos = await prisma.tenant.findUnique({ where: { slug: 'quijos' } });
  if (!quijos) throw new Error('Tenant quijos no encontrado.');

  await prisma.tenant.update({
    where: { id: quijos.id },
    data: { enableErp: true },
  });

  const dirs = await prisma.municipalDirection.findMany({ where: { tenantId: quijos.id } });
  const dirByCode = new Map(dirs.map((d) => [d.code, d.id]));

  const adminUser = await prisma.user.findFirst({ where: { tenantId: quijos.id } });

  // 1. Inventario Multi-Almacén (Repuestos, Oficina, EPP, Herramientas, Obra, USAPA)
  const items: Array<{
    sku: string;
    name: string;
    category: InventoryCategory;
    warehouseName: string;
    unit: string;
    currentStock: number;
    minStock: number;
    unitCost: number;
    locationBin: string;
  }> = [
    {
      sku: 'REP-CAT-416',
      name: 'Filtro Hidráulico Caterpillar 416F2 (Original)',
      category: 'REPUESTOS',
      warehouseName: 'Bodega Talleres Borja',
      unit: 'Unidad',
      currentStock: 6,
      minStock: 3,
      unitCost: 68.5,
      locationBin: 'EST-A1',
    },
    {
      sku: 'REP-HIN-500',
      name: 'Juego de Zapatas de Freno Volqueta Hino GH',
      category: 'REPUESTOS',
      warehouseName: 'Bodega Talleres Borja',
      unit: 'Juego',
      currentStock: 2,
      minStock: 3,
      unitCost: 145.0,
      locationBin: 'EST-A4',
    },
    {
      sku: 'OFI-PAP-A4',
      name: 'Resma Papel Bond A4 75g (500 hojas)',
      category: 'INSUMOS_OFICINA',
      warehouseName: 'Bodega Central Baeza',
      unit: 'Resma',
      currentStock: 85,
      minStock: 25,
      unitCost: 4.35,
      locationBin: 'OFI-B2',
    },
    {
      sku: 'EPP-BOT-PUN',
      name: 'Botas de Caucho Punta de Acero (Cuadrillas)',
      category: 'EPP',
      warehouseName: 'Bodega Central Baeza',
      unit: 'Par',
      currentStock: 18,
      minStock: 10,
      unitCost: 24.0,
      locationBin: 'EPP-C1',
    },
    {
      sku: 'EPP-CHA-REF',
      name: 'Chaleco Reflectivo Institucional GAD Quijos',
      category: 'EPP',
      warehouseName: 'Bodega Central Baeza',
      unit: 'Unidad',
      currentStock: 32,
      minStock: 15,
      unitCost: 11.5,
      locationBin: 'EPP-C3',
    },
    {
      sku: 'HER-MOT-STI',
      name: 'Motosierra Stihl MS 382 (Mantenimiento Vial)',
      category: 'HERRAMIENTAS',
      warehouseName: 'Bodega Talleres Borja',
      unit: 'Unidad',
      currentStock: 4,
      minStock: 2,
      unitCost: 680.0,
      locationBin: 'HER-D1',
    },
    {
      sku: 'OBR-CEM-50K',
      name: 'Cemento Portland Tipo GU (Saco 50 kg)',
      category: 'MATERIAL_OBRA',
      warehouseName: 'Bodega Talleres Borja',
      unit: 'Saco',
      currentStock: 120,
      minStock: 40,
      unitCost: 8.6,
      locationBin: 'PAT-01',
    },
    {
      sku: 'AGU-PVC-110',
      name: 'Tubería PVC Presión 110mm x 6m (USAPA)',
      category: 'AGUA_SANEAMIENTO',
      warehouseName: 'Bodega USAPA Baeza',
      unit: 'Tubo 6m',
      currentStock: 28,
      minStock: 15,
      unitCost: 34.5,
      locationBin: 'USAPA-02',
    },
  ];

  for (const item of items) {
    await prisma.inventoryItem.upsert({
      where: { tenantId_sku: { tenantId: quijos.id, sku: item.sku } },
      update: {
        name: item.name,
        category: item.category,
        warehouseName: item.warehouseName,
        unit: item.unit,
        minStock: item.minStock,
        unitCost: item.unitCost,
        locationBin: item.locationBin,
      },
      create: {
        tenantId: quijos.id,
        ...item,
      },
    });
  }
  console.log(`✔ ${items.length} ítems de Bodega Multi-Almacén configurados.`);

  // 2. Flota Vehicular y Maquinaria Pesada del GAD Quijos
  const fleet: Array<{
    code: string;
    plate: string;
    name: string;
    brand: string;
    model: string;
    year: number;
    type: FleetType;
    status: FleetStatus;
    fuelType: FuelType;
    meterUnit: string;
    currentMeter: number;
    nextServiceMeter: number;
    expectedEfficiency: number;
    assignedDriver: string;
    directionCode: string;
  }> = [
    {
      code: 'MAQ-001',
      plate: 'GMA-0101',
      name: 'Retroexcavadora Caterpillar 416F2',
      brand: 'Caterpillar',
      model: '416F2',
      year: 2021,
      type: 'RETROEXCAVADORA',
      status: 'OPERATIVO',
      fuelType: 'DIESEL',
      meterUnit: 'HORAS',
      currentMeter: 3420,
      nextServiceMeter: 3500,
      expectedEfficiency: 3.5,
      assignedDriver: 'Sr. Marco Chango',
      directionCode: 'OBRAS_PUBLICAS',
    },
    {
      code: 'MAQ-002',
      plate: 'GMA-0102',
      name: 'Motoniveladora John Deere 670G',
      brand: 'John Deere',
      model: '670G',
      year: 2020,
      type: 'MOTONIVELADORA',
      status: 'OPERATIVO',
      fuelType: 'DIESEL',
      meterUnit: 'HORAS',
      currentMeter: 4180,
      nextServiceMeter: 4250,
      expectedEfficiency: 4.8,
      assignedDriver: 'Sr. Ángel Tanguila',
      directionCode: 'OBRAS_PUBLICAS',
    },
    {
      code: 'VOL-001',
      plate: 'NMA-0215',
      name: 'Volqueta Hino GH 8m3 #1',
      brand: 'Hino',
      model: 'GH8J',
      year: 2022,
      type: 'VOLQUETA',
      status: 'OPERATIVO',
      fuelType: 'DIESEL',
      meterUnit: 'KM',
      currentMeter: 78450,
      nextServiceMeter: 80000,
      expectedEfficiency: 14.0,
      assignedDriver: 'Sr. José Luis Shiguango',
      directionCode: 'OBRAS_PUBLICAS',
    },
    {
      code: 'REC-001',
      plate: 'NMA-0304',
      name: 'Camión Recolector de Desechos Isuzu FVR',
      brand: 'Isuzu',
      model: 'FVR 18T',
      year: 2023,
      type: 'RECOLECTOR_BASURA',
      status: 'OPERATIVO',
      fuelType: 'DIESEL',
      meterUnit: 'KM',
      currentMeter: 52300,
      nextServiceMeter: 55000,
      expectedEfficiency: 11.5,
      assignedDriver: 'Sr. Edison Grefa',
      directionCode: 'GESTION_AMBIENTAL',
    },
    {
      code: 'VEH-001',
      plate: 'NMA-0411',
      name: 'Camioneta Doble Cabina 4x4 USAPA',
      brand: 'Toyota',
      model: 'Hilux 4x4',
      year: 2023,
      type: 'VEHICULO_LIVIANO',
      status: 'OPERATIVO',
      fuelType: 'DIESEL',
      meterUnit: 'KM',
      currentMeter: 41200,
      nextServiceMeter: 45000,
      expectedEfficiency: 36.0,
      assignedDriver: 'Cuadrilla USAPA',
      directionCode: 'USAPA',
    },
  ];

  const vehicleMap = new Map<string, string>();
  for (const v of fleet) {
    const saved = await prisma.fleetVehicle.upsert({
      where: { tenantId_code: { tenantId: quijos.id, code: v.code } },
      update: {
        name: v.name,
        status: v.status,
        currentMeter: v.currentMeter,
        nextServiceMeter: v.nextServiceMeter,
        assignedDriver: v.assignedDriver,
        directionId: dirByCode.get(v.directionCode) ?? null,
      },
      create: {
        tenantId: quijos.id,
        code: v.code,
        plate: v.plate,
        name: v.name,
        brand: v.brand,
        model: v.model,
        year: v.year,
        type: v.type,
        status: v.status,
        fuelType: v.fuelType,
        meterUnit: v.meterUnit,
        currentMeter: v.currentMeter,
        nextServiceMeter: v.nextServiceMeter,
        expectedEfficiency: v.expectedEfficiency,
        assignedDriver: v.assignedDriver,
        directionId: dirByCode.get(v.directionCode) ?? null,
      },
    });
    vehicleMap.set(v.code, saved.id);
  }
  console.log(`✔ ${fleet.length} vehículos y maquinaria pesada configurados.`);

  // 3. Órdenes de Trabajo de muestra
  const otCount = await prisma.workOrder.count({ where: { tenantId: quijos.id } });
  if (otCount === 0) {
    const firstReport = await prisma.report.findFirst({ where: { tenantId: quijos.id } });

    const ot1 = await prisma.workOrder.create({
      data: {
        tenantId: quijos.id,
        orderCode: 'OT-QUI-2026-0001',
        title: 'Reparación de tubería matriz y reposición de calzada en Borja',
        description: 'Excavación, cambio de tramo PVC 110mm y reconformación vial.',
        parish: 'San Francisco de Borja',
        location: 'Barrio Central, calle principal',
        status: 'EN_EJECUCION',
        priority: 'HIGH',
        reportId: firstReport?.id ?? null,
        directionId: dirByCode.get('USAPA') ?? null,
        supervisorId: adminUser?.id ?? null,
        crewName: 'Cuadrilla USAPA #1 + Retroexcavadora',
        scheduledDate: new Date(),
        estimatedCost: 480.0,
        actualCost: 138.0,
      },
    });

    await prisma.workOrder.create({
      data: {
        tenantId: quijos.id,
        orderCode: 'OT-QUI-2026-0002',
        title: 'Lastrado y cuneteo de vía rural sector Cosanga Bajo',
        description: 'Intervención con motoniveladora y volqueta en 1.8 km de camino vecinal.',
        parish: 'Cosanga',
        location: 'Vía a fincas ganaderas Cosanga Bajo',
        status: 'PENDIENTE',
        priority: 'MEDIUM',
        directionId: dirByCode.get('OBRAS_PUBLICAS') ?? null,
        supervisorId: adminUser?.id ?? null,
        crewName: 'Frente Vial Obras Públicas',
        scheduledDate: new Date(Date.now() + 2 * 86400000),
        estimatedCost: 920.0,
        actualCost: 0,
      },
    });

    // Despacho de combustible inicial de ejemplo
    const maq1Id = vehicleMap.get('MAQ-001');
    if (maq1Id) {
      await prisma.fuelDispatch.create({
        data: {
          tenantId: quijos.id,
          voucherCode: 'CMB-QUI-2026-0001',
          vehicleId: maq1Id,
          workOrderId: ot1.id,
          fuelType: 'DIESEL',
          gallons: 22.0,
          unitPrice: 1.8,
          totalCost: 39.6,
          meterReading: 3420,
          previousMeter: 3413,
          calculatedEfficiency: 3.14,
          isAnomaly: false,
          driverName: 'Sr. Marco Chango',
          authorizedById: adminUser?.id ?? null,
        },
      });
    }
    console.log('✔ 2 Órdenes de Trabajo y 1 despacho de combustible de muestra creados.');
  }

  console.log('--- Seed Fase 2 G-ERP finalizado con éxito ---');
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
