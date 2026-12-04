'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Radio,
  Maximize2,
  Minimize2,
  RefreshCw,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Clock,
  Activity,
} from 'lucide-react';

interface TelemetryPayload {
  timestamp: string;
  tenant: {
    name: string;
    canton: string;
    province: string;
    mayorName: string;
  };
  kpis: {
    totalReports: number;
    todayReports: number;
    resolvedReports: number;
    urgentPending: number;
    totalProcedures: number;
    activeProcedures: number;
    resolutionRate: number;
  };
  parishStats: Array<{
    parish: string;
    total: number;
    resolved: number;
    pending: number;
    urgent: number;
  }>;
  directionPulse: Array<{
    id: string;
    shortName: string;
    color: string;
    total: number;
    resolved: number;
    overdue: number;
    rate: number;
  }>;
  recentReports: Array<{
    id: string;
    ticketCode: string | null;
    title: string;
    parish: string;
    neighborhood: string;
    urgency: string;
    status: string;
    directionName: string;
    directionColor: string;
    assignedTo: string | null;
    createdAt: string;
  }>;
  recentProcedures: Array<{
    id: string;
    procedureCode: string;
    title: string;
    citizenName: string;
    parish: string;
    status: string;
    directionName: string;
    createdAt: string;
  }>;
}

// Coordenadas esquemáticas geográficas de las 6 parroquias del Cantón Quijos (Oeste -> Este / Norte -> Sur)
const PARISH_COORDS: Record<string, { x: number; y: number; label: string }> = {
  Papallacta: { x: 115, y: 120, label: 'Papallacta' },
  Cuyuja: { x: 250, y: 150, label: 'Cuyuja' },
  Baeza: { x: 370, y: 175, label: 'Baeza (Cabecera)' },
  'San Francisco de Borja': { x: 495, y: 140, label: 'S. F. de Borja' },
  Cosanga: { x: 350, y: 285, label: 'Cosanga' },
  Sumaco: { x: 565, y: 245, label: 'Sumaco' },
};

