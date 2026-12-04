'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Truck,
  Fuel,
  FileCheck2,
  Plus,
  ArrowLeft,
  AlertTriangle,
  Wrench,
  Download,
  X,
} from 'lucide-react';
import { FleetStatus, FleetType, FuelType } from '@prisma/client';
import {
  createMobilizationOrderAction,
  registerFuelDispatchAction,
  upsertVehicleAction,
} from '@/lib/actions/fleet';

interface VehicleRow {
  id: string;
  code: string;
  plate: string | null;
  name: string;
  brand: string;
  model: string;
  year: number | null;
  type: FleetType;
  status: FleetStatus;
  fuelType: FuelType;
  meterUnit: string;
  currentMeter: number;
  nextServiceMeter: number | null;
  expectedEfficiency: number | null;
  assignedDriver: string | null;
  direction: { id: string; shortName: string } | null;
  _count: { fuelDispatches: number; maintenances: number; mobilizationOrders: number };
}

interface DispatchRow {
  id: string;
  voucherCode: string;
  fuelType: FuelType;
  gallons: number;
  unitPrice: number;
  totalCost: number;
  meterReading: number;
  previousMeter: number | null;
  calculatedEfficiency: number | null;
  isAnomaly: boolean;
  anomalyReason: string | null;
  driverName: string;
  dispatchedAt: Date | string;
  vehicle: { code: string; name: string; plate: string | null; meterUnit: string };
  workOrder: { orderCode: string } | null;
}

interface MobilizationRow {
  id: string;
  orderCode: string;
  driverName: string;
  destination: string;
  purpose: string;
  departureAt: Date | string;
  status: string;
  vehicle: { code: string; name: string; plate: string | null };
  workOrder: { orderCode: string } | null;
}

const FLEET_TYPE_LABELS: Record<FleetType, string> = {
  VEHICULO_LIVIANO: 'Vehículo Liviano / Camioneta',
  VOLQUETA: 'Volqueta',
  RETROEXCAVADORA: 'Retroexcavadora',
  MOTONIVELADORA: 'Motoniveladora',
  RODILLO: 'Rodillo Compactador',
  RECOLECTOR_BASURA: 'Recolector de Desechos',
  TANQUERO: 'Tanquero',
  MOTOCICLETA: 'Motocicleta',
  OTRO: 'Otra Maquinaria',
};

