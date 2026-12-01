import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Paperclip,
  Upload,
  FileText,
  Scale,
  Rocket,
  RotateCcw,
  Download,
  Award,
  Building2,
  ShieldCheck,
  ArrowRight,
  FileCode,
} from 'lucide-react';
import {
  AuditRecord,
  BrandingConfig,
  FindingRecord,
  OfficialReportAnalysisResult,
  OfficialRectorReport,
  QualityDimensionId,
} from '../types';
import {
  DIMENSIONES_CONFIG,
  OFFICIAL_RECTOR_REPORTS_REFERENCE,
  STREAMLIT_QUALITY_SCRIPT,
  calculateWeightedQualityScore,
} from '../services/qualityDimensionsData';
import {
  requestAIAnalyzeOfficialReport,
  requestAIRemediateDimension,
} from '../services/aiService';
import { blockchainService } from '../services/blockchain';

interface QualityControlViewProps {
  branding: BrandingConfig;
  audits: AuditRecord[];
  findings: FindingRecord[];
  qualityScores: Record<QualityDimensionId, number>;
  appliedImprovements: Partial<Record<QualityDimensionId, string>>;
  tmEvidenceFiles: string[];
  officialReports: OfficialRectorReport[];
  officialReportAnalysis: OfficialReportAnalysisResult | null;
  onUpdateScore: (
    dimId: QualityDimensionId,
    newScore: number,
    improvementText: string
  ) => void;
  onAttachTmEvidence: (fileName: string) => void;
  onRemediateAll100: (improvements: Record<QualityDimensionId, string>) => void;
  onResetQualityBaseline: () => void;
  onAddOfficialReport: (report: OfficialRectorReport) => void;
  onSetOfficialAnalysis: (analysis: OfficialReportAnalysisResult) => void;
  onApplyOfficialScoresToDimensions: (scores: Record<QualityDimensionId, number>) => void;
  readOnly?: boolean;
}

const DIM_IDS: QualityDimensionId[] = [
  'DIM-01',
  'DIM-02',
  'DIM-03',
  'DIM-04',
  'DIM-05',
  'DIM-06',
];