export default function MayorLiveWall() {
  const [data, setData] = useState<TelemetryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedParish, setSelectedParish] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clock, setClock] = useState<string>('');

  const fetchTelemetry = useCallback(async () => {
    try {
      const res = await fetch('/api/despacho-tv', { cache: 'no-store' });
      if (res.ok) {
        const json: TelemetryPayload = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Error refreshing TV telemetry:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 20000); // Auto-refresco cada 20s
    return () => clearInterval(interval);
  }, [fetchTelemetry]);

  useEffect(() => {
    const updateClock = () => {
      setClock(
        new Date().toLocaleTimeString('es-EC', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignorar si navegador bloquea fullscreen
    }
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
        <p className="text-sm text-slate-400">Conectando telemetría territorial en vivo...</p>
      </div>
    );
  }

  const visibleReports = selectedParish
    ? data.recentReports.filter((r) => r.parish === selectedParish)
    : data.recentReports;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col p-4 lg:p-6 gap-4 select-none">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl px-5 py-3.5 shadow-xl">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Volver al Panel Admin"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-bold tracking-wider">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                EN VIVO
              </span>
              <h1 className="text-lg lg:text-xl font-extrabold tracking-tight text-white">
                SALA DE SITUACIÓN — {data.tenant.name.toUpperCase()}
              </h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Despacho de Alcaldía ({data.tenant.mayorName}) • Monitoreo Territorial del Cantón{' '}
              {data.tenant.canton}, {data.tenant.province}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="font-mono text-xl font-bold text-emerald-400 leading-none">{clock}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Auto-sync cada 20s</div>
          </div>
          <button
            onClick={fetchTelemetry}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            title="Actualizar ahora"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {isFullscreen ? 'Salir TV' : 'Modo Pantalla Completa'}
          </button>
        </div>
      </header>

      {/* KPIs Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Peticiones Totales
          </div>
          <div className="text-3xl font-black text-white mt-1">{data.kpis.totalReports}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            Ingresadas Hoy
          </div>
          <div className="text-3xl font-black text-sky-400 mt-1">+{data.kpis.todayReports}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Solucionadas
          </div>
          <div className="text-3xl font-black text-emerald-400 mt-1">
            {data.kpis.resolvedReports}
          </div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Resolución Global
          </div>
          <div className="text-3xl font-black text-amber-400 mt-1">
            {data.kpis.resolutionRate}%
          </div>
        </div>
        <div className="bg-slate-900/90 border border-red-900/50 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Urgentes Activas
          </div>
          <div className="text-3xl font-black text-red-400 mt-1">{data.kpis.urgentPending}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1">
            <ClipboardList className="w-3.5 h-3.5" /> Trámites Activos
          </div>
          <div className="text-3xl font-black text-indigo-400 mt-1">
            {data.kpis.activeProcedures}
          </div>
        </div>
      </section>

      {/* Main Grid: Map + Live Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Mapa Interactivo del Cantón Quijos */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Mapa Territorial en Vivo — Cantón Quijos (6 Parroquias)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Haz clic en cualquier parroquia para filtrar sus peticiones en el monitor lateral.
              </p>
            </div>
            {selectedParish && (
              <button
                onClick={() => setSelectedParish(null)}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-400 cursor-pointer"
              >
                Ver todo el cantón
              </button>
            )}
          </div>

          {/* SVG Geoespacial Estilizado de Quijos */}
          <div className="relative w-full bg-slate-950/80 border border-slate-800/80 rounded-2xl overflow-hidden flex items-center justify-center p-2">
            <svg viewBox="0 0 680 350" className="w-full h-auto max-h-[380px]">
              <defs>
                <radialGradient id="gridGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect width="680" height="350" fill="url(#gridGlow)" />

              {/* Eje vial Troncal Amazónica E45 / E20 esquemático */}
              <path
                d="M 60 110 Q 190 135 250 150 T 370 175 Q 440 160 495 140 T 620 125"
                fill="none"
                stroke="#334155"
                strokeWidth="3"
                strokeDasharray="6 6"
              />
              <path
                d="M 370 175 Q 360 230 350 285"
                fill="none"
                stroke="#334155"
                strokeWidth="2.5"
                strokeDasharray="5 5"
              />
              <path
                d="M 495 140 Q 535 190 565 245"
                fill="none"
                stroke="#334155"
                strokeWidth="2.5"
                strokeDasharray="5 5"
              />

              {/* Nodos Parroquiales */}
              {data.parishStats.map((ps) => {
                const pos = PARISH_COORDS[ps.parish] || { x: 340, y: 180, label: ps.parish };
                const isSelected = selectedParish === ps.parish;
                const hasUrgent = ps.urgent > 0;
                const radius = Math.min(34, Math.max(16, 14 + ps.total * 2));
                const nodeColor = hasUrgent
                  ? '#ef4444'
                  : ps.pending > 0
                  ? '#f59e0b'
                  : '#10b981';

                return (
                  <g
                    key={ps.parish}
                    onClick={() =>
                      setSelectedParish(isSelected ? null : ps.parish)
                    }
                    className="cursor-pointer"
                  >
                    {/* Pulso animado */}
                    {ps.pending > 0 && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={radius + 10}
                        fill={nodeColor}
                        opacity="0.18"
                      >
                        <animate
                          attributeName="r"
                          values={`${radius};${radius + 18};${radius}`}
                          dur="2.6s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.28;0.04;0.28"
                          dur="2.6s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={nodeColor}
                      fillOpacity={isSelected ? '0.95' : '0.78'}
                      stroke={isSelected ? '#ffffff' : '#0f172a'}
                      strokeWidth={isSelected ? '3' : '2'}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 5}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="13"
                      fontWeight="800"
                    >
                      {ps.total}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + radius + 16}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      {pos.label}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + radius + 29}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9.5"
                    >
                      {ps.pending} pend • {ps.resolved} sol
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Tarjetas rápidas parroquiales */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
            {data.parishStats.map((ps) => (
              <button
                key={ps.parish}
                onClick={() =>
                  setSelectedParish(selectedParish === ps.parish ? null : ps.parish)
                }
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  selectedParish === ps.parish
                    ? 'bg-emerald-950/70 border-emerald-500'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold text-white truncate">{ps.parish}</div>
                <div className="flex items-center justify-between text-[11px] mt-1">
                  <span className="text-slate-400">{ps.total} total</span>
                  <span
                    className={
                      ps.urgent > 0 ? 'text-red-400 font-bold' : 'text-emerald-400 font-semibold'
                    }
                  >
                    {ps.urgent > 0 ? `${ps.urgent} urg.` : `${ps.resolved} sol.`}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Feed en Vivo de Peticiones y Trámites */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-400 flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4" />
            Flujo de Peticiones Ciudadanas{' '}
            {selectedParish ? `— ${selectedParish}` : '(Cantón Quijos)'}
          </h2>

          <div className="space-y-2.5 overflow-y-auto max-h-[470px] pr-1 flex-1">
            {visibleReports.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-sm">
                Sin peticiones recientes en este filtro.
              </div>
            ) : (
              visibleReports.map((r) => (
                <div
                  key={r.id}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/90 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-emerald-400">
                      {r.ticketCode || 'TICKET'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        r.urgency === 'HIGH'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : r.urgency === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {r.urgency === 'HIGH'
                        ? 'URGENTE'
                        : r.urgency === 'MEDIUM'
                        ? 'MEDIA'
                        : 'BAJA'}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-white mt-1 line-clamp-1">{r.title}</div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-slate-400">
                    <span>
                      {r.parish} • {r.neighborhood}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: r.directionColor }}
                      />
                      {r.directionName}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Semáforo SLA por Dirección */}
      <footer className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            Semáforo de Eficiencia por Dirección Departamental
          </h3>
          <span className="text-[11px] text-slate-500">
            Actualizado: {new Date(data.timestamp).toLocaleTimeString('es-EC')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {data.directionPulse.map((d) => (
            <div
              key={d.id}
              className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-[11px] font-bold text-slate-200 truncate">
                  {d.shortName}
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-base font-black text-white">{d.rate}%</span>
                {d.overdue > 0 ? (
                  <span className="text-[10px] font-bold text-red-400">{d.overdue} venc.</span>
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
              </div>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
