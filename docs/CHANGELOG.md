# Changelog — Plataforma Ciudadana SaaS & G-ERP Municipal (SOLINTEEC)

Registro formal y cronológico de hitos, versiones y evolución arquitectónica del sistema.

---

## [v2.0.0-gad-enterprise] — Liberada (Diciembre 2026 • Tag Git `v2.0.0-gad-enterprise`)

Evolución hacia **Ecosistema GovTech Enterprise** para el **GAD Municipal del Cantón Quijos** (y escalable multitenant a cualquier GAD de Ecuador), conservando íntegros los módulos de campaña bajo banderas modulares por tenant.

### Fase 1: G-CRM Institucional, Direcciones GAD, Trámites, Eficiencia y Pantalla TV del Alcalde
- **Modelo de Datos (MySQL/MariaDB + Prisma):**
  - Banderas modulares por tenant (`enableDirections`, `enableProcedures`, `enableTvWall`, `enableErp`, `enablePayments`) que permiten activar/desactivar módulos por municipio o campaña.
  - Roles RBAC municipales granulares (`ALCALDE`, `DIRECTOR_AREA`, `FUNCIONARIO`, `VENTANILLA`, `TESORERO`, `BODEGUERO`, `JEFE_FLOTA`, `AUDITOR`) manteniendo compatibilidad total con `SUPERADMIN`, `ADMIN` y `MODERATOR`.
  - Entidades `MunicipalDirection` (Direcciones Departamentales configurables por tenant), `ReportRoutingLog` (bitácora auditable de derivaciones y SLA), `MunicipalProcedureCatalog` (catálogo oficial de trámites municipales) y `CitizenProcedure` + `ProcedureHistory` (Ventanilla Única de Trámites con trazabilidad pública por código).
  - Vinculación de `User` a `directionId` y de `Report` a `directionId`, `assignedToId`, `slaDueAt`, `citizenRating` y `citizenFeedback`.
- **Módulos Nuevos:**
  - `/admin/direcciones` — Gestión de Direcciones Departamentales del GAD Quijos (Obras Públicas, USAPA, Planificación, Financiera, Gestión Ambiental, RTV Borja, Desarrollo Social/Turismo, Secretaría General).
  - `/admin/tramites` — Ventanilla Única de Trámites Municipales con CRUD profesional, seguimiento de estados, derivación a dirección/funcionario y SLA.
  - `/admin/eficiencia` — Dashboard Ejecutivo de Eficiencia por Dirección y por Funcionario (tasa de resolución, cumplimiento SLA, tiempo promedio, satisfacción ciudadana y exportación `.xlsx`/PDF).
  - `/admin/despacho-tv` — Pantalla en Vivo 4K para el Despacho del Alcalde (Sala de Situación) con mapa interactivo de las 6 parroquias de Quijos, ticker en tiempo real, semáforo SLA y auto-refresco.
- **Documentación:**
  - Creación de [arquitectura-v2-gad-enterprise.md](./arquitectura-v2-gad-enterprise.md), [fase1-direcciones-tramites-eficiencia-tv.md](./fase1-direcciones-tramites-eficiencia-tv.md) y actualización de [database.md](./database.md).

### Fase 2: G-ERP Operativo (Órdenes de Trabajo, Bodegas/Kardex, Flota/Maquinaria y Combustibles)
- **Modelo de Datos (MySQL/MariaDB + Prisma):**
  - Entidades `WorkOrder`, `InventoryItem`, `InventoryMovement`, `FleetVehicle`, `FuelDispatch`, `FleetMaintenance`, `MobilizationOrder`.
- **Módulos Nuevos:**
  - `/admin/ordenes-trabajo` — Órdenes de Trabajo (OT) vinculadas a reportes ciudadanos y cuadrillas con acumulación de costo real.
  - `/admin/bodega` — Bodegas Multi-Almacén (repuestos, insumos de oficina, EPP, herramientas, material de obra, USAPA) con Kardex auditable y egresos atados a OT/vehículo.
  - `/admin/flota` — Parque automotor y maquinaria pesada, vales de combustible con detección automática de anomalías de rendimiento y Órdenes de Movilización CGE.
  - `GET /api/reports/export/erp-excel` — Exportación oficial `.xlsx` de 3 hojas (Bodega, Flota, Combustibles).
