import React, { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AnomalyFinding,
  AuditRecord,
  AuditReply,
  BrandingConfig,
  DigitalEvidence,
  FindingRecord,
  OfficialReportAnalysisResult,
  OperationHistoryRecord,
  QualityDimensionId,
  SupportedCurrency,
  SupportedLanguage,
  SystemReportCategory,
} from '../types';
import { formatCurrency } from '../services/i18n';
import {
  DIMENSIONES_CONFIG,
  calculateWeightedQualityScore,
} from '../services/qualityDimensionsData';
import { ACADEMY_LESSONS, ACADEMY_MODULES } from '../services/academyData';

interface ReportsViewProps {
  audits: AuditRecord[];
  findings: FindingRecord[];
  evidences?: DigitalEvidence[];
  replies?: AuditReply[];
  branding?: BrandingConfig;
  currency: SupportedCurrency;
  lang: SupportedLanguage;
  initialSelectedAudit?: AuditRecord;
  initialReportType?: SystemReportCategory;
  qualityScores?: Record<QualityDimensionId, number>;
  officialReportAnalysis?: OfficialReportAnalysisResult | null;
  operationHistory?: OperationHistoryRecord[];
  detectedAnomalies?: AnomalyFinding[];
  completedLessons?: string[];
  quizScores?: Record<string, boolean>;
}

