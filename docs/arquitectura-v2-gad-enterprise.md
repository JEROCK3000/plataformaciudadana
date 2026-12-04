# Arquitectura Maestra v2.0 Enterprise — Ecosistema GovTech GAD Municipal (Cantón Quijos)

**Documento:** STC-DOC-2026-010  
**Versión:** 2.0 Enterprise  
**Entidad Piloto:** GAD Municipal del Cantón Quijos (Alcaldía Brandon Aliaga)  
**Empresa:** SOLINTEEC — Soluciones Integrales de Tecnología  
**Stack:** Next.js App Router, React 19, TypeScript estricto, Tailwind CSS 4, Prisma ORM, MySQL/MariaDB (sin PostgreSQL), ExcelJS, jsPDF, Leaflet, Serwist PWA.

---

## 1. Estrategia de Versionamiento y Continuidad SaaS

1. **Respaldo Inmutable v1 (`v1.0.0-campana`):**
   - El hito de Campaña Electoral quedó congelado en el tag Git `v1.0.0-campana` y rama `release/v1-campana`.
2. **Arquitectura Modular por Tenant (Un solo SaaS, dos ediciones):**
   - **No se elimina ningún módulo de campaña.** Todo el código electoral (War Room, QR, Control Electoral Día D, Calculadora, Agenda, Padrón) permanece disponible para futuros clientes/candidatos cuando `tenant.campaignMode = true`.
   - Para gobiernos municipales en funciones (`tenant.campaignMode = false`), el Superadministrador o Administrador activa los módulos institucionales por tenant:
     - `enableDirections` — Direcciones Departamentales, enrutamiento y SLA.
     - `enableProcedures` — Ventanilla Única de Trámites Municipales.
     - `enableTvWall` — Sala de Situación / Pantalla en Vivo del Despacho del Alcalde.
     - `enableErp` — Órdenes de Trabajo, Bodegas/Kardex, Flota y Combustibles.
     - `enablePayments` — Tesorería Digital y Pagos en Línea en Tiempo Real.

---

## 2. Competencias Legales (COOTAD Art. 55) y Estructura del GAD Quijos

Direcciones departamentales oficiales del GAD Municipal del Cantón Quijos precargadas para el tenant `quijos`:

| Código | Dirección / Unidad | Competencia Principal | SLA Base |
| :--- | :--- | :--- | :---: |
| `OBRAS_PUBLICAS` | Dirección de Obras Públicas e Infraestructura | Vialidad urbana, obras civiles, mantenimiento vial y equipamiento | 72 h |
| `USAPA` | USAPA — Agua Potable y Alcantarillado | Fugas, nuevas acometidas, reconexiones, alcantarillado y medidores | 24 h |
| `GESTION_AMBIENTAL` | Dirección de Gestión Ambiental y Servicios Públicos | Recolección de desechos sólidos, aseo, parques y control ambiental | 48 h |
| `PLANIFICACION` | Dirección de Planificación y Ordenamiento Territorial | Catastros, uso de suelo, línea de fábrica, permisos de construcción, PDOT | 96 h |
| `FINANCIERA` | Dirección Financiera (Rentas y Tesorería) | Impuesto predial, patentes, certificados de no adeudar, recaudación | 48 h |
| `RTV_TRANSITO` | Centro de Revisión Técnica Vehicular (RTV Borja) y Tránsito | Revisión vehicular, matriculación, rodaje, turnos y señalética | 24 h |
| `DESARROLLO_SOCIAL` | Dirección de Desarrollo Social, Productivo y Turismo | Grupos prioritarios, fomento agropecuario, promoción turística (Ruta del Agua) | 72 h |
| `SECRETARIA_COMISARIA` | Secretaría General y Comisaría Municipal | Atención ciudadana, archivo, resoluciones, control de ordenanzas | 48 h |

---

## 3. Control de Acceso Basado en Roles (RBAC Municipal)

Evolución del enum `Role` en MySQL manteniendo retrocompatibilidad con `v1.0`:

| Rol | Alcance | Permisos Principales |
| :--- | :--- | :--- |
| `SUPERADMIN` | Global SaaS | Gestión de tenants, módulos activos, usuarios globales, logs y auditoría |
| `ALCALDE` | Ejecutivo Tenant | Vista completa del GAD, Dashboard de Eficiencia, Pantalla TV Despacho, reportes ejecutivos |
| `ADMIN` | Administrativo Tenant | Administración general del tenant, configuración, usuarios, direcciones y reportes |
| `DIRECTOR_AREA` | Dirección Departamental | Gestión de reportes/trámites/OT de su dirección, asignación a funcionarios, aprobación de cierres |
| `FUNCIONARIO` | Operativo Técnico | Atención y actualización de reportes/trámites/OT asignados |
| `VENTANILLA` | Atención Ciudadana | Recepción, registro, derivación y seguimiento en Ventanilla Única de Trámites |
| `TESORERO` | Financiero | Gestión de rubros, títulos de crédito, caja, recaudación y pagos en línea |
| `BODEGUERO` | Inventario / Kardex | Ingresos, egresos vinculados a OT, control de stock mínimo y actas de entrega |
| `JEFE_FLOTA` | Flota y Combustible | Maquinaria pesada, vehículos, mantenimientos, órdenes de movilización y vales de combustible |
| `AUDITOR` | Control Interno / CGE | Solo lectura integral de auditoría, logs, eficiencia y reportes de control |
| `MODERATOR` | Moderación (v1) | Moderación y deduplicación de reportes ciudadanos |

