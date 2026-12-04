'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Package,
  Plus,
  ArrowLeft,
  ArrowDownUp,
  AlertTriangle,
  Search,
  X,
  Download,
  History,
  Boxes,
} from 'lucide-react';
import { InventoryCategory, InventoryMovementType } from '@prisma/client';
import {
  registerInventoryMovementAction,
  upsertInventoryItemAction,
} from '@/lib/actions/inventory';

interface InventoryRow {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  warehouseName: string;
  unit: string;
  currentStock: number;
  minStock: number;
  unitCost: number;
  locationBin: string | null;
}

interface MovementRow {
  id: string;
  type: InventoryMovementType;
  quantity: number;
  unitCost: number;
  totalCost: number;
  balanceAfter: number;
  recipientName: string | null;
  documentRef: string | null;
  note: string | null;
  createdAt: Date | string;
  item: { sku: string; name: string; unit: string; category: InventoryCategory };
  workOrder: { orderCode: string; title: string } | null;
  vehicle: { code: string; name: string } | null;
  performedBy: { name: string } | null;
}

const CATEGORY_LABELS: Record<InventoryCategory, string> = {
  REPUESTOS: 'Repuestos Maquinaria/Flota',
  INSUMOS_OFICINA: 'Insumos de Oficina',
  EPP: 'EPP y Seguridad Industrial',
  HERRAMIENTAS: 'Herramientas',
  MATERIAL_OBRA: 'Material de Obra Civil',
  AGUA_SANEAMIENTO: 'Agua y Saneamiento (USAPA)',
  OTRO: 'Otros Insumos',
};

