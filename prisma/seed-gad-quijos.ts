import 'dotenv/config';
import { prisma } from '../src/lib/db/prisma';
import bcrypt from 'bcryptjs';
import { Department, ProcedureStatus, Role, Urgency } from '@prisma/client';

const QUIJOS_DIRECTIONS = [
  {
    code: 'OBRAS_PUBLICAS',
    name: 'Dirección de Obras Públicas e Infraestructura',
    shortName: 'Obras Públicas',
    description: 'Mantenimiento vial urbano, fiscalización, construcción de obras civiles y equipamiento público cantonal.',
    color: '#d97706',
    slaHours: 72,
  },
  {
    code: 'USAPA',
    name: 'USAPA — Unidad de Agua Potable y Alcantarillado',
    shortName: 'USAPA (Agua)',
    description: 'Prestación de servicios de agua potable, alcantarillado, fugas, acometidas, reconexiones y medidores.',
    color: '#0284c7',
    slaHours: 24,
  },
  {
    code: 'GESTION_AMBIENTAL',
    name: 'Dirección de Gestión Ambiental y Servicios Públicos',
    shortName: 'Ambiente y Aseo',
    description: 'Recolección de desechos sólidos, barrido, mantenimiento de parques, camal y control ambiental.',
    color: '#059669',
    slaHours: 48,
  },
  {
    code: 'PLANIFICACION',
    name: 'Dirección de Planificación y Ordenamiento Territorial',
    shortName: 'Planificación',
    description: 'Uso y ocupación del suelo, catastros urbano y rural, permisos de construcción, línea de fábrica y PDOT.',
    color: '#7c3aed',
    slaHours: 96,
  },
  {
    code: 'FINANCIERA',
    name: 'Dirección Financiera — Rentas y Tesorería',
    shortName: 'Financiera / Rentas',
    description: 'Recaudación de impuesto predial, patentes municipales, títulos de crédito y certificados de no adeudar.',
    color: '#0f766e',
    slaHours: 48,
  },
  {
    code: 'RTV_TRANSITO',
    name: 'Centro de Revisión Técnica Vehicular (RTV Borja) y Tránsito',
    shortName: 'RTV / Tránsito',
    description: 'Revisión técnica vehicular en parroquia Borja, matriculación, rodaje municipal, turnos y seguridad vial.',
    color: '#2563eb',
    slaHours: 24,
  },
  {
    code: 'DESARROLLO_SOCIAL',
    name: 'Dirección de Desarrollo Social, Productivo y Turismo',
    shortName: 'Desarrollo y Turismo',
    description: 'Atención a grupos prioritarios, fomento agropecuario, emprendimiento y promoción turística Ruta del Agua.',
    color: '#db2777',
    slaHours: 72,
  },
  {
    code: 'SECRETARIA_COMISARIA',
    name: 'Secretaría General y Comisaría Municipal',
    shortName: 'Secretaría / Comisaría',
    description: 'Atención ciudadana, control de ordenanzas municipales, certificaciones y archivo general.',
    color: '#475569',
    slaHours: 48,
  },
];