- **Documentación:**
  - Creación de [fase2-erp-bodegas-flota-combustible.md](./fase2-erp-bodegas-flota-combustible.md).

### Fase 3: Tesorería Digital, Pagos en Línea en Tiempo Real y Verificación QR
- **Modelo de Datos (MySQL/MariaDB + Prisma):**
  - Entidades `TaxObligation` y `PaymentTransaction` con enums `TaxCategory`, `ObligationStatus` y `PaymentMethod`.
- **Módulos Nuevos:**
  - `/[slug]/pagos` — Portal público de consulta (Cédula/RUC, Placa RTV, Clave Catastral, Cuenta USAPA) y pago en línea en tiempo real.
  - `/verificar/[codigo]` — Verificador público de autenticidad por código QR.
  - `/admin/tesoreria` — Panel administrativo de emisión de títulos, cobro en ventanilla y métricas de recaudación.
  - `GET /api/payments/receipt-pdf/[code]` — Comprobante PDF oficial con QR incrustado.
  - `GET /api/reports/export/tesoreria-excel` — Cierre de caja oficial en Excel `.xlsx`.
- **Documentación:**
  - Creación de [fase3-tesoreria-pagos-linea.md](./fase3-tesoreria-pagos-linea.md).

### Fase 4: Integración Ciudadana Total, Satisfacción 1–5 y Rendición de Cuentas CPCCS/COOTAD
- Acceso directo a **Pagos en Línea** y **Consulta de Trámites (`TRM-...`)** integrado en el Portal Ciudadano (`/[slug]`).
- Bitácora pública de Dirección GAD y **Encuesta de Satisfacción Ciudadana (1–5 estrellas)** en `/report/[id]` conectada al Dashboard de Eficiencia.
- **Informe Consolidado de Rendición de Cuentas (CPCCS / COOTAD Art. 266)** en PDF (`GET /api/reports/export/rendicion-cuentas-pdf`).
- Documentación final en [fase4-cierre-enterprise-cpccs.md](./fase4-cierre-enterprise-cpccs.md) y actualización de [reports.md](./reports.md).

---

## [v1.0.0-campana] — Congelada (Octubre 2026 • Tag Git `v1.0.0-campana` / Rama `release/v1-campana`)

Plataforma SaaS Multitenant de Escucha Territorial y Campaña Política (Cantón Quijos 2026).

### Módulos Consolidados en v1.0.0
- **Core SaaS Multitenant & Superadmin:** Aislamiento por `tenantId` en MySQL/MariaDB, `/superadmin` (tenants, usuarios, logs en `/storage/logs`).
- **Portal Ciudadano Rediseñado (`/[slug]`):** Hero dinámico, muro comunitario, reporte guiado, consulta de ticket, apoyo vecinal (`+1`), terminología ciudadana configurable, mapa parroquial Leaflet y switch dual Campaña vs. GAD.
- **Motor de Deduplicación y Moderación:** Estados `PENDING / APPROVED / MERGED / DISCARDED`, detección de similares y fusión reversible de reportes.
- **PWA Offline-First (Serwist):** Cola local y auto-sincronización para reportes ciudadanos y actas electorales Día D.
- **Suite Electoral Completa:** War Room y Ficha de Tarima PDF, Códigos QR parroquiales, Control Electoral Día D (6 recintos, 20 JRVs, 4 candidatos), Calculadora de Victoria, Agenda Territorial y Padrón Electoral.
- **IA & Reportes Oficiales:** Análisis predictivo IA general e individual, centro de descargas con 9 endpoints en `.xlsx` (ExcelJS) y PDF (jsPDF).
