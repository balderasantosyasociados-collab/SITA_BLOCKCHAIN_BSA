import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Server,
  Sparkles,
  ShieldCheck,
  Database,
  Trash2,
  RotateCcw,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
  Globe2,
  Lock,
  Layers,
} from 'lucide-react';
import { OnlineTelemetryStatus } from '../types';

interface SystemStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: OnlineTelemetryStatus;
  onRefreshTelemetry: () => Promise<void>;
  counts: {
    audits: number;
    findings: number;
    evidences: number;
    replies: number;
    officialReports: number;
    blocks: number;
  };
  onPurgeDemoAndRunReal: () => Promise<void>;
  onRestoreDemoData: () => void;
  readOnly?: boolean;
}

export const SystemStatusModal: React.FC<SystemStatusModalProps> = ({
  isOpen,
  onClose,
  telemetry,
  onRefreshTelemetry,
  counts,
  onPurgeDemoAndRunReal,
  onRestoreDemoData,
  readOnly = false,
}) => {
  const [checking, setChecking] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [purging, setPurging] = useState(false);

  if (!isOpen) return null;

  const isFullOnline =
    telemetry.browserOnline && telemetry.serverOnline;

  const handleCheck = async () => {
    setChecking(true);
    await onRefreshTelemetry();
    setChecking(false);
  };

  const handleConfirmPurge = async () => {
    setPurging(true);
    await onPurgeDemoAndRunReal();
    setPurging(false);
    setConfirmPurge(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-5 text-xs max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            {isFullOnline ? (
              <Wifi className="w-5 h-5 text-emerald-400" />
            ) : (
              <WifiOff className="w-5 h-5 text-rose-400" />
            )}
            <div>
              <h3 className="text-base font-bold text-white">
                Monitor Full Online & Gestión de Datos Reales
              </h3>
              <p className="text-[11px] text-slate-400">
                Detección de conectividad en producción real y purga de registros de demostración.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full Online Telemetry Panel */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isFullOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="font-bold text-sm text-white">
                {isFullOnline ? 'Sistema Detectado: FULL ONLINE EN PRODUCCIÓN' : 'Conexión Parcial o Sin Red'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheck}
              disabled={checking}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Verificando...' : 'Verificar Conexión en Vivo'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>Red del Navegador</span>
                <Globe2 className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className={`font-bold ${telemetry.browserOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                {telemetry.browserOnline ? 'Conectado (Online)' : 'Desconectado'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>Servidor API / Latencia</span>
                <Server className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className={`font-bold font-mono ${telemetry.serverOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                {telemetry.serverOnline ? `ONLINE (${telemetry.latencyMs} ms)` : 'Sin Respuesta'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>Motor IA Gemini</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className={`font-bold font-mono ${telemetry.aiEngineOnline ? 'text-amber-300' : 'text-slate-300'}`}>
                {telemetry.aiEngineOnline ? `${telemetry.aiModel} ACTIVO` : 'Clave Pendiente'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span>Protocolo Cifrado</span>
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="font-bold text-slate-200">
                {telemetry.isHttps ? 'HTTPS / TLS 1.3 Activo' : 'Entorno Local HTTP'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1 sm:col-span-2">
              <div className="flex items-center justify-between text-slate-400">
                <span>Endpoint Público Detectado</span>
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className="font-mono text-[11px] text-blue-300 truncate">
                {telemetry.originUrl}
              </div>
            </div>
          </div>

          <div className="text-[10px] font-mono text-slate-500">
            Última comprobación en vivo: {telemetry.lastChecked}
          </div>
        </div>

        {/* Real Data Mode vs Demo Purge */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-sm text-white">
                Modo de Datos del Sistema
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border ${
                telemetry.persistenceMode === 'real_clean'
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : 'bg-amber-950 text-amber-300 border-amber-700'
              }`}
            >
              {telemetry.persistenceMode === 'real_clean'
                ? 'PRODUCCIÓN CON DATOS REALES'
                : 'CON DATOS DE MUESTRA (DEMO)'}
            </span>
          </div>

          {/* Current Record Counts */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
            {[
              { label: 'Auditorías', val: counts.audits },
              { label: 'Hallazgos', val: counts.findings },
              { label: 'Evidencias', val: counts.evidences },
              { label: 'Réplicas', val: counts.replies },
              { label: 'Inf. Oficiales', val: counts.officialReports },
              { label: 'Bloques HLF', val: counts.blocks },
            ].map((item) => (
              <div key={item.label} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-base font-black text-white font-mono">{item.val}</div>
                <div className="text-[10px] text-slate-400">{item.label}</div>
              </div>
            ))}
          </div>

          {/* Purge Demo Data Action */}
          {readOnly ? (
            <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-200 text-xs font-semibold">
              Perfil Solo Consulta: puede verificar el estado en línea, sin permisos para purgar o restaurar datos del sistema.
            </div>
          ) : !confirmPurge ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmPurge(true)}
                className="px-4 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold flex items-center gap-2 shadow-md"
              >
                <Trash2 className="w-4 h-4" />
                <span>Borrar Datos de Muestra / Demo y Correr con Datos Reales</span>
              </button>

              <button
                type="button"
                onClick={onRestoreDemoData}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Cargar Datos Demo</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-700 space-y-3">
              <div className="flex items-start gap-2 text-rose-200">
                <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
                <div>
                  <strong className="block text-white">¿Confirmar limpieza total de datos de prueba?</strong>
                  <span className="text-[11px] text-rose-200">
                    Se eliminarán las auditorías, hallazgos, evidencias y réplicas de demostración, y el ledger blockchain se reiniciará al Bloque Génesis #1 de Producción Real para que ingrese únicamente sus expedientes reales.
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmPurge(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={purging}
                  onClick={handleConfirmPurge}
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{purging ? 'Purgando...' : 'Sí, Borrar Demos y Activar Modo Real'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