---

## 4. Hoja de Ruta Modular (4 Fases Enterprise)

### Fase 1 — G-CRM Institucional, Direcciones, Trámites, Eficiencia y TV del Alcalde *(En Ejecución)*
1. **Esquema MySQL/Prisma:** `MunicipalDirection`, `ReportRoutingLog`, `MunicipalProcedureCatalog`, `CitizenProcedure`, `ProcedureHistory`, ampliación de `Role`, `Tenant`, `User` y `Report`.
2. **Enrutamiento y SLA de Reportes:** Derivación a Dirección y Funcionario responsable con fecha límite automática (`slaDueAt`) y bitácora auditable visible para el ciudadano y administración.
3. **Gestión de Direcciones (`/admin/direcciones`):** CRUD completo (listado + modal crear/editar), asignación de director, SLA por defecto y métricas en vivo.
4. **Ventanilla Única de Trámites (`/admin/tramites`):** Catálogo de trámites municipales de Quijos (Certificado de No Adeudar, Acometida/Reconexión USAPA, Permiso de Construcción, Uso de Suelo, Patente Municipal, Turno RTV Borja, etc.), registro presencial o ciudadano, flujo de estados y trazabilidad por código (`TRM-QUI-2026-XXXX`).
5. **Dashboard de Eficiencia Institucional (`/admin/eficiencia`):** Ranking y semáforo por Dirección y por Funcionario (asignados, resueltos, cumplimiento SLA, tiempo promedio de cierre, satisfacción ciudadana) + exportación a Excel `.xlsx` y PDF.
6. **Pantalla en Vivo del Despacho del Alcalde (`/admin/despacho-tv`):** Modo Sala de Situación 4K optimizado para pantallas grandes (55"–75"): mapa en vivo de las 6 parroquias de Quijos con alertas, ticker de peticiones entrantes, estado de trámites, semáforo SLA de direcciones y auto-refresco automático.

### Fase 2 — G-ERP Operativo (Órdenes de Trabajo, Bodegas, Flota y Combustibles)
- `WorkOrder` (OT vinculada a `Report` y `MunicipalDirection`).
- `Warehouse`, `InventoryItem`, `InventoryMovement` (Kardex de repuestos, insumos de oficina, EPP, herramientas y materiales de obra con salidas atadas a OT).
- `FleetVehicle` (vehículos y maquinaria pesada), `FleetMaintenance`, `MobilizationOrder` (órdenes de movilización CGE) y `FuelDispatch` (control de diésel/gasolina con rendimiento `km/gal` o `gal/h` y alertas de anomalía).

### Fase 3 — Tesorería Digital y Pagos en Línea en Tiempo Real
- Catálogo tributario oficial Quijos (`TaxObligation`: Impuesto Predial Urbano/Rural, USAPA Agua/Alcantarillado, Recolección de Basura, RTV Borja / Rodaje, Patente Municipal, Certificados y Tasas).
- Portal de consulta ciudadana por Cédula/RUC, Clave Catastral, Cuenta USAPA o Placa.
- Adaptador de pasarela de pagos Ecuador (PayPhone / Datafast / Kushki / Botón Bancario + modo Sandbox operativo).
- Emisión automática de Comprobante de Pago y Certificado de No Adeudar en PDF con código QR verificable públicamente (`/verificar/[codigo]`).

### Fase 4 — Blindaje Enterprise, Notificaciones y Rendición de Cuentas CGE/CPCCS
- Tabla `AuditLog` inmutable en MySQL para toda operación crítica.
- Encuesta de satisfacción ciudadana al cierre de reportes/trámites + notificaciones automáticas (WhatsApp Business Cloud API / correo).
- Informe consolidado automático de Rendición de Cuentas (CPCCS / COOTAD Art. 266) y migraciones formales de Prisma.

---

## 5. Reglas de Seguridad, Auditoría y Cumplimiento
- Toda consulta filtra obligatoriamente por `tenantId`.
- Validación de sesión y rol en servidor en todos los Server Actions y Route Handlers.
- Registro obligatorio en `/storage/logs/mes-dia-año.log` sin exponer datos sensibles.
- Reportes únicamente en `.xlsx` (ExcelJS) y `.pdf` (jsPDF); nunca CSV como formato principal.
- Soporte estricto de modo claro, modo oscuro y diseño responsive en todas las pantallas.