const QUIJOS_PROCEDURES_CATALOG = [
  {
    code: 'NO_ADEUDAR',
    name: 'Certificado de No Adeudar al GAD Municipal',
    description: 'Documento oficial que certifica que el contribuyente no mantiene obligaciones vencidas con el GAD de Quijos.',
    directionCode: 'FINANCIERA',
    requirements: ['Cédula de ciudadanía o RUC vigente', 'Estar al día en impuesto predial, agua y patentes'],
    feeAmount: 3.0,
    estimatedDays: 1,
  },
  {
    code: 'USAPA_ACOMETIDA',
    name: 'Instalación de Nueva Acometida de Agua Potable / Alcantarillado',
    description: 'Solicitud ante USAPA para inspección técnica e instalación de nueva conexión domiciliaria o comercial.',
    directionCode: 'USAPA',
    requirements: ['Copia de cédula y papeleta de votación', 'Certificado de No Adeudar al GAD', 'Certificado de gravámenes o escritura', 'Croquis de ubicación del predio'],
    feeAmount: 45.0,
    estimatedDays: 5,
  },
  {
    code: 'USAPA_RECONEXION',
    name: 'Reconexión del Servicio de Agua Potable (USAPA)',
    description: 'Rehabilitación del servicio de agua potable tras regularización o pago de planillas pendientes.',
    directionCode: 'USAPA',
    requirements: ['Comprobante de pago de planillas vencidas', 'Número de cuenta o medidor USAPA'],
    feeAmount: 10.0,
    estimatedDays: 1,
  },
  {
    code: 'RTV_TURNO',
    name: 'Agendamiento y Revisión Técnica Vehicular (Centro RTV Borja)',
    description: 'Reserva de turno y validación previa para Revisión Técnica Vehicular y matriculación en el Centro RTV Borja.',
    directionCode: 'RTV_TRANSITO',
    requirements: ['Matrícula original o denuncia', 'Pago de matrícula SRI y multas ANT en cero', 'Pago de tasa de rodaje municipal y RTV'],
    feeAmount: 27.0,
    estimatedDays: 1,
  },
  {
    code: 'PERMISO_CONSTRUCCION',
    name: 'Permiso Municipal de Construcción / Ampliación',
    description: 'Aprobación de planos arquitectónicos y estructurales para construcción urbana o rural en el cantón Quijos.',
    directionCode: 'PLANIFICACION',
    requirements: ['Escritura registrada', 'Certificado de línea de fábrica y uso de suelo', 'Planos firmados por profesional habilitado', 'Certificado de No Adeudar'],
    feeAmount: 35.0,
    estimatedDays: 8,
  },
  {
    code: 'USO_SUELO',
    name: 'Certificado de Uso de Suelo y Línea de Fábrica',
    description: 'Informe técnico de zonificación, retiros y compatibilidad de actividad económica o constructiva según PDOT.',
    directionCode: 'PLANIFICACION',
    requirements: ['Clave catastral del predio', 'Copia de cédula del propietario', 'Pago de tasa administrativa'],
    feeAmount: 12.0,
    estimatedDays: 3,
  },
  {
    code: 'PATENTE_MUNICIPAL',
    name: 'Inscripción o Renovación de Patente Municipal',
    description: 'Registro anual obligatorio para actividades comerciales, industriales, turísticas o profesionales en Quijos.',
    directionCode: 'FINANCIERA',
    requirements: ['RUC actualizado del SRI', 'Certificado de Uso de Suelo', 'Permiso del Cuerpo de Bomberos', 'Declaración de patrimonio / 1.5 por mil'],
    feeAmount: 15.0,
    estimatedDays: 2,
  },
  {
    code: 'PERMISO_VIA_PUBLICA',
    name: 'Autorización de Uso de Espacio Público / Evento Comunitario',
    description: 'Permiso municipal para ferias, eventos culturales, deportivos o uso temporal de la vía pública.',
    directionCode: 'SECRETARIA_COMISARIA',
    requirements: ['Solicitud detallando fecha, lugar y aforo', 'Plan de contingencia básico', 'Copia de cédula del responsable'],
    feeAmount: 5.0,
    estimatedDays: 3,
  },
];

function mapLegacyDepartmentToDirectionCode(dept: Department): string {
  switch (dept) {
    case 'OBRAS_PUBLICAS':
      return 'OBRAS_PUBLICAS';
    case 'AGUA_SANEAMIENTO':
      return 'USAPA';
    case 'SERVICIOS_PUBLICOS':
      return 'GESTION_AMBIENTAL';
    case 'SEGURIDAD_CIUDADANA':
      return 'SECRETARIA_COMISARIA';
    case 'PLANIFICACION_AMBIENTE':
      return 'PLANIFICACION';
    default:
      return 'SECRETARIA_COMISARIA';
  }
}