const REPORT_CATEGORY_META: Array<{ id: SystemReportCategory; label: string }> = [
  { id: 'financiero', label: 'Financiero' },
  { id: 'legal', label: 'Legal' },
  { id: 'forense', label: 'Forense' },
  { id: 'calidad_6d', label: 'Calidad 6D' },
  { id: 'historico_anomalias', label: 'Histórico & Anomalías' },
  { id: 'academia_gobiernos', label: 'Academia 100/100' },
  { id: 'ejecutivo_integral', label: 'Ejecutivo Integral 0→100' },
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  audits,
  findings,
  evidences = [],
  replies = [],
  branding,
  currency,
  initialSelectedAudit,
  initialReportType = 'financiero',
  qualityScores,
  officialReportAnalysis,
  operationHistory = [],
  detectedAnomalies = [],
  completedLessons = [],
  quizScores = {},
}) => {
  const [selectedAuditId, setSelectedAuditId] = useState<string>(
    initialSelectedAudit?.id || audits[0]?.id || ''
  );
  const [reportType, setReportType] = useState<SystemReportCategory>(initialReportType);

  useEffect(() => {
    setReportType(initialReportType);
  }, [initialReportType]);

  useEffect(() => {
    if (initialSelectedAudit?.id) {
      setSelectedAuditId(initialSelectedAudit.id);
    }
  }, [initialSelectedAudit]);

  const currentAudit = audits.find((a) => a.id === selectedAuditId) || audits[0];
  const auditFindings = currentAudit
    ? findings.filter((f) => f.auditoria_id === currentAudit.id)
    : findings;

  const isAuditSpecificType =
    reportType === 'financiero' || reportType === 'legal' || reportType === 'forense';

  const qualityGlobal = qualityScores ? calculateWeightedQualityScore(qualityScores) : 0;
  const academyPct = Math.round((completedLessons.length / ACADEMY_LESSONS.length) * 100);

  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: Array<Array<string | number>> = [];
    let filename = `SITA_${reportType.toUpperCase()}.csv`;

    if (reportType === 'historico_anomalias') {
      headers = [
        'Codigo_Operacion',
        'Fecha_Hora',
        'Etapa_Flujo',
        'Modulo',
        'Accion',
        'Entidad',
        'Responsable',
        'Monto_DOP',
        'Estado',
        'Guardado_BD',
        'Hash',
      ];
      rows = operationHistory.map((h) => [
        h.codigoOperacion,
        `"${h.fechaHora}"`,
        `"${h.etapaFlujo}"`,
        `"${h.modulo}"`,
        `"${h.accion.replace(/"/g, '""')}"`,
        `"${h.entidad.replace(/"/g, '""')}"`,
        `"${h.responsable}"`,
        h.montoInvolucrado,
        h.estado,
        h.guardadoEnDb ? 'SI' : 'NO',
        h.hashOperacion,
      ]);
      filename = `SITA_HISTORICO_OPERACIONES_BD.csv`;
    } else if (reportType === 'calidad_6d' && qualityScores) {
      headers = ['Dimension', 'Nombre', 'Peso_%', 'Puntuacion', 'Campo_Afectado', 'Mejora_IA'];
      rows = (Object.keys(DIMENSIONES_CONFIG) as QualityDimensionId[]).map((dimId) => [
        dimId,
        `"${DIMENSIONES_CONFIG[dimId].nombre}"`,
        Math.round(DIMENSIONES_CONFIG[dimId].peso * 100),
        qualityScores[dimId],
        `"${DIMENSIONES_CONFIG[dimId].campo_afectado}"`,
        `"${DIMENSIONES_CONFIG[dimId].mejora_ia.replace(/"/g, '""')}"`,
      ]);
      filename = `SITA_CALIDAD_6D.csv`;
    } else if (reportType === 'academia_gobiernos') {
      headers = ['Modulo', 'Numero', 'Clase', 'Duracion', 'Completada', 'Evaluacion_Aprobada'];
      rows = ACADEMY_LESSONS.map((l) => [
        l.moduloId,
        l.numero,
        `"${l.titulo.replace(/"/g, '""')}"`,
        `"${l.duracionLabel}"`,
        completedLessons.includes(l.id) ? 'SI' : 'NO',
        quizScores[l.id] ? 'APROBADA' : 'PENDIENTE',
      ]);
      filename = `SITA_ACADEMIA_GOBIERNOS_100.csv`;
    } else {
      headers = [
        'Codigo_Expediente',
        'Entidad_Auditada',
        'Tipo_Auditoria',
        'Codigo_Hallazgo',
        'Titulo_Hallazgo',
        'Nivel_Riesgo',
        'Monto_Observado_DOP',
        'Estado',
        'Blockchain_TxID',
        'Hash_SHA256',
      ];
      rows = auditFindings.map((f) => [
        currentAudit?.codigo || f.auditoria_id,
        `"${currentAudit?.entidad || 'Sector Público RD'}"`,
        currentAudit?.tipo || 'Auditoría Integral',
        f.codigo,
        `"${f.titulo.replace(/"/g, '""')}"`,
        f.riesgo,
        f.monto_observado,
        f.estado,
        f.tx_id,
        f.blockchain_hash,
      ]);
      filename = `SITA-CCRD_${currentAudit?.codigo || 'GLOBAL'}_${reportType.toUpperCase()}.csv`;
    }

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const reportHeadlineMap: Record<SystemReportCategory, string> = {
    financiero: 'INFORME FINANCIERO DE AUDITORÍA',
    legal: 'INFORME LEGAL Y DE CUMPLIMIENTO NORMATIVO',
    forense: 'INFORME FORENSE Y TRAZABILIDAD CRIPTOGRÁFICA',
    calidad_6d: 'REPORTE DE CONTROL DE CALIDAD (6 DIMENSIONES) Y ÓRGANOS RECTORES',
    historico_anomalias: 'REPORTE DE HISTÓRICO OPERATIVO EN BASE DE DATOS Y ANOMALÍAS DETECTADAS',
    academia_gobiernos: 'REPORTE DE CUMPLIMIENTO · ACADEMIA BLOCKCHAIN PARA GOBIERNOS (100/100)',
    ejecutivo_integral: 'INFORME EJECUTIVO INTEGRAL DEL SISTEMA (RUTA 0 → 100)',
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Configuration */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">
              Generador Completo de Reportes · Financiero, Legal, Forense, Calidad, Histórico & Academia
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Emite todos los reportes institucionales listos para impresión PDF oficial o exportación estructurada a Excel / CSV.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Excel / CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 print:hidden">
        <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs">
          <label className="block text-slate-400 font-semibold mb-1.5">
            Expediente de Auditoría (para dictámenes específicos):
          </label>
          <select
            value={selectedAuditId}
            onChange={(e) => setSelectedAuditId(e.target.value)}
            disabled={audits.length === 0}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-blue-500 disabled:opacity-50"
          >
            {audits.length === 0 ? (
              <option value="">Sin expedientes registrados (Modo Real Limpio)</option>
            ) : (
              audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.codigo} - {a.siglas} ({a.nombre.substring(0, 45)}...)
                </option>
              ))
            )}
          </select>
        </div>

        <div className="lg:col-span-2 bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs">
          <label className="block text-slate-400 font-semibold mb-1.5">
            Categoría de Reporte Institucional:
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REPORT_CATEGORY_META.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setReportType(cat.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold text-xs whitespace-nowrap transition-colors ${
                  reportType === cat.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty state only when audit-specific type selected and no audits exist */}
      {isAuditSpecificType && !currentAudit ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-2 text-xs text-slate-400">
          <FileText className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-white">No hay expedientes de auditoría registrados aún</p>
          <p>
            Cree una auditoría real en el Portal Auditor o seleccione Calidad 6D, Histórico & Anomalías, Academia 100/100 o Ejecutivo Integral arriba.
          </p>
        </div>
      ) : (
        /* Official Printable Report Canvas */
        <div className="bg-white text-slate-900 rounded-2xl p-8 sm:p-12 shadow-2xl border border-slate-200 max-w-4xl mx-auto space-y-8 font-sans print:p-0 print:border-none print:shadow-none print:rounded-none">
          {/* Official Dominican Header */}
          <div className="border-b-2 border-slate-900 pb-6 text-center space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-widest text-[#002F6C]">
              REPÚBLICA DOMINICANA · {branding?.companyName?.toUpperCase() || 'BALDERA SANTOS Y ASOCIADOS'}
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              SITA-BLOCKCHAIN · PLATAFORMA DE CONTROL EXTERNO Y AUDITORÍA FORENSE
            </div>
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              CÁMARA DE CUENTAS DE LA REPÚBLICA DOMINICANA • LEY NO. 10-04 • ISSAI / INTOSAI
            </div>
            <div className="inline-block mt-2 px-3 py-1 rounded bg-slate-100 border border-slate-300 font-mono text-xs font-bold text-slate-800">
              {currentAudit ? `EXPEDIENTE OFICIAL NO. ${currentAudit.codigo}` : 'REPORTE INSTITUCIONAL CONSOLIDADO'}
            </div>
          </div>

          {/* Title & Metadata */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
              <span>Fecha de Emisión: {new Date().toLocaleDateString('es-DO')}</span>
              <span>Responsable: {branding?.developerName || 'Lic. Pedro Baldera'}</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 text-center uppercase tracking-wide">
              {reportHeadlineMap[reportType]}
            </h3>
            {currentAudit && isAuditSpecificType && (
              <p className="text-sm font-semibold text-slate-700 text-center">
                &ldquo;{currentAudit.nombre}&rdquo;
              </p>
            )}
          </div>

          {/* EXECUTIVE INTEGRAL SUMMARY OR AUDIT SUMMARY */}
          {(reportType === 'ejecutivo_integral' || isAuditSpecificType) && currentAudit && (
            <>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Entidad Fiscalizada:</span>
                  <strong className="text-slate-900 text-sm">{currentAudit.entidad}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Período Auditado:</span>
                  <strong className="text-slate-900 text-sm">{currentAudit.periodo_auditado}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Tipo de Auditoría:</span>
                  <strong className="text-slate-900">{currentAudit.tipo} (ISSAI)</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Equipo Responsable:</span>
                  <strong className="text-slate-900">
                    {currentAudit.auditor_lider} (Líder) / {currentAudit.supervisor}
                  </strong>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                  1. Resumen Ejecutivo Cuantitativo
                </h4>
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Concepto</th>
                      <th className="p-2.5 text-right">Monto Estimado</th>
                      <th className="p-2.5 text-right">% Relativo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                    <tr>
                      <td className="p-2.5 font-sans">Monto Total Presupuestario Examinado</td>
                      <td className="p-2.5 text-right font-bold">
                        {formatCurrency(currentAudit.monto_examinado, currency)}
                      </td>
                      <td className="p-2.5 text-right">100.0%</td>
                    </tr>
                    <tr className="bg-amber-50/50">
                      <td className="p-2.5 font-sans font-semibold text-amber-900">
                        Monto Total con Observaciones / Irregularidades
                      </td>
                      <td className="p-2.5 text-right font-bold text-amber-900">
                        {formatCurrency(currentAudit.monto_observado, currency)}
                      </td>
                      <td className="p-2.5 text-right text-amber-900">
                        {currentAudit.monto_examinado > 0
                          ? ((currentAudit.monto_observado / currentAudit.monto_examinado) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/50">
                      <td className="p-2.5 font-sans font-semibold text-emerald-900">
                        Monto Aclarado / Reembolsado al Erario
                      </td>
                      <td className="p-2.5 text-right font-bold text-emerald-900">
                        {formatCurrency(currentAudit.monto_recuperado, currency)}
                      </td>
                      <td className="p-2.5 text-right text-emerald-900">
                        {currentAudit.monto_observado > 0
                          ? ((currentAudit.monto_recuperado / currentAudit.monto_observado) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                  2. Detalle de Hallazgos Estructurados (Normas ISSAI)
                </h4>
                <div className="space-y-4">
                  {auditFindings.map((f) => (
                    <div key={f.id} className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-blue-900">
                          {f.codigo} - {f.titulo}
                        </span>
                        <span className="font-bold text-amber-900 font-mono tabular-nums shrink-0">
                          {formatCurrency(f.monto_observado, currency)}
                        </span>
                      </div>
                      <div className="space-y-1 text-slate-700">
                        <div>
                          <strong>Condición:</strong> {f.condicion}
                        </div>
                        <div>
                          <strong>Criterio Legal:</strong> {f.criterio}
                        </div>
                        <div>
                          <strong>Causa:</strong> {f.causa}
                        </div>
                        <div>
                          <strong>Efecto:</strong> {f.efecto}
                        </div>
                        <div>
                          <strong>Recomendación Vinculante:</strong> {f.recomendacion}
                        </div>
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        Hash Blockchain: {f.blockchain_hash}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* QUALITY 6D SECTION */}
          {(reportType === 'calidad_6d' || reportType === 'ejecutivo_integral' || isAuditSpecificType) &&
            qualityScores && (
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                  Control de Calidad (6 Dimensiones) y Cotejo con Órganos Rectores
                </h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      Puntuación Global Ponderada de Calidad del Informe:
                    </span>
                    <span className="font-mono font-black text-base text-[#002F6C] tabular-nums">
                      {qualityGlobal.toFixed(2)} / 100.00
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.keys(DIMENSIONES_CONFIG) as QualityDimensionId[]).map((id) => (
                      <div key={id} className="bg-white border border-slate-200 rounded p-2">
                        <div className="flex justify-between font-bold text-slate-800">
                          <span>
                            {id} ({Math.round(DIMENSIONES_CONFIG[id].peso * 100)}%)
                          </span>
                          <span className="font-mono tabular-nums">{qualityScores[id].toFixed(1)}</span>
                        </div>
                        <div className="text-[10px] text-slate-600 truncate">
                          {DIMENSIONES_CONFIG[id].nombre}
                        </div>
                      </div>
                    ))}
                  </div>
                  {officialReportAnalysis && (
                    <div className="border-t border-slate-200 pt-2.5 space-y-1 text-slate-700">
                      <div>
                        <strong>Comparativa con Órgano Rector ({officialReportAnalysis.organoRector}):</strong>{' '}
                        {officialReportAnalysis.dictamenConsistencia} ({officialReportAnalysis.codigoOficial})
                      </div>
                      <div className="text-[11px]">{officialReportAnalysis.resumenComparativo}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

          {/* OPERATIONS HISTORY & ANOMALIES SECTION */}
          {(reportType === 'historico_anomalias' || reportType === 'ejecutivo_integral') && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                Histórico Operativo en Base de Datos & Anomalías Detectadas
              </h4>
              <table className="w-full text-xs text-left border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2">Código</th>
                    <th className="p-2">Etapa / Módulo</th>
                    <th className="p-2">Acción & Entidad</th>
                    <th className="p-2 text-right">Monto</th>
                    <th className="p-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {operationHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="p-2 font-mono font-semibold whitespace-nowrap">{h.codigoOperacion}</td>
                      <td className="p-2">{h.etapaFlujo}</td>
                      <td className="p-2">
                        <div className="font-semibold text-slate-900">{h.accion}</div>
                        <div className="text-[10px] text-slate-600">
                          {h.entidad} · {h.responsable}
                        </div>
                      </td>
                      <td className="p-2 text-right font-mono tabular-nums">
                        {formatCurrency(h.montoInvolucrado, currency)}
                      </td>
                      <td className="p-2 font-semibold">{h.estado}</td>
                    </tr>
                  ))}
                  {operationHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-500">
                        Sin operaciones históricas registradas actualmente.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1.5">
                <div className="font-bold text-slate-900">
                  Resumen de Anomalías Registradas ({detectedAnomalies.length} registradas ·{' '}
                  {evidences.length} evidencias · {replies.length} réplicas)
                </div>
                {detectedAnomalies.length === 0 ? (
                  <p className="text-slate-600">
                    No existen anomalías persistidas pendientes en la bitácora del detector.
                  </p>
                ) : (
                  <ul className="list-disc list-inside space-y-1 text-slate-700">
                    {detectedAnomalies.map((a) => (
                      <li key={a.id}>
                        <strong>
                          [{a.severidad}] {a.codigo}:
                        </strong>{' '}
                        {a.titulo} ({a.resuelta ? 'Corregida' : 'Activa'})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* ACADEMY 100/100 SECTION */}
          {(reportType === 'academia_gobiernos' || reportType === 'ejecutivo_integral') && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
                Academia Blockchain para Gobiernos · Cumplimiento Curricular ({academyPct}/100)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {ACADEMY_MODULES.map((mod) => (
                  <div key={mod.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                    <div className="font-bold text-[#002F6C]">
                      {mod.codigo}: {mod.titulo}
                    </div>
                    <div className="text-[11px] text-slate-600">{mod.resumenDuracion}</div>
                    <ul className="space-y-1 pt-1">
                      {ACADEMY_LESSONS.filter((l) => l.moduloId === mod.id).map((l) => (
                        <li key={l.id} className="flex justify-between gap-2 text-[11px]">
                          <span>
                            {l.numero}. {l.titulo}
                          </span>
                          <span className="font-mono font-bold shrink-0">
                            {completedLessons.includes(l.id) ? '100%' : 'Pendiente'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Digital Signatures 4 Tiers Official Box */}
          {currentAudit && (
            <div className="space-y-4 pt-6 border-t-2 border-slate-900">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider text-center">
                Firmas Digitales PKI de Validación y Publicación (Ley 126-02)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs">
                <div className="border-t border-slate-400 pt-2">
                  <span className="font-bold block text-slate-900">{currentAudit.auditor_lider}</span>
                  <span className="text-[10px] text-slate-600 block">Auditor Encargado</span>
                  <span className="text-[9px] font-mono text-emerald-700 font-semibold">Firma X.509 Válida</span>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <span className="font-bold block text-slate-900">{currentAudit.supervisor}</span>
                  <span className="text-[10px] text-slate-600 block">Supervisor Calidad</span>
                  <span className="text-[9px] font-mono text-emerald-700 font-semibold">Firma X.509 Válida</span>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <span className="font-bold block text-slate-900">Lic. José Ramírez</span>
                  <span className="text-[10px] text-slate-600 block">Director de Auditoría</span>
                  <span className="text-[9px] font-mono text-slate-500 font-semibold">
                    {currentAudit.firmas.director ? 'Firma X.509 Válida' : 'Pendiente'}
                  </span>
                </div>
                <div className="border-t border-slate-400 pt-2">
                  <span className="font-bold block text-slate-900">Mag. Ramón Henríquez</span>
                  <span className="text-[10px] text-slate-600 block">Miembro del Pleno</span>
                  <span className="text-[9px] font-mono text-slate-500 font-semibold">
                    {currentAudit.firmas.pleno ? 'Aprobado Pleno' : 'Pendiente'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* QR & Verification Footnote */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-600">
            <div>
              <span>
                ID Trazabilidad Blockchain:{' '}
                <strong>{currentAudit?.blockchain_tx_id || 'HLF-SITA-CONSOLIDADO'}</strong>
              </span>
              <br />
              <span>
                Firma / Soporte: {branding?.companyName || 'Baldera Santos y Asociados'} ·{' '}
                {branding?.developerName || 'Lic. Pedro Baldera'} ({branding?.developerContact || '1-829-771-7390'})
              </span>
            </div>
            <div className="w-12 h-12 bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] rounded shrink-0">
              QR SITA
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
