# Fase 4 — Integración Ciudadana Total, Satisfacción 1–5 y Rendición de Cuentas CPCCS/COOTAD

**Versión Final:** `v2.0.0-gad-enterprise` (Release Oficial)  
**Respaldo Anterior:** `v1.0.0-campana` (conservado intacto y activable mediante `campaignMode = true`).

---

## 1. Cierre de Experiencia Ciudadana y Transparencia
1. **Portal Ciudadano Unificado (`/[slug]`):**
   - Acceso directo destacado al portal de **Pagos en Línea** (`/[slug]/pagos`) cuando `tenant.enablePayments = true`.
   - Pestaña **Tickets y Trámites** equipada con `TicketTracker` (reportes territoriales `QUI-...`) y `ProcedureTrackerCard` (trámites de Ventanilla Única `TRM-...`).
2. **Trazabilidad Pública + Encuesta de Satisfacción (`/report/[id]`):**
   - Despliega la **Dirección Departamental responsable**, funcionario asignado y la bitácora pública de derivaciones (`ReportRoutingLog` con `isPublic = true`).
   - Al resolverse el caso (`RESOLVED`), habilita la **Encuesta de Satisfacción Ciudadana (1–5 estrellas + comentario)** vía `submitCitizenRatingAction`, alimentando automáticamente los indicadores del **Dashboard de Eficiencia Institucional**.
3. **Informe Oficial de Rendición de Cuentas (CPCCS / COOTAD Art. 266):**
   - Endpoint `GET /api/reports/export/rendicion-cuentas-pdf` (jsPDF + autotable) con consolidado de:
     - Atención Ciudadana (G-CRM) y Ventanilla de Trámites.
     - Desempeño y cumplimiento SLA por Dirección Departamental.
     - Órdenes de Trabajo (OT), inversión real, flota/maquinaria y consumo de combustibles.
     - Recaudación y comprobantes electrónicos de Tesorería Digital.
   - Accesible con 1 clic desde `/admin/eficiencia` y auditado en `/storage/logs/`.

---

## 2. Mapa Completo de la Plataforma v2.0 Enterprise (GAD Quijos)
- **Portal Ciudadano:** `/quijos`, `/quijos/pagos`, `/report/[id]`, `/verificar/[codigo]`
- **Gestión Institucional (Fase 1):** `/admin`, `/admin/direcciones`, `/admin/tramites`, `/admin/eficiencia`, `/admin/despacho-tv`
- **G-ERP Operativo (Fase 2):** `/admin/ordenes-trabajo`, `/admin/bodega`, `/admin/flota`
- **Tesorería Digital (Fase 3):** `/admin/tesoreria`
- **Suite Campaña (v1.0 conservada):** `/admin/war-room`, `/admin/control-electoral`, `/admin/calculadora-victoria`, `/admin/agenda-territorial`, `/admin/padron-electoral`, `/admin/qr-codes`
- **Superadministrador SaaS:** `/superadmin`, `/superadmin/tenants`, `/superadmin/users`, `/superadmin/logs`