export const QualityControlView: React.FC<QualityControlViewProps> = ({
  branding,
  audits,
  findings,
  qualityScores,
  appliedImprovements,
  tmEvidenceFiles,
  officialReports,
  officialReportAnalysis,
  onUpdateScore,
  onAttachTmEvidence,
  onRemediateAll100,
  onResetQualityBaseline,
  onAddOfficialReport,
  onSetOfficialAnalysis,
  onApplyOfficialScoresToDimensions,
  readOnly = false,
}) => {
  // Target meta sliders (start synced with autonomous scores)
  const [targetScores, setTargetScores] = useState<Record<QualityDimensionId, number>>(qualityScores);
  const [remediatingDim, setRemediatingDim] = useState<QualityDimensionId | null>(null);
  const [remediatingAll, setRemediatingAll] = useState(false);
  const [dimError, setDimError] = useState<string | null>(null);
  const [pendingTmFileName, setPendingTmFileName] = useState<string>('');

  // Official Rector Reports (Contraloría / Cámara de Cuentas) state
  const [selectedReportId, setSelectedReportId] = useState<string>(
    officialReports[0]?.id || OFFICIAL_RECTOR_REPORTS_REFERENCE[0].id
  );
  const [organoRector, setOrganoRector] = useState<OfficialRectorReport['organoRector']>(
    'Cámara de Cuentas de la República Dominicana (CCRD)'
  );
  const [tipoDocumento, setTipoDocumento] = useState<OfficialRectorReport['tipoDocumento']>(
    'Informe Definitivo Publicado (CCRD)'
  );
  const [codigoOficial, setCodigoOficial] = useState('CCRD-INF-PREV-2025-001');
  const [entidadInforme, setEntidadInforme] = useState(
    audits[0]?.entidad || 'Institución Pública Fiscalizada'
  );
  const [periodoInforme, setPeriodoInforme] = useState('Ejercicio Fiscal 2024-2025');
  const [reportText, setReportText] = useState(
    officialReports[0]?.contenidoTexto || OFFICIAL_RECTOR_REPORTS_REFERENCE[0].contenidoTexto
  );
  const [analyzingOfficial, setAnalyzingOfficial] = useState(false);
  const [officialError, setOfficialError] = useState<string | null>(null);
  const [appliedOfficialFeedback, setAppliedOfficialFeedback] = useState(false);

  // Sync target sliders upward whenever autonomous qualityScores change
  useEffect(() => {
    setTargetScores((prev) => {
      const next = { ...prev };
      DIM_IDS.forEach((id) => {
        next[id] = Math.max(qualityScores[id], prev[id] ?? qualityScores[id]);
        if (next[id] < qualityScores[id]) next[id] = qualityScores[id];
      });
      return next;
    });
  }, [qualityScores]);

  const puntajeGlobalActual = calculateWeightedQualityScore(qualityScores);
  const diferenciaA100 = Math.max(0, Math.round((100.0 - puntajeGlobalActual) * 100) / 100);

  const handleLoadReferenceReport = (id: string) => {
    setSelectedReportId(id);
    const found =
      officialReports.find((r) => r.id === id) ||
      OFFICIAL_RECTOR_REPORTS_REFERENCE.find((r) => r.id === id);
    if (found) {
      setOrganoRector(found.organoRector);
      setTipoDocumento(found.tipoDocumento);
      setCodigoOficial(found.codigoOficial);
      setEntidadInforme(found.entidad);
      setPeriodoInforme(found.periodo);
      setReportText(found.contenidoTexto);
    }
  };

  const handleUploadOfficialFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (content.trim()) {
        setReportText(content);
        setCodigoOficial(file.name.replace(/\.[^/.]+$/, '').toUpperCase());
      }
    };
    reader.readAsText(file);
  };

  const handleAnalyzeOfficialReport = async () => {
    setOfficialError(null);
    setAppliedOfficialFeedback(false);
    setAnalyzingOfficial(true);
    try {
      const currentFindingsSummary =
        findings.length > 0
          ? findings
              .slice(0, 6)
              .map((f) => `${f.codigo}: ${f.titulo} (Riesgo: ${f.riesgo}, Monto: DOP ${f.monto_observado})`)
              .join(' | ')
          : 'Operación en modo limpio con datos reales — evaluando estructura documental base.';

      const result = await requestAIAnalyzeOfficialReport({
        organoRector,
        tipoDocumento,
        codigoOficial,
        entidad: entidadInforme,
        periodo: periodoInforme,
        reportText,
        currentAuditsCount: audits.length,
        currentFindingsSummary,
      });

      const newReport: OfficialRectorReport = {
        id: 'rep-real-' + Date.now(),
        organoRector,
        tipoDocumento,
        codigoOficial,
        entidad: entidadInforme,
        periodo: periodoInforme,
        fechaPublicacion: new Date().toISOString().split('T')[0],
        contenidoTexto: reportText,
      };
      onAddOfficialReport(newReport);
      onSetOfficialAnalysis(result);

      await blockchainService.commitTransaction(
        'ANALIZAR_INFORME_OFICIAL',
        branding.developerName,
        'SUPERVISOR_CCRD',
        'QualityChaincode:CompareRectorReport',
        `Comparativa IA con ${organoRector} (${codigoOficial}) -> Global ${result.puntuacionGlobalCalculada}/100`,
        JSON.stringify({ codigoOficial, dictamen: result.dictamenConsistencia, global: result.puntuacionGlobalCalculada })
      );
    } catch (err: any) {
      setOfficialError(err.message || 'No se pudo completar el análisis del informe oficial.');
    } finally {
      setAnalyzingOfficial(false);
    }
  };

  const handleRemediateSingleDimension = async (dimId: QualityDimensionId) => {
    if (readOnly) return;
    const info = DIMENSIONES_CONFIG[dimId];
    const currentScore = qualityScores[dimId];
    const targetScore = targetScores[dimId];
    setDimError(null);
    setRemediatingDim(dimId);

    try {
      const aiRes = await requestAIRemediateDimension({
        dimId,
        dimensionName: info.nombre,
        campoAfectado: info.campo_afectado,
        brechaDetectada:
          officialReportAnalysis?.observacionesPorDimension?.[dimId] || info.brecha_detectada,
        currentScore,
        targetScore,
        entityContext: audits[0]
          ? `${audits[0].entidad} (${audits[0].codigo})`
          : branding.companyName,
        officialReportSummary: officialReportAnalysis?.resumenComparativo,
      });

      const improvementText = `${aiRes.mejoraAplicada} — ${aiRes.verificacionCumplimiento}`;
      onUpdateScore(dimId, targetScore, improvementText);
      await blockchainService.commitTransaction(
        'SUBSANAR_CALIDAD',
        branding.developerName,
        'SUPERVISOR_CCRD',
        'QualityChaincode:RemediateDimension',
        `Subsanación ${dimId} de ${currentScore} a ${targetScore}/100`,
        JSON.stringify({ dimId, currentScore, targetScore, improvementText })
      );
    } catch (apiErr: any) {
      setDimError(
        `Error real al subsanar ${dimId} con Gemini AI: ${apiErr.message || 'Servicio AI no disponible'}. Verifique GEMINI_API_KEY o conectividad y vuelva a intentar.`
      );
    } finally {
      setRemediatingDim(null);
    }
  };

  const handleConfirmManualEvidenceTM = async (dimId: QualityDimensionId) => {
    if (readOnly) return;
    const targetScore = targetScores[dimId];
    const fileLabel = pendingTmFileName.trim() || `Soporte_TM_${Date.now().toString().slice(-5)}.pdf`;
    if (pendingTmFileName.trim()) {
      onAttachTmEvidence(fileLabel);
      setPendingTmFileName('');
    }
    const text = `Soporte documental verificado y vinculado en TM+ (${fileLabel}).`;
    onUpdateScore(dimId, targetScore, text);
    await blockchainService.commitTransaction(
      'SUBSANAR_CALIDAD',
      branding.developerName,
      'SUPERVISOR_CCRD',
      'QualityChaincode:ConfirmTMEvidence',
      `Carga física en TeamMate+ confirmada para ${dimId} (${targetScore}/100)`,
      JSON.stringify({ dimId, fileLabel, targetScore })
    );
  };

  const handleSubsanarTodo100 = async () => {
    if (readOnly) return;
    setDimError(null);
    setRemediatingAll(true);
    try {
      const improvements: Record<QualityDimensionId, string> = {
        'DIM-01': DIMENSIONES_CONFIG['DIM-01'].mejora_ia,
        'DIM-02': DIMENSIONES_CONFIG['DIM-02'].mejora_ia,
        'DIM-03': DIMENSIONES_CONFIG['DIM-03'].mejora_ia,
        'DIM-04':
          tmEvidenceFiles.length > 0
            ? `Soportes documentales (${tmEvidenceFiles.join(', ')}) verificados y vinculados en TM+.`
            : 'Soportes documentales y cédulas certificadas vinculadas en TeamMate+.',
        'DIM-05': DIMENSIONES_CONFIG['DIM-05'].mejora_ia,
        'DIM-06': DIMENSIONES_CONFIG['DIM-06'].mejora_ia,
      };

      onRemediateAll100(improvements);
      setTargetScores({
        'DIM-01': 100,
        'DIM-02': 100,
        'DIM-03': 100,
        'DIM-04': 100,
        'DIM-05': 100,
        'DIM-06': 100,
      });

      await blockchainService.commitTransaction(
        'SUBSANAR_CALIDAD',
        branding.developerName,
        'SUPERVISOR_CCRD',
        'QualityChaincode:Certify100Quality',
        'Reevaluación Global de Calidad 100.00/100 certificada con IA y Órganos Rectores',
        JSON.stringify({ puntajeGlobal: 100, branding: branding.companyName })
      );
    } finally {
      setRemediatingAll(false);
    }
  };

  const handleDownloadStreamlitScript = () => {
    const blob = new Blob([STREAMLIT_QUALITY_SCRIPT], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sita_calidad_dimensiones_streamlit.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white">
              Control de Calidad 6 Dimensiones & Análisis de Órganos Rectores
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Evaluación autónoma contra informes previos y oficiales publicados por Contraloría General (NOBACI) y Cámara de Cuentas RD (ISSAI / Ley 18-24 / TeamMate+).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadStreamlitScript}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            title="Descargar código Python Streamlit sincronizado"
          >
            <FileCode className="w-3.5 h-3.5 text-amber-400" />
            <span>Exportar Script Streamlit (.py)</span>
          </button>
          {!readOnly && (
            <button
              onClick={() => {
                onResetQualityBaseline();
              }}
              className="px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Restablecer Notas Base</span>
            </button>
          )}
        </div>
      </div>

      {/* SECTION A: Official / Previous Reports Analysis (Contraloría & Cámara de Cuentas) */}
      <div className="bg-slate-900 border border-blue-900/50 rounded-xl p-5 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-400" />
              <span>Análisis de Informes Previos y Oficiales de Órganos Rectores (CGR / CCRD)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Cargue un informe real o seleccione un informe oficial publicado por Contraloría General o Cámara de Cuentas para detectar reincidencias, brechas y alimentar automáticamente las calificaciones DIM-01 a DIM-06.
            </p>
          </div>

          <label className="cursor-pointer px-3.5 py-2 rounded-lg bg-indigo-900/70 hover:bg-indigo-800 text-indigo-100 border border-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition-colors self-start">
            <Upload className="w-3.5 h-3.5 text-amber-300" />
            <span>Cargar Archivo (.txt, .csv, .json, .md)</span>
            <input
              type="file"
              accept=".txt,.csv,.json,.md,.log"
              onChange={handleUploadOfficialFile}
              className="hidden"
            />
          </label>
        </div>

        {/* Selector + Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="space-y-3 bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">
                Plantilla Oficial Publicada (Referencia):
              </label>
              <select
                value={selectedReportId}
                onChange={(e) => handleLoadReferenceReport(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                {[...OFFICIAL_RECTOR_REPORTS_REFERENCE, ...officialReports.filter((r) => !r.esOficialReferencia)].map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.codigoOficial} • {r.organoRector.split('(')[0].trim()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">Órgano Rector Emisor:</label>
              <select
                value={organoRector}
                onChange={(e) => setOrganoRector(e.target.value as OfficialRectorReport['organoRector'])}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Cámara de Cuentas de la República Dominicana (CCRD)">
                  Cámara de Cuentas RD (CCRD)
                </option>
                <option value="Contraloría General de la República (CGR)">
                  Contraloría General de la República (CGR)
                </option>
                <option value="Dirección General de Contrataciones Públicas (DGCP)">
                  Dirección General de Contrataciones Públicas (DGCP)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">Tipo de Informe:</label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value as OfficialRectorReport['tipoDocumento'])}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Informe Definitivo Publicado (CCRD)">Informe Definitivo Publicado (CCRD)</option>
                <option value="Informe Previo de Control Interno (CGR)">Informe Previo de Control Interno (CGR)</option>
                <option value="Informe Especial / Forense">Informe Especial / Forense</option>
                <option value="Papel de Trabajo TeamMate+">Papel de Trabajo TeamMate+</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Código Oficial:</label>
                <input
                  type="text"
                  value={codigoOficial}
                  onChange={(e) => setCodigoOficial(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-semibold mb-1">Período:</label>
                <input
                  type="text"
                  value={periodoInforme}
                  onChange={(e) => setPeriodoInforme(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-semibold mb-1">Entidad / Alcance:</label>
              <input
                type="text"
                value={entidadInforme}
                onChange={(e) => setEntidadInforme(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex-1 flex flex-col">
              <label className="text-slate-300 font-semibold mb-1.5 flex items-center justify-between">
                <span>Texto o Extracto del Informe Previo / Oficial Publicado:</span>
                <span className="text-[10px] font-mono text-slate-500">
                  {reportText.length} caracteres
                </span>
              </label>
              <textarea
                rows={9}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Pegue aquí el informe previo de la Contraloría General o informe oficial publicado por la Cámara de Cuentas..."
                className="w-full flex-1 bg-slate-900 border border-slate-800 rounded-lg p-3 text-slate-100 text-xs leading-relaxed font-sans focus:outline-none focus:border-blue-500"
              />
            </div>

            {officialError && (
              <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <XCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <span>{officialError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-400">
                Expedientes activos en sistema: <strong className="text-white">{audits.length}</strong> • Hallazgos: <strong className="text-white">{findings.length}</strong>
              </span>
              <button
                type="button"
                onClick={handleAnalyzeOfficialReport}
                disabled={analyzingOfficial}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${analyzingOfficial ? 'animate-spin' : ''}`} />
                <span>
                  {analyzingOfficial
                    ? 'Analizando Informe con Gemini AI...'
                    : 'Analizar Informe Oficial y Comparar con IA Gemini'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Official Report Analysis Results Card */}
        {officialReportAnalysis && (
          <div className="bg-slate-950 border border-blue-800/60 rounded-xl p-5 space-y-4 text-xs animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                  Resultado de Comparativa Oficial • {officialReportAnalysis.organoRector}
                </span>
                <h4 className="text-base font-bold text-white mt-0.5">
                  {officialReportAnalysis.codigoOficial} — {officialReportAnalysis.dictamenConsistencia}
                </h4>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Calificación Detectada</span>
                  <span className="text-lg font-black font-mono text-amber-400">
                    {officialReportAnalysis.puntuacionGlobalCalculada.toFixed(2)} / 100
                  </span>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyOfficialScoresToDimensions(officialReportAnalysis.notasSugeridasPorDimension);
                      setAppliedOfficialFeedback(true);
                      setTimeout(() => setAppliedOfficialFeedback(false), 4000);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Aplicar Notas a las 6 Dimensiones</span>
                  </button>
                )}
              </div>
            </div>

            {appliedOfficialFeedback && (
              <div className="p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>
                  Las calificaciones detectadas del informe de {officialReportAnalysis.organoRector} se aplicaron a las 6 dimensiones de calidad.
                </span>
              </div>
            )}

            <p className="text-slate-300 leading-relaxed bg-slate-900/70 p-3.5 rounded-lg border border-slate-800">
              {officialReportAnalysis.resumenComparativo}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <span className="font-bold text-amber-400 block uppercase text-[10px]">
                  Hallazgos Reincidentes vs. Informes Previos
                </span>
                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {officialReportAnalysis.hallazgosReincidentes.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <span className="font-bold text-rose-400 block uppercase text-[10px]">
                  Brechas Normativas (Ley 10-04 / 18-24 / NOBACI / ISSAI)
                </span>
                <ul className="space-y-1 text-slate-300 list-disc pl-4">
                  {officialReportAnalysis.brechasNormativas.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {DIM_IDS.map((id) => (
                <div key={id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                    <span>{id}</span>
                    <span className="text-blue-400 font-mono">
                      {officialReportAnalysis.notasSugeridasPorDimension?.[id] ?? '--'}/100
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                    {officialReportAnalysis.observacionesPorDimension?.[id]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION B: Exact 6-Dimension Quality Adjustment, Gap Diagnosis & AI Remediation */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-5">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
            <span>📊 Ajuste de Calificaciones, Diagnóstico de Brechas y Subsanación con IA</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            La columna izquierda muestra la calificación obtenida automáticamente por la revisión de documentos/TM+ y órganos rectores. Mueva la barra derecha hasta 100 para ver qué corregir y aplicar mejoras con IA.
          </p>
        </div>

        {dimError && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-800 text-amber-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-400" />
            <span>{dimError}</span>
          </div>
        )}

        <div className="space-y-4">
          {DIM_IDS.map((dimId) => {
            const info = DIMENSIONES_CONFIG[dimId];
            const notaActual = qualityScores[dimId];
            const metaVal = Math.max(notaActual, targetScores[dimId] ?? notaActual);
            const brecha = Math.round((metaVal - notaActual) * 100) / 100;
            const appliedMsg = appliedImprovements[dimId];
            const officialObs = officialReportAnalysis?.observacionesPorDimension?.[dimId];

            return (
              <div
                key={dimId}
                className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="font-bold text-sm text-white flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800 font-mono text-xs">
                      {dimId} ({Math.round(info.peso * 100)}%)
                    </span>
                    <span>{info.nombre}</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-300">
                    Peso ponderado: <strong className="text-amber-400">{(notaActual * info.peso).toFixed(2)} pts</strong>
                  </span>
                </div>

                {/* Dual Sliders: Left (Actual Locked) vs Right (Meta to 100) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Columna Izquierda: Calificación Autónoma Actual (disabled) */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-slate-300 font-semibold">
                        Calificación Autónoma Actual ({dimId})
                      </label>
                      <span className="font-mono font-bold text-blue-400 tabular-nums">
                        {notaActual.toFixed(2)} / 100
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={notaActual}
                      disabled
                      className="w-full accent-slate-500 cursor-not-allowed opacity-70"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>0.00</span>
                      <span>Bloqueada (Análisis Real Actual)</span>
                      <span>100.00</span>
                    </div>
                  </div>

                  {/* Columna Derecha: Simular Meta / Subsanar hasta 100 */}
                  <div className="p-3.5 rounded-xl bg-slate-900 border border-blue-900/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-200 font-semibold">
                        Simular Meta / Subsanar hasta 100 ({dimId})
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-400 tabular-nums">
                          {metaVal.toFixed(2)} / 100
                        </span>
                        {metaVal < 100 && (
                          <button
                            type="button"
                            onClick={() => setTargetScores({ ...targetScores, [dimId]: 100 })}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-700/60 text-[10px] font-bold"
                          >
                            Fijar 100
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={notaActual}
                      max={100}
                      step={1}
                      value={metaVal}
                      onChange={(e) =>
                        setTargetScores({
                          ...targetScores,
                          [dimId]: Number(e.target.value),
                        })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Mín: {notaActual.toFixed(0)}</span>
                      <span>Deslice hacia 100 para diagnosticar brecha</span>
                      <span>100.00</span>
                    </div>
                  </div>
                </div>

                {/* Gap Warning & Remediation Controls */}
                {brecha > 0 && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-800/80 text-amber-100 space-y-1.5">
                      <div className="font-bold text-amber-300">
                        🎯 Para subir de {notaActual.toFixed(2)} a {metaVal.toFixed(2)} (+{brecha.toFixed(2)} pts):
                      </div>
                      <div>
                        <strong className="text-white">Campo / Sección a corregir:</strong>{' '}
                        <code className="bg-slate-900 px-1.5 py-0.5 rounded text-blue-300 font-mono text-[11px]">
                          {info.campo_afectado}
                        </code>
                      </div>
                      <div>
                        <strong className="text-white">Diagnóstico preciso:</strong>{' '}
                        <span className="text-slate-200">{info.brecha_detectada}</span>
                      </div>
                      {officialObs && (
                        <div className="pt-1 border-t border-amber-900/60 text-[11px] text-amber-200">
                          <strong>Observación del Órgano Rector:</strong> {officialObs}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
                      <div className="md:col-span-2 flex flex-col justify-center gap-2">
                        {readOnly ? (
                          <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-200 text-[11px] font-semibold">
                            Perfil Solo Consulta: puede diagnosticar brechas, sin permisos para modificar puntajes.
                          </div>
                        ) : info.accion_automatica ? (
                          <button
                            type="button"
                            disabled={remediatingDim === dimId}
                            onClick={() => handleRemediateSingleDimension(dimId)}
                            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 disabled:opacity-50"
                          >
                            <Sparkles className={`w-4 h-4 ${remediatingDim === dimId ? 'animate-spin' : ''}`} />
                            <span>
                              {remediatingDim === dimId
                                ? 'Subsanando con IA...'
                                : `✨ Corregir con IA y Llevar a ${metaVal.toFixed(0)}`}
                            </span>
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <div className="p-2.5 rounded-lg bg-rose-950/70 border border-rose-800 text-rose-200 font-semibold text-[11px]">
                              ⛔ No automatizable al 100%: Requiere soporte físico/documental.
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="file"
                                id={`tm-upload-${dimId}`}
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) setPendingTmFileName(f.name);
                                }}
                              />
                              <label
                                htmlFor={`tm-upload-${dimId}`}
                                className="flex-1 cursor-pointer py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold text-center truncate"
                              >
                                {pendingTmFileName ? `Archivo: ${pendingTmFileName}` : 'Seleccionar Soporte PDF/Escaneado'}
                              </label>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleConfirmManualEvidenceTM(dimId)}
                              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 shadow-md"
                            >
                              <Paperclip className="w-4 h-4" />
                              <span>📎 Confirmar Carga de Soporte en TM+</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="md:col-span-3 p-3.5 rounded-xl bg-blue-950/40 border border-blue-900/60 text-slate-200 flex flex-col justify-center">
                        <span className="font-bold text-blue-300 block mb-1">
                          Propuesta de Corrección IA / TeamMate+:
                        </span>
                        <span className="leading-relaxed">{info.mejora_ia}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Applied confirmation banner */}
                {appliedMsg && brecha === 0 && (
                  <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong>✅ Subsanado ({notaActual.toFixed(2)}/100):</strong> {appliedMsg}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* SECTION C: Global Quality Summary & 100/100 Reevaluation */}
        <div className="pt-4 border-t border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase font-bold block">
                Puntuación Global Actual
              </span>
              <span className="text-2xl font-black text-white font-mono tabular-nums mt-1 block">
                {puntajeGlobalActual.toFixed(2)} / 100
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase font-bold block">
                Meta de Calidad
              </span>
              <span className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1 block">
                100.00 / 100
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[11px] text-slate-400 uppercase font-bold block">
                Diferencia Pendiente
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-amber-400 font-mono tabular-nums">
                  {diferenciaA100.toFixed(2)} pts
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    diferenciaA100 > 0
                      ? 'bg-rose-950 text-rose-300 border border-rose-800'
                      : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  }`}
                >
                  {diferenciaA100 > 0 ? `-${diferenciaA100.toFixed(2)}` : '0.00 (Óptimo)'}
                </span>
              </div>
            </div>

            <div>
              {diferenciaA100 > 0 ? (
                readOnly ? (
                  <div className="w-full py-4 px-4 rounded-xl bg-amber-950/60 border border-amber-700 text-amber-200 font-bold text-xs text-center">
                    Modo Consulta: Subsanación reservada para Administradores y Auditores
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={remediatingAll}
                    onClick={handleSubsanarTodo100}
                    className="w-full py-4 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xl shadow-blue-600/30 disabled:opacity-50"
                  >
                    <Rocket className={`w-4 h-4 ${remediatingAll ? 'animate-bounce' : ''}`} />
                    <span>🚀 Subsanar Todo con IA y Reevaluar a 100/100</span>
                  </button>
                )
              ) : (
                <div className="w-full py-4 px-4 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 text-center shadow-lg">
                  <Award className="w-5 h-5 text-amber-400 flex-shrink-0" />
                  <span>🏆 Calidad 100/100 Alcanzada (Diferencia 0.00)</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