const STATUS_BADGE: Record<FleetStatus, { label: string; cls: string }> = {
  OPERATIVO: {
    label: 'Operativo',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  EN_MANTENIMIENTO: {
    label: 'Mantenimiento',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  FUERA_SERVICIO: {
    label: 'Fuera Servicio',
    cls: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  },
  EN_MISION: {
    label: 'En Misión',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  },
};

export default function FleetFuelManager({
  vehicles,
  dispatches,
  mobilizations,
  directions,
  workOrders,
  summary,
}: {
  vehicles: VehicleRow[];
  dispatches: DispatchRow[];
  mobilizations: MobilizationRow[];
  directions: Array<{ id: string; name: string; shortName: string }>;
  workOrders: Array<{ id: string; orderCode: string; title: string }>;
  summary: {
    totalVehicles: number;
    operationalCount: number;
    totalGallons: number;
    totalFuelSpend: number;
    anomaliesCount: number;
    maintenanceDueCount: number;
  };
}) {
  const [tab, setTab] = useState<'fleet' | 'fuel' | 'mobilization'>('fleet');
  const [vehModal, setVehModal] = useState(false);
  const [fuelModal, setFuelModal] = useState(false);
  const [movModal, setMovModal] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [vehForm, setVehForm] = useState({
    code: '',
    plate: '',
    name: '',
    brand: '',
    model: '',
    year: 2024,
    type: 'VEHICULO_LIVIANO' as FleetType,
    status: 'OPERATIVO' as FleetStatus,
    fuelType: 'DIESEL' as FuelType,
    meterUnit: 'KM' as 'KM' | 'HORAS',
    currentMeter: 0,
    nextServiceMeter: 5000,
    expectedEfficiency: 30,
    assignedDriver: '',
    directionId: directions[0]?.id || '',
  });

  const [fuelForm, setFuelForm] = useState({
    vehicleId: vehicles[0]?.id || '',
    workOrderId: '',
    fuelType: 'DIESEL' as FuelType,
    gallons: 15,
    unitPrice: 1.8,
    meterReading: vehicles[0]?.currentMeter || 0,
    driverName: vehicles[0]?.assignedDriver || '',
    stationName: 'Estación de Servicio Convenio GAD',
  });

  const [movForm, setMovForm] = useState({
    vehicleId: vehicles[0]?.id || '',
    workOrderId: '',
    driverName: vehicles[0]?.assignedDriver || '',
    destination: '',
    purpose: '',
    departureAt: new Date().toISOString().slice(0, 16),
  });

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg(null);
    startTransition(async () => {
      const res = await upsertVehicleAction({
        ...vehForm,
        directionId: vehForm.directionId || null,
      });
      if (!res.success) {
        setAlertMsg(res.error || 'Error al registrar unidad');
        return;
      }
      setVehModal(false);
      window.location.reload();
    });
  };

  const handleSaveFuel = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg(null);
    startTransition(async () => {
      const res = await registerFuelDispatchAction({
        ...fuelForm,
        workOrderId: fuelForm.workOrderId || null,
      });
      if (!res.success) {
        setAlertMsg(res.error || 'Error al registrar vale de combustible');
        return;
      }
      setFuelModal(false);
      window.location.reload();
    });
  };

  const handleSaveMov = (e: React.FormEvent) => {
    e.preventDefault();
    setAlertMsg(null);
    startTransition(async () => {
      const res = await createMobilizationOrderAction({
        ...movForm,
        workOrderId: movForm.workOrderId || null,
      });
      if (!res.success) {
        setAlertMsg(res.error || 'Error al emitir orden de movilización');
        return;
      }
      setMovModal(false);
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
            <Truck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            Flota Vehicular, Maquinaria Pesada y Combustibles
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Control de equipo caminero, vehículos municipales, vales de combustible con alertas de anomalía y órdenes de movilización CGE.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/reports/export/erp-excel"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Excel ERP (.xlsx)
          </a>
          <button
            onClick={() => setMovModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            Orden Movilización
          </button>
          <button
            onClick={() => setFuelModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Fuel className="w-4 h-4" />
            Vale Combustible
          </button>
          <button
            onClick={() => setVehModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva Unidad
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">PARQUE AUTOMOTOR / MAQ.</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.operationalCount} / {summary.totalVehicles}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">Unidades operativas</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500">COMBUSTIBLE DESPACHADO</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.totalGallons} gal
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Gasto: ${summary.totalFuelSpend.toLocaleString('es-EC', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> ANOMALÍAS COMBUSTIBLE
          </div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              summary.anomaliesCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600'
            }`}
          >
            {summary.anomaliesCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Alertas de rendimiento</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Wrench className="w-3.5 h-3.5 text-amber-500" /> MANTENIMIENTOS PRÓXIMOS
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {summary.maintenanceDueCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Cerca del límite km/h</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 gap-1">
        <button
          onClick={() => setTab('fleet')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'fleet'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Flota y Maquinaria ({vehicles.length})
        </button>
        <button
          onClick={() => setTab('fuel')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'fuel'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Vales de Combustible ({dispatches.length})
        </button>
        <button
          onClick={() => setTab('mobilization')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'mobilization'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Órdenes de Movilización CGE ({mobilizations.length})
        </button>
      </div>

      {/* Tab 1: Flota */}
      {tab === 'fleet' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {vehicles.map((v) => {
            const badge = STATUS_BADGE[v.status];
            const serviceNear =
              v.nextServiceMeter !== null &&
              v.currentMeter >= v.nextServiceMeter - (v.meterUnit === 'HORAS' ? 25 : 500);
            return (
              <div
                key={v.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {v.code} {v.plate ? `• ${v.plate}` : ''}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2.5">
                    {v.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {FLEET_TYPE_LABELS[v.type]} • {v.brand} {v.model} {v.year || ''}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Lectura actual:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {v.currentMeter.toLocaleString('es-EC')} {v.meterUnit}
                    </span>
                  </div>
                  {v.nextServiceMeter && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Próximo mant.:</span>
                      <span
                        className={`font-semibold ${
                          serviceNear ? 'text-amber-600 dark:text-amber-400' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {v.nextServiceMeter.toLocaleString('es-EC')} {v.meterUnit}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Operador / Chofer:</span>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {v.assignedDriver || 'Sin asignar'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dirección:</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {v.direction?.shortName || 'General'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Combustible */}
      {tab === 'fuel' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Vale</th>
                  <th className="px-4 py-3">Unidad / Chofer</th>
                  <th className="px-4 py-3">OT</th>
                  <th className="px-4 py-3 text-right">Galones</th>
                  <th className="px-4 py-3 text-right">Total USD</th>
                  <th className="px-4 py-3 text-right">Lectura</th>
                  <th className="px-4 py-3">Control Rendimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {dispatches.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                      {d.voucherCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {d.vehicle.code} — {d.vehicle.name}
                      </div>
                      <div className="text-slate-500">{d.driverName}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {d.workOrder?.orderCode || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      {d.gallons} gal ({d.fuelType})
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold">
                      ${d.totalCost.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs">
                      {d.meterReading} {d.vehicle.meterUnit}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {d.isAnomaly ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {d.anomalyReason || 'Anomalía'}
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          {d.calculatedEfficiency
                            ? `${d.calculatedEfficiency} ${d.vehicle.meterUnit === 'KM' ? 'km/gal' : 'gal/h'} OK`
                            : 'Normal'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Movilizaciones CGE */}
      {tab === 'mobilization' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Orden CGE</th>
                  <th className="px-4 py-3">Unidad / Conductor</th>
                  <th className="px-4 py-3">Destino y Comisión</th>
                  <th className="px-4 py-3">Salida</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mobilizations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      Aún no se registran órdenes de movilización.
                    </td>
                  </tr>
                ) : (
                  mobilizations.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {m.orderCode}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {m.vehicle.code} — {m.vehicle.name}
                        </div>
                        <div className="text-slate-500">{m.driverName}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {m.destination}
                        </div>
                        <div className="text-slate-500">{m.purpose}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(m.departureAt).toLocaleString('es-EC')}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nueva Unidad */}
      {vehModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">Registrar Vehículo o Maquinaria Pesada</h2>
              <button onClick={() => setVehModal(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVehicle} className="p-6 space-y-4">
              {alertMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{alertMsg}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Código Interno</label>
                  <input
                    required
                    value={vehForm.code}
                    onChange={(e) => setVehForm({ ...vehForm, code: e.target.value.toUpperCase() })}
                    placeholder="Ej: MAQ-003"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Placa</label>
                  <input
                    value={vehForm.plate}
                    onChange={(e) => setVehForm({ ...vehForm, plate: e.target.value.toUpperCase() })}
                    placeholder="Ej: NMA-0500"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nombre / Descripción</label>
                <input
                  required
                  value={vehForm.name}
                  onChange={(e) => setVehForm({ ...vehForm, name: e.target.value })}
                  placeholder="Ej: Volqueta Hino 10m3"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Marca</label>
                  <input
                    required
                    value={vehForm.brand}
                    onChange={(e) => setVehForm({ ...vehForm, brand: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Modelo</label>
                  <input
                    required
                    value={vehForm.model}
                    onChange={(e) => setVehForm({ ...vehForm, model: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipo</label>
                  <select
                    value={vehForm.type}
                    onChange={(e) => setVehForm({ ...vehForm, type: e.target.value as FleetType })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {Object.entries(FLEET_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Medidor</label>
                  <select
                    value={vehForm.meterUnit}
                    onChange={(e) =>
                      setVehForm({ ...vehForm, meterUnit: e.target.value as 'KM' | 'HORAS' })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="KM">Kilómetros (KM)</option>
                    <option value="HORAS">Horómetro (HORAS)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Lectura Actual</label>
                  <input
                    type="number"
                    value={vehForm.currentMeter}
                    onChange={(e) => setVehForm({ ...vehForm, currentMeter: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Rendimiento Esp.</label>
                  <input
                    type="number"
                    step="0.1"
                    value={vehForm.expectedEfficiency}
                    onChange={(e) =>
                      setVehForm({ ...vehForm, expectedEfficiency: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVehModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Guardando...' : 'Guardar Unidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Vale Combustible */}
      {fuelModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">Emitir Vale de Combustible</h2>
              <button onClick={() => setFuelModal(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFuel} className="p-6 space-y-4">
              {alertMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{alertMsg}</div>}
              <div>
                <label className="block text-xs font-semibold mb-1">Vehículo / Maquinaria</label>
                <select
                  required
                  value={fuelForm.vehicleId}
                  onChange={(e) => {
                    const v = vehicles.find((item) => item.id === e.target.value);
                    setFuelForm({
                      ...fuelForm,
                      vehicleId: e.target.value,
                      fuelType: v?.fuelType || 'DIESEL',
                      meterReading: v?.currentMeter || 0,
                      driverName: v?.assignedDriver || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code} — {v.name} (Actual: {v.currentMeter} {v.meterUnit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Galones</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    required
                    value={fuelForm.gallons}
                    onChange={(e) => setFuelForm({ ...fuelForm, gallons: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Precio/Gal USD</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0.1}
                    required
                    value={fuelForm.unitPrice}
                    onChange={(e) => setFuelForm({ ...fuelForm, unitPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Odóm./Horóm.</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={fuelForm.meterReading}
                    onChange={(e) =>
                      setFuelForm({ ...fuelForm, meterReading: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Conductor / Operador</label>
                  <input
                    required
                    value={fuelForm.driverName}
                    onChange={(e) => setFuelForm({ ...fuelForm, driverName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Orden de Trabajo (Opcional)</label>
                  <select
                    value={fuelForm.workOrderId}
                    onChange={(e) => setFuelForm({ ...fuelForm, workOrderId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="">Operación general</option>
                    {workOrders.map((ot) => (
                      <option key={ot.id} value={ot.id}>
                        {ot.orderCode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFuelModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold cursor-pointer"
                >
                  {isPending ? 'Registrando...' : 'Autorizar Despacho'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Orden de Movilización CGE */}
      {movModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold">Emitir Orden de Movilización (CGE)</h2>
              <button onClick={() => setMovModal(false)} className="p-1.5 text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMov} className="p-6 space-y-4">
              {alertMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{alertMsg}</div>}
              <div>
                <label className="block text-xs font-semibold mb-1">Vehículo / Maquinaria</label>
                <select
                  required
                  value={movForm.vehicleId}
                  onChange={(e) => setMovForm({ ...movForm, vehicleId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code} — {v.name} ({v.plate || 'Sin placa'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Conductor Responsable</label>
                  <input
                    required
                    value={movForm.driverName}
                    onChange={(e) => setMovForm({ ...movForm, driverName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Fecha / Hora Salida</label>
                  <input
                    type="datetime-local"
                    required
                    value={movForm.departureAt}
                    onChange={(e) => setMovForm({ ...movForm, departureAt: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Destino / Parroquia</label>
                <input
                  required
                  value={movForm.destination}
                  onChange={(e) => setMovForm({ ...movForm, destination: e.target.value })}
                  placeholder="Ej: Parroquia Cosanga - Vía sector ganadero"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Motivo / Comisión Oficial</label>
                <textarea
                  required
                  rows={2}
                  value={movForm.purpose}
                  onChange={(e) => setMovForm({ ...movForm, purpose: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMovModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {isPending ? 'Emitiendo...' : 'Autorizar Movilización'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