async function main() {
  console.log('--- Iniciando Seed Institucional v2.0 GAD Municipal de Quijos ---');

  const quijos = await prisma.tenant.findUnique({ where: { slug: 'quijos' } });
  if (!quijos) {
    throw new Error('No se encontró el tenant "quijos". Ejecute primero prisma/seed.ts');
  }

  // Activar módulos institucionales Fase 1 y desactivar modo campaña por defecto para la nueva gestión GAD
  await prisma.tenant.update({
    where: { id: quijos.id },
    data: {
      campaignMode: false,
      enableDirections: true,
      enableProcedures: true,
      enableTvWall: true,
      candidateName: 'Brandon Aliaga',
    },
  });

  // 1. Upsert de las 8 Direcciones Oficiales del GAD Quijos
  const directionMap = new Map<string, { id: string; slaHours: number }>();

  for (const dir of QUIJOS_DIRECTIONS) {
    const saved = await prisma.municipalDirection.upsert({
      where: { tenantId_code: { tenantId: quijos.id, code: dir.code } },
      update: {
        name: dir.name,
        shortName: dir.shortName,
        description: dir.description,
        color: dir.color,
        slaHours: dir.slaHours,
        isActive: true,
      },
      create: {
        tenantId: quijos.id,
        ...dir,
        isActive: true,
      },
    });
    directionMap.set(dir.code, { id: saved.id, slaHours: saved.slaHours });
  }
  console.log(`✔ ${directionMap.size} Direcciones del GAD Municipal de Quijos configuradas.`);

  // 2. Upsert de Usuarios Institucionales de Muestra (Alcalde + Directores + Ventanilla)
  const defaultPass = await bcrypt.hash('GadQuijos2026*', 12);

  const institutionalUsers: Array<{
    email: string;
    name: string;
    jobTitle: string;
    role: Role;
    directionCode?: string;
    isDirector?: boolean;
  }> = [
    {
      email: 'alcaldia@quijos.gob.ec',
      name: 'Brandon Aliaga',
      jobTitle: 'Alcalde del Cantón Quijos',
      role: 'ALCALDE',
    },
    {
      email: 'obras.publicas@quijos.gob.ec',
      name: 'Ing. Carlos Tipán',
      jobTitle: 'Director de Obras Públicas',
      role: 'DIRECTOR_AREA',
      directionCode: 'OBRAS_PUBLICAS',
      isDirector: true,
    },
    {
      email: 'usapa@quijos.gob.ec',
      name: 'Ing. Patricia Morales',
      jobTitle: 'Jefa de USAPA (Agua Potable)',
      role: 'DIRECTOR_AREA',
      directionCode: 'USAPA',
      isDirector: true,
    },
    {
      email: 'financiero@quijos.gob.ec',
      name: 'Econ. Roberto Paredes',
      jobTitle: 'Director Financiero',
      role: 'DIRECTOR_AREA',
      directionCode: 'FINANCIERA',
      isDirector: true,
    },
    {
      email: 'rtv.borja@quijos.gob.ec',
      name: 'Tlgo. Diego Simbaña',
      jobTitle: 'Jefe del Centro RTV Borja',
      role: 'DIRECTOR_AREA',
      directionCode: 'RTV_TRANSITO',
      isDirector: true,
    },
    {
      email: 'ventanilla@quijos.gob.ec',
      name: 'Lcda. Gabriela Cevallos',
      jobTitle: 'Responsable de Ventanilla Única',
      role: 'VENTANILLA',
      directionCode: 'SECRETARIA_COMISARIA',
    },
  ];

  const userByEmail = new Map<string, string>();
  for (const u of institutionalUsers) {
    const dirId = u.directionCode ? directionMap.get(u.directionCode)?.id ?? null : null;
    const savedUser = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        jobTitle: u.jobTitle,
        role: u.role,
        tenantId: quijos.id,
        directionId: dirId,
        isActive: true,
      },
      create: {
        email: u.email,
        password: defaultPass,
        name: u.name,
        jobTitle: u.jobTitle,
        role: u.role,
        tenantId: quijos.id,
        directionId: dirId,
        isActive: true,
      },
    });
    userByEmail.set(u.email, savedUser.id);

    if (u.isDirector && dirId) {
      await prisma.municipalDirection.update({
        where: { id: dirId },
        data: { directorId: savedUser.id },
      });
    }
  }
  console.log(`✔ ${institutionalUsers.length} funcionarios institucionales configurados.`);

  // 3. Upsert del Catálogo Oficial de Trámites Municipales
  const catalogMap = new Map<string, string>();
  for (const item of QUIJOS_PROCEDURES_CATALOG) {
    const dirId = directionMap.get(item.directionCode)?.id ?? null;
    const saved = await prisma.municipalProcedureCatalog.upsert({
      where: { tenantId_code: { tenantId: quijos.id, code: item.code } },
      update: {
        name: item.name,
        description: item.description,
        directionId: dirId,
        requirements: item.requirements,
        feeAmount: item.feeAmount,
        estimatedDays: item.estimatedDays,
        isOnlineAvailable: true,
        isActive: true,
      },
      create: {
        tenantId: quijos.id,
        code: item.code,
        name: item.name,
        description: item.description,
        directionId: dirId,
        requirements: item.requirements,
        feeAmount: item.feeAmount,
        estimatedDays: item.estimatedDays,
        isOnlineAvailable: true,
        isActive: true,
      },
    });
    catalogMap.set(item.code, saved.id);
  }
  console.log(`✔ ${catalogMap.size} trámites oficiales del GAD Quijos cargados en catálogo.`);

  // 4. Vincular reportes existentes de Quijos sin directionId a su Dirección correspondiente + calcular SLA
  const unroutedReports = await prisma.report.findMany({
    where: { tenantId: quijos.id, directionId: null },
    select: { id: true, department: true, createdAt: true, status: true },
  });

  for (const rep of unroutedReports) {
    const dirCode = mapLegacyDepartmentToDirectionCode(rep.department);
    const dirInfo = directionMap.get(dirCode);
    if (!dirInfo) continue;

    const slaDueAt = new Date(rep.createdAt.getTime() + dirInfo.slaHours * 60 * 60 * 1000);
    let assignedToId: string | null = null;
    if (dirCode === 'OBRAS_PUBLICAS') assignedToId = userByEmail.get('obras.publicas@quijos.gob.ec') ?? null;
    if (dirCode === 'USAPA') assignedToId = userByEmail.get('usapa@quijos.gob.ec') ?? null;

    await prisma.report.update({
      where: { id: rep.id },
      data: {
        directionId: dirInfo.id,
        slaDueAt,
        assignedToId,
      },
    });
  }
  console.log(`✔ ${unroutedReports.length} reportes históricos vinculados a sus Direcciones del GAD.`);

  // 5. Trámites de muestra si la tabla está vacía
  const existingProcedures = await prisma.citizenProcedure.count({ where: { tenantId: quijos.id } });
  if (existingProcedures === 0) {
    const now = new Date();
    const samples: Array<{
      procedureCode: string;
      catalogCode: string;
      directionCode: string;
      assigneeEmail: string;
      title: string;
      description: string;
      citizenName: string;
      citizenCedula: string;
      citizenPhone: string;
      parish: string;
      status: ProcedureStatus;
      priority: Urgency;
      slaDays: number;
      completed?: boolean;
      rating?: number;
    }> = [
      {
        procedureCode: 'TRM-QUI-2026-0001',
        catalogCode: 'NO_ADEUDAR',
        directionCode: 'FINANCIERA',
        assigneeEmail: 'financiero@quijos.gob.ec',
        title: 'Certificado de No Adeudar — Trámite Bancario',
        description: 'Solicito certificado de no adeudar para crédito productivo agropecuario.',
        citizenName: 'Luis Fernando Caiza',
        citizenCedula: '1500452319',
        citizenPhone: '0994512301',
        parish: 'Baeza',
        status: 'FINALIZADO',
        priority: 'MEDIUM',
        slaDays: 1,
        completed: true,
        rating: 5,
      },
      {
        procedureCode: 'TRM-QUI-2026-0002',
        catalogCode: 'USAPA_ACOMETIDA',
        directionCode: 'USAPA',
        assigneeEmail: 'usapa@quijos.gob.ec',
        title: 'Nueva Acometida de Agua Potable — Barrio Central',
        description: 'Inspección técnica para instalación de medidor domiciliario en vivienda nueva.',
        citizenName: 'María Elena Licuy',
        citizenCedula: '1500678124',
        citizenPhone: '0987654321',
        parish: 'San Francisco de Borja',
        status: 'EN_PROCESO',
        priority: 'HIGH',
        slaDays: 5,
      },
      {
        procedureCode: 'TRM-QUI-2026-0003',
        catalogCode: 'RTV_TURNO',
        directionCode: 'RTV_TRANSITO',
        assigneeEmail: 'rtv.borja@quijos.gob.ec',
        title: 'Revisión Técnica Vehicular — Camioneta Placa NAA-1245',
        description: 'Agendamiento de turno matutino en Centro RTV Borja para renovación anual.',
        citizenName: 'Segundo Bolívar Andy',
        citizenCedula: '1500391028',
        citizenPhone: '0991122334',
        parish: 'Cosanga',
        status: 'EN_REVISION',
        priority: 'MEDIUM',
        slaDays: 1,
      },
      {
        procedureCode: 'TRM-QUI-2026-0004',
        catalogCode: 'PATENTE_MUNICIPAL',
        directionCode: 'FINANCIERA',
        assigneeEmail: 'financiero@quijos.gob.ec',
        title: 'Renovación Patente Municipal — Hostal Termas Papallacta',
        description: 'Renovación anual de patente turística y declaración 1.5 por mil.',
        citizenName: 'Carmen Lucía Vinueza',
        citizenCedula: '1500823410',
        citizenPhone: '0983344556',
        parish: 'Papallacta',
        status: 'LISTO_ENTREGA',
        priority: 'LOW',
        slaDays: 2,
      },
    ];

    for (const s of samples) {
      const dirId = directionMap.get(s.directionCode)?.id ?? null;
      const catId = catalogMap.get(s.catalogCode) ?? null;
      const assignedToId = userByEmail.get(s.assigneeEmail) ?? null;
      const slaDueAt = new Date(now.getTime() + s.slaDays * 24 * 60 * 60 * 1000);

      await prisma.citizenProcedure.create({
        data: {
          tenantId: quijos.id,
          procedureCode: s.procedureCode,
          catalogId: catId,
          directionId: dirId,
          assignedToId,
          title: s.title,
          description: s.description,
          citizenName: s.citizenName,
          citizenCedula: s.citizenCedula,
          citizenPhone: s.citizenPhone,
          parish: s.parish,
          status: s.status,
          priority: s.priority,
          slaDueAt,
          completedAt: s.completed ? now : null,
          citizenRating: s.rating ?? null,
          history: {
            create: [
              {
                status: 'INGRESADO',
                note: 'Trámite ingresado en Ventanilla Única Municipal.',
                performedById: userByEmail.get('ventanilla@quijos.gob.ec') ?? null,
                isPublic: true,
              },
              ...(s.status !== 'INGRESADO'
                ? [
                    {
                      status: s.status,
                      note: s.completed
                        ? 'Trámite verificado y entregado al contribuyente.'
                        : 'Derivado y en gestión por la dirección competente.',
                      performedById: assignedToId,
                      isPublic: true,
                    },
                  ]
                : []),
            ],
          },
        },
      });
    }
    console.log(`✔ ${samples.length} trámites ciudadanos de muestra creados.`);
  }

  console.log('--- Seed Institucional v2.0 GAD Quijos finalizado con éxito ---');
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
