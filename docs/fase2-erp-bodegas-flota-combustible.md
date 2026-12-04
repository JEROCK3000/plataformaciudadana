# Fase 2 — G-ERP Operativo: Órdenes de Trabajo, Bodegas/Kardex, Flota y Combustibles

**Versión:** `v2.0.0-gad-enterprise` (Fase 2 Completada)  
**Bandera Modular:** `tenant.enableErp = true`  
**Base de Datos:** MySQL / MariaDB mediante Prisma ORM.

---

## 1. Modelos Relacionales Implementados (`prisma/schema.prisma`)
- **`WorkOrder`:** Órdenes de Trabajo (`OT-QUI-2026-XXXX`) vinculadas opcionalmente a un `Report` ciudadano y a una `MunicipalDirection`, con cálculo automático de `actualCost` al consumir materiales de bodega o vales de combustible.
- **`InventoryItem` & `InventoryMovement`:** Bodegas Multi-Almacén (Bodega Central Baeza, Bodega Talleres Borja, Bodega USAPA) con categorías `REPUESTOS`, `INSUMOS_OFICINA`, `EPP`, `HERRAMIENTAS`, `MATERIAL_OBRA`, `AGUA_SANEAMIENTO`. Regla de control CGE: todo `EGRESO_OT` exige vinculación a una Orden de Trabajo o a un Vehículo/Maquinaria, actualizando el Kardex y el stock en transacción atómica.
- **`FleetVehicle`, `FuelDispatch`, `FleetMaintenance` & `MobilizationOrder`:** Gestión integral de vehículos livianos y maquinaria pesada (retroexcavadora, motoniveladora, volquetas, recolector de basura), con lectura de `KM` o `HORAS`, alertas de mantenimiento preventivo, emisión de **Órdenes de Movilización CGE** (`MOV-QUI-2026-XXXX`) y **Vales de Combustible** (`CMB-QUI-2026-XXXX`) con detección automática de anomalías de rendimiento (`km/gal` o `gal/h`).

## 2. Rutas y Endpoints de Fase 2
| Ruta | Funcionalidad | Archivo Principal |
| :--- | :--- | :--- |
| `/admin/ordenes-trabajo` | Gestión de Órdenes de Trabajo vinculadas a reportes y cuadrillas | `src/components/admin/erp/WorkOrdersManager.tsx` |
| `/admin/bodega` | Existencias Multi-Almacén, alertas de stock mínimo y Kardex | `src/components/admin/erp/InventoryKardexManager.tsx` |
| `/admin/flota` | Flota, maquinaria pesada, vales de combustible y órdenes CGE | `src/components/admin/erp/FleetFuelManager.tsx` |
| `GET /api/reports/export/erp-excel` | Reporte oficial `.xlsx` de 3 hojas (Bodega, Flota, Combustibles) | `src/app/api/reports/export/erp-excel/route.ts` |

## 3. Seed Operativo GAD Quijos (`prisma/seed-erp-quijos.ts`)
Precarga 8 ítems de bodega en las 3 bodegas municipales, 5 unidades del parque automotor y maquinaria pesada (CAT 416F2, John Deere 670G, Hino GH, Isuzu FVR, Toyota Hilux USAPA), 2 Órdenes de Trabajo y 1 despacho inicial de combustible.