export default function InventoryKardexManager({
  items,
  movements,
  workOrders,
  vehicles,
  summary,
}: {
  items: InventoryRow[];
  movements: MovementRow[];
  workOrders: Array<{ id: string; orderCode: string; title: string }>;
  vehicles: Array<{ id: string; code: string; name: string; plate: string | null }>;
  summary: {
    totalItems: number;
    lowStockCount: number;
    totalValuation: number;
    warehousesCount: number;
  };
}) {
  const [tab, setTab] = useState<'stock' | 'kardex'>('stock');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [movModalOpen, setMovModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [itemForm, setItemForm] = useState({
    sku: '',
    name: '',
    category: 'REPUESTOS' as InventoryCategory,
    warehouseName: 'Bodega Talleres Borja',
    unit: 'Unidad',
    currentStock: 0,
    minStock: 5,
    unitCost: 0,
    locationBin: '',
  });

  const [movForm, setMovForm] = useState({
    itemId: items[0]?.id || '',
    type: 'EGRESO_OT' as InventoryMovementType,
    quantity: 1,
    unitCost: '',
    workOrderId: '',
    vehicleId: '',
    recipientName: '',
    documentRef: '',
    note: '',
  });

  const filteredItems = items.filter((i) => {
    if (catFilter !== 'ALL' && i.category !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        i.sku.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.warehouseName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const res = await upsertInventoryItemAction(itemForm);
      if (!res.success) {
        setErrorMsg(res.error || 'Error al registrar ítem');
        return;
      }
      setItemModalOpen(false);
      window.location.reload();
    });
  };

  const handleMovement = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const res = await registerInventoryMovementAction({
        itemId: movForm.itemId,
        type: movForm.type,
        quantity: Number(movForm.quantity),
        unitCost: movForm.unitCost ? Number(movForm.unitCost) : undefined,
        workOrderId: movForm.workOrderId || null,
        vehicleId: movForm.vehicleId || null,
        recipientName: movForm.recipientName || null,
        documentRef: movForm.documentRef || null,
        note: movForm.note || null,
      });
      if (!res.success) {
        setErrorMsg(res.error || 'Error al registrar movimiento');
        return;
      }
      setMovModalOpen(false);
      window.location.reload();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-600 dark:text-slate-400 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al Panel Principal
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Package className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Bodegas Multi-Almacén y Kardex Institucional
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Control auditable de repuestos, insumos de oficina, EPP, herramientas y materiales de obra vinculados a OT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/reports/export/erp-excel"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Excel Kardex (.xlsx)
          </a>
          <button
            onClick={() => {
              setErrorMsg(null);
              setMovModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowDownUp className="w-4 h-4" />
            Registrar Ingreso / Egreso
          </button>
          <button
            onClick={() => {
              setErrorMsg(null);
              setItemModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nuevo Ítem
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">ÍTEMS EN CATÁLOGO</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.totalItems}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">{summary.warehousesCount} bodegas activas</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">VALORIZACIÓN TOTAL</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            ${summary.totalValuation.toLocaleString('es-EC', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Inventario valorizado USD</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> STOCK BAJO MÍNIMO
          </div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              summary.lowStockCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'
            }`}
          >
            {summary.lowStockCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Requieren reposición</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">MOVIMIENTOS KARDEX</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {movements.length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Trazabilidad CGE</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setTab('stock')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'stock'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Boxes className="w-4 h-4" /> Existencias por Bodega
        </button>
        <button
          onClick={() => setTab('kardex')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'kardex'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <History className="w-4 h-4" /> Kardex de Movimientos ({movements.length})
        </button>
      </div>

      {tab === 'stock' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por SKU, descripción o bodega..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
            >
              <option value="ALL">Todas las Categorías</option>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Ítem / Categoría</th>
                    <th className="px-4 py-3">Bodega / Ubicación</th>
                    <th className="px-4 py-3 text-right">Stock Actual</th>
                    <th className="px-4 py-3 text-right">Costo Unit.</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredItems.map((i) => {
                    const low = i.currentStock <= i.minStock;
                    return (
                      <tr key={i.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {i.sku}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900 dark:text-white">{i.name}</div>
                          <div className="text-xs text-slate-500">{CATEGORY_LABELS[i.category]}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                          {i.warehouseName}
                          {i.locationBin ? ` • ${i.locationBin}` : ''}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              low ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {i.currentStock} {i.unit}
                          </span>
                          {low && (
                            <div className="text-[10px] font-bold text-red-500">
                              Mín: {i.minStock}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 dark:text-slate-300">
                          ${i.unitCost.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 dark:text-white">
                          ${(i.currentStock * i.unitCost).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Ítem</th>
                  <th className="px-4 py-3">OT / Unidad</th>
                  <th className="px-4 py-3 text-right">Cantidad</th>
                  <th className="px-4 py-3 text-right">Saldo</th>
                  <th className="px-4 py-3 text-right">Total USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Aún no se registran movimientos en el Kardex.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString('es-EC')}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-full ${
                            m.type === 'INGRESO'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          }`}
                        >
                          {m.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {m.item.name}
                        </div>
                        <div className="text-slate-400 font-mono">{m.item.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {m.workOrder?.orderCode || m.vehicle?.code || m.recipientName || '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                        {m.quantity} {m.item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500">
                        {m.balanceAfter}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold text-slate-900 dark:text-white">
                        ${m.totalCost.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Ítem */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Nuevo Ítem de Bodega
              </h2>
              <button onClick={() => setItemModalOpen(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateItem} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{errorMsg}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Código SKU</label>
                  <input
                    required
                    value={itemForm.sku}
                    onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value.toUpperCase() })}
                    placeholder="Ej: REP-VOL-01"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Categoría</label>
                  <select
                    value={itemForm.category}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, category: e.target.value as InventoryCategory })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Descripción del Ítem</label>
                <input
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Bodega / Almacén</label>
                  <input
                    required
                    value={itemForm.warehouseName}
                    onChange={(e) => setItemForm({ ...itemForm, warehouseName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Unidad de Medida</label>
                  <input
                    required
                    value={itemForm.unit}
                    onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Inicial</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={itemForm.currentStock}
                    onChange={(e) => setItemForm({ ...itemForm, currentStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={itemForm.minStock}
                    onChange={(e) => setItemForm({ ...itemForm, minStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Costo Unit. USD</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={itemForm.unitCost}
                    onChange={(e) => setItemForm({ ...itemForm, unitCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Guardando...' : 'Guardar Ítem'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Movimiento Kardex */}
      {movModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Registrar Movimiento Kardex
              </h2>
              <button onClick={() => setMovModalOpen(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleMovement} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs">
                  {errorMsg}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">Ítem de Bodega</label>
                <select
                  required
                  value={movForm.itemId}
                  onChange={(e) => setMovForm({ ...movForm, itemId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.sku} — {i.name} (Disp: {i.currentStock} {i.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipo Movimiento</label>
                  <select
                    value={movForm.type}
                    onChange={(e) =>
                      setMovForm({ ...movForm, type: e.target.value as InventoryMovementType })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="EGRESO_OT">Egreso a Orden de Trabajo / Maquinaria</option>
                    <option value="EGRESO_INTERNO">Egreso Interno (Oficina / EPP)</option>
                    <option value="INGRESO">Ingreso por Compra / Reposición</option>
                    <option value="AJUSTE">Ajuste de Inventario Físico</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cantidad</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0.01}
                    required
                    value={movForm.quantity}
                    onChange={(e) => setMovForm({ ...movForm, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Orden de Trabajo (OT)</label>
                  <select
                    value={movForm.workOrderId}
                    onChange={(e) => setMovForm({ ...movForm, workOrderId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="">Ninguna</option>
                    {workOrders.map((ot) => (
                      <option key={ot.id} value={ot.id}>
                        {ot.orderCode} — {ot.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Vehículo / Maquinaria</label>
                  <select
                    value={movForm.vehicleId}
                    onChange={(e) => setMovForm({ ...movForm, vehicleId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="">Ninguno</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code} — {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Quién Recibe / Entrega</label>
                  <input
                    value={movForm.recipientName}
                    onChange={(e) => setMovForm({ ...movForm, recipientName: e.target.value })}
                    placeholder="Nombre del funcionario o mecánico"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Doc. Referencia (Acta/Fact.)</label>
                  <input
                    value={movForm.documentRef}
                    onChange={(e) => setMovForm({ ...movForm, documentRef: e.target.value })}
                    placeholder="Ej: ACTA-2026-045"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMovModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Registrando...' : 'Guardar en Kardex'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
