# Fase 1 — G-CRM Institucional, Direcciones GAD, Trámites, Eficiencia y Pantalla TV del Alcalde

**Versión:** `v2.0.0-gad-enterprise` (Fase 1 Completada)  
**Respaldo Anterior:** Tag Git `v1.0.0-campana` / Rama `release/v1-campana`  
**Base de Datos:** MySQL / MariaDB mediante Prisma ORM (cumplimiento estricto de `AGENTS.md`).

---

## 1. Resumen de lo Implementado en Fase 1

### A. Modelo de Datos y RBAC Municipal (`prisma/schema.prisma`)
- **Banderas Modulares por Tenant (`Tenant`):** `enableDirections`, `enableProcedures`, `enableTvWall`, `enableErp`, `enablePayments`. Permite que un mismo SaaS opere como *Edición Campaña* (`campaignMode: true`) o *Edición GAD Municipal Enterprise* (`campaignMode: false`) sin perder código ni historial.
- **Roles RBAC Granulares (`Role`):** `SUPERADMIN`, `ALCALDE`, `ADMIN`, `DIRECTOR_AREA`, `FUNCIONARIO`, `VENTANILLA`, `TESORERO`, `BODEGUERO`, `JEFE_FLOTA`, `AUDITOR`, `MODERATOR`.
- **Nuevas Entidades Relacionales:**
  - `MunicipalDirection`: Direcciones departamentales configurables por tenant, SLA base en horas, color identificador y director responsable.
  - `ReportRoutingLog`: Bitácora auditable de derivaciones, reasignaciones y cambios de estado con visibilidad configurable para el ciudadano (`isPublic`).
  - `MunicipalProcedureCatalog`: Catálogo oficial de trámites municipales (requisitos JSON, tasa referencial, días estimados, dirección competente).
  - `CitizenProcedure` + `ProcedureHistory`: Ventanilla Única de Trámites con código foliado (`TRM-QUI-2026-XXXX`), asignación, SLA e historial de trazabilidad.
- **Ampliación de `Report` y `User`:** Vinculación a `directionId`, `assignedToId`, `slaDueAt`, `firstResponseAt`, `citizenRating` y `jobTitle`.

### B. Seed Institucional Oficial GAD Quijos (`prisma/seed-gad-quijos.ts`)
- **8 Direcciones Oficiales:** Obras Públicas, USAPA (Agua y Alcantarillado), Gestión Ambiental y Servicios Públicos, Planificación y Ordenamiento Territorial, Financiera (Rentas y Tesorería), Centro RTV Borja y Tránsito, Desarrollo Social/Turismo y Secretaría General/Comisaría.
- **8 Trámites Oficiales en Catálogo:** Certificado de No Adeudar, Nueva Acometida USAPA, Reconexión de Agua USAPA, Turno RTV Borja, Permiso de Construcción, Certificado de Uso de Suelo, Patente Municipal y Uso de Espacio Público.
- **Funcionarios Institucionales Base:** Alcaldía (`alcaldia@quijos.gob.ec` — Brandon Aliaga), Directores de Área y Ventanilla Única.
- **Migración Automática de Reportes Históricos:** Todos los reportes previos del cantón Quijos quedaron enlazados a su Dirección correspondiente con cálculo inicial de SLA.

### C. Módulos Web y Endpoints Implementados
| Ruta | Propósito | Archivo Principal |
| :--- | :--- | :--- |
| `/admin/direcciones` | CRUD de Direcciones Departamentales y SLA | `src/components/admin/gad/DirectionsManager.tsx` |
| `/admin/tramites` | Ventanilla Única de Trámites Municipales con historial | `src/components/admin/gad/ProceduresManager.tsx` |
| `/admin/eficiencia` | Dashboard de Eficiencia por Dirección y Funcionario | `src/components/admin/gad/EfficiencyDashboard.tsx` |
| `/admin/despacho-tv` | Pantalla TV 4K en Vivo del Despacho del Alcalde | `src/components/admin/gad/MayorLiveWall.tsx` |
| `/admin/report/[id]` | Enrutamiento a Dirección + Funcionario + Bitácora SLA | `src/components/admin/gad/ReportRoutingCard.tsx` |
| `GET /api/despacho-tv` | Telemetría JSON en tiempo real para auto-refresco TV (20s) | `src/app/api/despacho-tv/route.ts` |
| `GET /api/reports/export/eficiencia-excel` | Exportación oficial `.xlsx` (ExcelJS) de eficiencia por Dirección y Funcionario | `src/app/api/reports/export/eficiencia-excel/route.ts` |

### D. Auditoría y Logs
Todas las operaciones críticas (creación/edición de direcciones, derivaciones de reportes, creación/actualización de trámites y exportación de informes de eficiencia) se registran en `/storage/logs/[mes-dia-año].log` con niveles `AUDIT` / `INFO`, sin exponer datos sensibles.

---

## 2. Próximo Paso: Fase 2 (G-ERP Operativo)
- Órdenes de Trabajo (`WorkOrder`) vinculadas a reportes ciudadanos.
- Bodegas Multi-Almacén y Kardex (repuestos, insumos de oficina, EPP, herramientas, materiales de obra) con egresos atados a OT.
- Flota Vehicular y Maquinaria Pesada (mantenimientos, horómetro/odómetro, órdenes de movilización CGE).
- Control de Combustibles con cálculo de rendimiento y alertas de anomalía.
