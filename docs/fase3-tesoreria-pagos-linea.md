# Fase 3 — Tesorería Digital, Pagos en Línea en Tiempo Real y Verificación QR

**Versión:** `v2.0.0-gad-enterprise` (Fase 3 Completada)  
**Bandera Modular:** `tenant.enablePayments = true`  
**Base de Datos:** MySQL / MariaDB mediante Prisma ORM.

---

## 1. Rubros Tributarios Soportados (GAD Municipal de Quijos)
- `PREDIAL_URBANO` y `PREDIAL_RURAL` (Impuesto Predial).
- `AGUA_USAPA` y `RECONEXION_AGUA` (Planillas y reconexiones de la Unidad de Agua Potable USAPA).
- `TASA_BASURA` (Recolección de desechos sólidos).
- `RTV_MATRICULACION` (Centro de Revisión Técnica Vehicular Borja y rodaje municipal).
- `PATENTE_MUNICIPAL` (Patentes comerciales y turísticas).
- `CERTIFICADO_NO_ADEUDAR`, `MULTA_MUNICIPAL` y `TRAMITE_ADMINISTRATIVO`.

## 2. Rutas y Endpoints de Fase 3
| Ruta | Propósito | Archivo Principal |
| :--- | :--- | :--- |
| `/[slug]/pagos` | Portal público ciudadano de consulta (Cédula, RUC, Placa RTV, Clave Catastral, Cuenta USAPA) y pago en línea | `src/components/portal/OnlinePaymentsPortal.tsx` |
| `/verificar/[codigo]` | Verificación pública anti-falsificación de comprobantes y certificados mediante código QR | `src/app/verificar/[codigo]/page.tsx` |
| `/admin/tesoreria` | Panel administrativo de Tesorería: emisión de títulos, cobro en ventanilla, recaudación en tiempo real | `src/components/admin/treasury/TreasuryManager.tsx` |
| `GET /api/payments/receipt-pdf/[code]` | Generación instantánea de Comprobante Electrónico PDF con código QR incrustado | `src/app/api/payments/receipt-pdf/[code]/route.ts` |
| `GET /api/reports/export/tesoreria-excel` | Cierre de caja y recaudación oficial en Excel `.xlsx` (ExcelJS) | `src/app/api/reports/export/tesoreria-excel/route.ts` |

## 3. Pasarela de Pagos Ecuador
El motor soporta **Tarjeta de Débito/Crédito**, **PayPhone Ecuador**, **Botón Bancario (BanEcuador/Pichincha/Pacífico)**, **Transferencia** y **Ventanilla de Caja**, registrando cada transacción en `PaymentTransaction` con código único `REC-QUI-2026-XXXX`, código QR `VER-QUI-XXXXXXXX` y auditoría en `/storage/logs/`.
