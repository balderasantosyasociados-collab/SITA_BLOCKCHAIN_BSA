import React, { useMemo, useState } from 'react';
import {
  Compass,
  GitBranch,
  Database,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  FileSpreadsheet,
  CheckCircle2,
  Plus,
  Pencil,
  Trash2,
  Save,
  RefreshCw,
  ArrowRight,
  Sparkles,
  Search,
  ShieldCheck,
  Clock,
  Layers,
  X,
  Check,
  Eye,
} from 'lucide-react';
import {
  AnomalyFinding,
  AuditRecord,
  AuditReply,
  BrandingConfig,
  DigitalEvidence,
  FindingRecord,
  OperationFlowStage,
  OperationHistoryRecord,
  QualityDimensionId,
  SupportedCurrency,
  SystemReportCategory,
  UserProfile,
} from '../types';
import { formatCurrency } from '../services/i18n';
import { ACADEMY_LESSONS, ACADEMY_MODULES } from '../services/academyData';
import {
  DIMENSIONES_CONFIG,
  calculateWeightedQualityScore,
} from '../services/qualityDimensionsData';

interface GuideAndOperationsViewProps {
  branding: BrandingConfig;
  currentUser: UserProfile;
  currency: SupportedCurrency;
  audits: AuditRecord[];
  findings: FindingRecord[];
  evidences: DigitalEvidence[];
  replies: AuditReply[];
  qualityScores: Record<QualityDimensionId, number>;
  completedLessons: string[];
  quizScores: Record<string, boolean>;
  operationHistory: OperationHistoryRecord[];
  detectedAnomalies: AnomalyFinding[];
  lastDbSavedAt: string | null;
  dbSyncLoading: boolean;
  dbStatusMessage: string | null;
  onAddHistory: (record: OperationHistoryRecord) => Promise<void>;
  onUpdateHistory: (record: OperationHistoryRecord) => Promise<void>;
  onDeleteHistory: (id: string) => Promise<void>;
  onSyncHistoryToDb: () => Promise<void>;
  onReloadHistoryFromDb: () => Promise<void>;
  onUpdateAnomalies: (anomalies: AnomalyFinding[]) => void;
  onRunAIDetectAnomalies: () => Promise<AnomalyFinding[]>;
  onNavigateTab: (tab: string) => void;
  onOpenReportCategory: (category: SystemReportCategory) => void;
  readOnly?: boolean;
}

type GuideSection = 'guide' | 'flow' | 'history' | 'manual' | 'academy_reports';

const FLOW_STAGES: Array<{
  stage: OperationFlowStage;
  tab: string;
  titulo: string;
  descripcion: string;
}> = [
  {
    stage: '01. Apertura',
    tab: 'audits',
    titulo: 'Apertura de Auditoría',
    descripcion: 'Registro del expediente oficial y bloque génesis en Hyperledger Fabric.',
  },
  {
    stage: '02. Hallazgos e Evidencias',
    tab: 'findings',
    titulo: 'Hallazgos ISSAI & Custodia',
    descripcion: 'Redacción asistida por IA (Condición, Criterio, Causa, Efecto) y sellado SHA-256.',
  },
  {
    stage: '03. Réplicas Entidad',
    tab: 'entity',
    titulo: 'Descargos Entidad Auditada',
    descripcion: 'Radicación de réplicas jurídicas y documentos probatorios dentro de plazo legal.',
  },
  {
    stage: '04. Dictamen y Firmas PKI',
    tab: 'supervisor',
    titulo: 'Dictamen IA & Firmas X.509',
    descripcion: 'Cotejo automático de réplicas y firma en 4 niveles hasta aprobación del Pleno.',
  },
  {
    stage: '05. Calidad 6D y Órganos Rectores',
    tab: 'quality',
    titulo: 'Calidad 6D & Órganos Rectores',
    descripcion: 'Evaluación ponderada (DIM-01..DIM-06) y comparativa CGR / CCRD / TeamMate+.',
  },
  {
    stage: '06. Academia 100/100',
    tab: 'academy',
    titulo: 'Academia Gobiernos 100/100',
    descripcion: 'Capacitación certificada en DLT, IA, Gobernanza y Casos Sectoriales (11 clases).',
  },
  {
    stage: '07. Reportes y Publicación',
    tab: 'reports',
    titulo: 'Reportes, ZIP & Portal Ley 200-04',
    descripcion: 'Emisión PDF/Excel de informes oficiales y publicación verificable ciudadana.',
  },
];

const MODULE_OPTIONS = [
  'Dashboard Ejecutivo',
  'Portal Auditor',
  'Hallazgos ISSAI & IA',
  'Calidad 6D & Órganos Rectores',
  'Portal Entidad Auditada',
  'Control Calidad & Firmas PKI',
  'Academia Gobiernos',
  'Informes PDF & Excel',
  'Nodos Hyperledger & Hash',
  'Acceso, Errores & GitHub',
  'Guía 0-100 & Histórico',
];

export const GuideAndOperationsView: React.FC<GuideAndOperationsViewProps> = ({
  branding,
  currentUser,
  currency,
  audits,
  findings,
  evidences,
  replies,
  qualityScores,
  completedLessons,
  quizScores,
  operationHistory,
  detectedAnomalies,
  lastDbSavedAt,
  dbSyncLoading,
  dbStatusMessage,
  onAddHistory,
  onUpdateHistory,
  onDeleteHistory,
  onSyncHistoryToDb,
  onReloadHistoryFromDb,
  onUpdateAnomalies,
  onRunAIDetectAnomalies,
  onNavigateTab,
  onOpenReportCategory,
  readOnly = false,
}) => {
  const [activeSection, setActiveSection] = useState<GuideSection>('guide');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newAccion, setNewAccion] = useState('');
  const [newEntidad, setNewEntidad] = useState('');
  const [newModulo, setNewModulo] = useState('Portal Auditor');
  const [newEtapa, setNewEtapa] = useState<OperationFlowStage>('01. Apertura');
  const [newMonto, setNewMonto] = useState('0');
  const [newProgreso, setNewProgreso] = useState('100');
  const [newEstado, setNewEstado] = useState<OperationHistoryRecord['estado']>('Completada');
  const [newNotas, setNewNotas] = useState('');

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<OperationHistoryRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Anomaly scanner state
  const [aiScanLoading, setAiScanLoading] = useState(false);
  const [aiScanError, setAiScanError] = useState<string | null>(null);
  const [anomalySeverityFilter, setAnomalySeverityFilter] = useState<string>('ALL');

  const qualityGlobal = calculateWeightedQualityScore(qualityScores);
  const academyPassedCount = ACADEMY_LESSONS.filter((l) => quizScores[l.id]).length;
  const academyPct = Math.round((completedLessons.length / ACADEMY_LESSONS.length) * 100);
  const signedFullCount = audits.filter(
    (a) => a.firmas.auditor && a.firmas.supervisor && a.firmas.director && a.firmas.pleno
  ).length;
  const unsavedDbCount = operationHistory.filter((h) => !h.guardadoEnDb).length;

  // Compute deterministic live anomalies from actual app state
  const deterministicAnomalies = useMemo<AnomalyFinding[]>(() => {
    const found: AnomalyFinding[] = [];
    const now = new Date().toLocaleString('es-DO');

    // 1. Findings without supporting digital evidence
    findings.forEach((f) => {
      const linkedEvidence = evidences.filter((e) => e.hallazgo_id === f.id).length;
      if (f.evidencias_count === 0 && linkedEvidence === 0) {
        found.push({
          id: `det-evi-${f.id}`,
          codigo: `ANOM-EVI-${f.codigo}`,
          severidad: f.riesgo === 'Crítico' || f.monto_observado > 10000000 ? 'Crítica' : 'Alta',
          origen: 'Reglas Determinísticas',
          moduloDestino: 'findings',
          titulo: `Hallazgo ${f.codigo} sin custodia digital de evidencia`,
          descripcion: `El hallazgo "${f.titulo}" registra ${formatCurrency(f.monto_observado, currency)} observados pero no posee evidencias SHA-256 adjuntas.`,
          impacto: 'Vulnerabilidad probatoria bajo ISSAI 200 y riesgo de nulidad ante descargos.',
          recomendacionCorreccion: 'Adjuntar comprobantes o actas digitales con sello RFC 3161 en Hallazgos ISSAI.',
          referenciaId: f.id,
          resuelta: false,
          detectadaEn: now,
        });
      }
      if (!f.replica_registrada && f.estado === 'En Réplica') {
        found.push({
          id: `det-rep-${f.id}`,
          codigo: `ANOM-REP-${f.codigo}`,
          severidad: 'Alta',
          origen: 'Reglas Determinísticas',
          moduloDestino: 'entity',
          titulo: `Hallazgo ${f.codigo} en fase de réplica sin descargo radicado`,
          descripcion: `Se encuentra en estado "En Réplica" (${formatCurrency(f.monto_observado, currency)}) sin respuesta formal registrada de la entidad.`,
          impacto: 'Retraso en el cierre del ciclo contradictorio exigido por la Ley 10-04.',
          recomendacionCorreccion: 'Radicar descargo institucional en Portal Entidad Auditada o documentar vencimiento de plazo.',
          referenciaId: f.id,
          resuelta: false,
          detectadaEn: now,
        });
      }
    });

    // 2. Audits in Pleno approval missing signatures
    audits.forEach((a) => {
      if (
        a.estado === 'En Aprobación Pleno' &&
        (!a.firmas.auditor || !a.firmas.supervisor || !a.firmas.director || !a.firmas.pleno)
      ) {
        const missing: string[] = [];
        if (!a.firmas.auditor) missing.push('Auditor');
        if (!a.firmas.supervisor) missing.push('Supervisor');
        if (!a.firmas.director) missing.push('Director');
        if (!a.firmas.pleno) missing.push('Pleno');
        found.push({
          id: `det-pki-${a.id}`,
          codigo: `ANOM-PKI-${a.siglas}`,
          severidad: 'Crítica',
          origen: 'Reglas Determinísticas',
          moduloDestino: 'supervisor',
          titulo: `Expediente ${a.codigo} pendiente de firmas PKI X.509 (${missing.join(', ')})`,
          descripcion: `La auditoría a ${a.entidad} está en aprobación de Pleno pero faltan firmas digitales obligatorias.`,
          impacto: 'Impide la publicación definitiva e inmutable bajo Ley 126-02 y Ley 200-04.',
          recomendacionCorreccion: 'Completar el flujo de firmas electrónicas en Control Calidad & Firmas PKI.',
          referenciaId: a.id,
          resuelta: false,
          detectadaEn: now,
        });
      }
    });

    // 3. Pending entity replies awaiting supervisor AI verdict
    replies.forEach((r) => {
      if (r.dictamen_supervisor === 'Pendiente de Evaluación') {
        found.push({
          id: `det-sup-${r.id}`,
          codigo: `ANOM-DICT-${r.id.slice(-4).toUpperCase()}`,
          severidad: 'Alta',
          origen: 'Reglas Determinísticas',
          moduloDestino: 'supervisor',
          titulo: `Réplica de ${r.entidad_nombre} sin dictamen del supervisor`,
          descripcion: 'Existe un descargo radicado pendiente de análisis comparativo frente al criterio del hallazgo.',
          impacto: 'Bloquea la actualización del monto observado y la emisión del informe definitivo.',
          recomendacionCorreccion: 'Ejecutar análisis con Gemini AI en Control Calidad & Firmas PKI.',
          referenciaId: r.id,
          resuelta: false,
          detectadaEn: now,
        });
      }
    });

    // 4. Quality 6D < 100
    if (qualityGlobal < 100) {
      const laggingDims = (Object.keys(DIMENSIONES_CONFIG) as QualityDimensionId[]).filter(
        (d) => (qualityScores[d] || 0) < 95
      );
      found.push({
        id: 'det-qual-6d',
        codigo: 'ANOM-CAL-6D',
        severidad: qualityGlobal < 80 ? 'Alta' : 'Media',
        origen: 'Reglas Determinísticas',
        moduloDestino: 'quality',
        titulo: `Índice de Calidad 6D en ${qualityGlobal.toFixed(1)}/100 (meta institucional: 100/100)`,
        descripcion: `Dimensiones por debajo de 95/100: ${laggingDims.join(', ') || 'Ajuste fino pendiente'}.`,
        impacto: 'Brecha frente a parámetros de Contraloría General, CCRD y papeles TeamMate+.',
        recomendacionCorreccion: 'Aplicar subsanación técnica en Calidad 6D & Órganos Rectores.',
        resuelta: false,
        detectadaEn: now,
      });
    }

    // 5. Academy < 100%
    if (completedLessons.length < ACADEMY_LESSONS.length) {
      found.push({
        id: 'det-acad-100',
        codigo: 'ANOM-ACAD-100',
        severidad: 'Media',
        origen: 'Reglas Determinísticas',
        moduloDestino: 'academy',
        titulo: `Academia Blockchain para Gobiernos incompleta (${completedLessons.length}/${ACADEMY_LESSONS.length} clases)`,
        descripcion: 'Faltan lecciones por completar en Módulo 1 o Módulo 2 para alcanzar certificación 100/100.',
        impacto: 'Certificación institucional en gobernanza DLT e IA aún pendiente de emisión.',
        recomendacionCorreccion: 'Completar las 11 clases y emitir certificado blockchain en Academia Gobiernos.',
        resuelta: false,
        detectadaEn: now,
      });
    }

    // 6. History records flagged or unsaved
    operationHistory.forEach((h) => {
      if (h.estado === 'Anomalía Detectada') {
        found.push({
          id: `det-hist-${h.id}`,
          codigo: `ANOM-HIST-${h.codigoOperacion}`,
          severidad: 'Alta',
          origen: 'Reglas Determinísticas',
          moduloDestino: 'guide',
          titulo: `Operación ${h.codigoOperacion} marcada con anomalía: ${h.accion.slice(0, 65)}`,
          descripcion: h.notas || 'Registro histórico pendiente de corrección y validación.',
          impacto: 'Desviación en el flujo operativo continuo.',
          recomendacionCorreccion: 'Editar y corregir el registro o subsanar el módulo vinculado.',
          referenciaId: h.id,
          resuelta: false,
          detectadaEn: h.fechaHora,
        });
      }
    });

    return found;
  }, [
    audits,
    findings,
    evidences,
    replies,
    qualityGlobal,
    qualityScores,
    completedLessons.length,
    operationHistory,
    currency,
  ]);

  const combinedAnomalies = useMemo(() => {
    const resolvedMap = new Map(detectedAnomalies.map((a) => [a.id, a.resuelta]));
    const mergedDet = deterministicAnomalies.map((a) => ({
      ...a,
      resuelta: resolvedMap.get(a.id) ?? a.resuelta,
    }));
    const aiOnly = detectedAnomalies.filter((a) => a.origen === 'Motor Gemini AI');
    return [...aiOnly, ...mergedDet];
  }, [deterministicAnomalies, detectedAnomalies]);

  const activeCriticalOrHigh = combinedAnomalies.filter(
    (a) => !a.resuelta && (a.severidad === 'Crítica' || a.severidad === 'Alta')
  ).length;

  // Dynamic 0 -> 100 Journey Steps
  const guideMilestones = useMemo(() => {
    const steps = [
      {
        step: '01',
        titulo: 'Configurar Firma / Abrir Auditoría Inicial',
        peso: 15,
        completado: audits.length > 0,
        progresoLabel: `${audits.length} expediente(s) en sistema`,
        descripcion:
          'Personaliza la identidad institucional (Baldera Santos y Asociados o CCRD) y registra al menos una auditoría con bloque génesis en Hyperledger Fabric.',
        tab: 'audits',
        cta: 'Ir a Portal Auditor',
      },
      {
        step: '02',
        titulo: 'Formular Hallazgos ISSAI y Custodiar Evidencias SHA-256',
        peso: 15,
        completado: findings.length > 0 && evidences.length > 0,
        progresoLabel: `${findings.length} hallazgo(s) · ${evidences.length} evidencia(s)`,
        descripcion:
          'Estructura Condición, Criterio, Causa, Efecto y Recomendación asistido por Gemini AI y adjunta documentos con firma X.509 INDOTEL.',
        tab: 'findings',
        cta: 'Ir a Hallazgos ISSAI',
      },
      {
        step: '03',
        titulo: 'Radicar Réplica en el Portal Entidad Auditada',
        peso: 15,
        completado: replies.length > 0,
        progresoLabel: `${replies.length} réplica(s) radicada(s)`,
        descripcion:
          'Permite a la institución fiscalizada presentar descargos motivados y anexos probatorios con trazabilidad inmutable.',
        tab: 'entity',
        cta: 'Ir a Entidad Auditada',
      },
      {
        step: '04',
        titulo: 'Emitir Dictamen IA y Completar Firmas PKI (4 Niveles)',
        peso: 15,
        completado:
          replies.some((r) => r.dictamen_supervisor !== 'Pendiente de Evaluación') &&
          signedFullCount > 0,
        progresoLabel: `${signedFullCount}/${audits.length || 1} con 4 firmas PKI`,
        descripcion:
          'Compara la réplica contra el criterio legal del hallazgo usando Gemini AI y recaba las firmas de Auditor, Supervisor, Director y Pleno.',
        tab: 'supervisor',
        cta: 'Ir a Firmas PKI',
      },
      {
        step: '05',
        titulo: 'Alcanzar 100/100 en Control de Calidad 6D & Órganos Rectores',
        peso: 15,
        completado: qualityGlobal >= 99.5,
        progresoLabel: `Calidad actual: ${qualityGlobal.toFixed(1)}/100`,
        descripcion:
          'Coteja informes previos/oficiales de Contraloría y Cámara de Cuentas y subsana las 6 dimensiones hasta alcanzar excelencia normativa.',
        tab: 'quality',
        cta: 'Ir a Calidad 6D',
      },
      {
        step: '06',
        titulo: 'Completar Academia Blockchain para Gobiernos (11/11 Clases)',
        peso: 15,
        completado: completedLessons.length >= ACADEMY_LESSONS.length,
        progresoLabel: `${completedLessons.length}/${ACADEMY_LESSONS.length} clases (${academyPct}%)`,
        descripcion:
          'Domina los 2 módulos oficiales (6 clases Fundamentos DLT/IA + 5 clases Blockchain Sectorial) y emite el certificado blockchain 100/100.',
        tab: 'academy',
        cta: 'Ir a Academia 100/100',
      },
      {
        step: '07',
        titulo: 'Guardar Histórico en Base de Datos Online y Generar Reportes',
        peso: 10,
        completado: operationHistory.length > 0 && unsavedDbCount === 0,
        progresoLabel:
          unsavedDbCount === 0 && operationHistory.length > 0
            ? `${operationHistory.length} operaciones guardadas en BD`
            : `${unsavedDbCount} pendiente(s) de sincronizar`,
        descripcion:
          'Respalda el histórico editable en la base de datos del servidor, corrige anomalías detectadas y exporta los reportes PDF/Excel/ZIP.',
        tab: 'reports',
        cta: 'Generar Reportes',
      },
    ];
    return steps;
  }, [
    audits.length,
    findings.length,
    evidences.length,
    replies,
    signedFullCount,
    qualityGlobal,
    completedLessons.length,
    academyPct,
    operationHistory.length,
    unsavedDbCount,
  ]);

  const totalJourneyScore = useMemo(() => {
    return guideMilestones.reduce((acc, m) => acc + (m.completado ? m.peso : 0), 0);
  }, [guideMilestones]);

  const filteredHistory = useMemo(() => {
    return operationHistory.filter((item) => {
      const matchStage = stageFilter === 'ALL' || item.etapaFlujo === stageFilter;
      const matchStatus = statusFilter === 'ALL' || item.estado === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.codigoOperacion.toLowerCase().includes(q) ||
        item.accion.toLowerCase().includes(q) ||
        item.entidad.toLowerCase().includes(q) ||
        item.responsable.toLowerCase().includes(q) ||
        item.modulo.toLowerCase().includes(q);
      return matchStage && matchStatus && matchSearch;
    });
  }, [operationHistory, stageFilter, statusFilter, searchQuery]);

  const filteredAnomalies = useMemo(() => {
    return combinedAnomalies.filter((a) =>
      anomalySeverityFilter === 'ALL' ? true : a.severidad === anomalySeverityFilter
    );
  }, [combinedAnomalies, anomalySeverityFilter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || newAccion.trim().length < 3) return;
    const record: OperationHistoryRecord = {
      id: `op-hist-${Date.now()}`,
      codigoOperacion: `OP-${new Date().getFullYear()}-${String(operationHistory.length + 1).padStart(3, '0')}`,
      fechaHora: new Date().toLocaleString('es-DO'),
      modulo: newModulo,
      etapaFlujo: newEtapa,
      accion: newAccion.trim(),
      entidad: newEntidad.trim() || 'Cámara de Cuentas RD / Entidad Pública',
      responsable: currentUser.nombre,
      rol: currentUser.rol,
      montoInvolucrado: Math.max(0, Number(newMonto) || 0),
      puntajeProgreso: Math.min(100, Math.max(0, Number(newProgreso) || 0)),
      estado: newEstado,
      notas: newNotas.trim(),
      guardadoEnDb: false,
      hashOperacion: `pending-${Date.now()}`,
    };
    await onAddHistory(record);
    setNewAccion('');
    setNewEntidad('');
    setNewMonto('0');
    setNewNotas('');
    setShowCreateForm(false);
  };

  const handleStartEdit = (row: OperationHistoryRecord) => {
    if (readOnly) return;
    setEditingId(row.id);
    setEditDraft({ ...row });
  };

  const handleSaveEdit = async () => {
    if (!editDraft || readOnly) return;
    await onUpdateHistory({
      ...editDraft,
      ultimaEdicion: new Date().toLocaleString('es-DO'),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleRunAIScan = async () => {
    setAiScanLoading(true);
    setAiScanError(null);
    try {
      const aiFound = await onRunAIDetectAnomalies();
      const nonAiExisting = combinedAnomalies.filter((a) => a.origen !== 'Motor Gemini AI');
      onUpdateAnomalies([...aiFound, ...nonAiExisting]);
    } catch (err: any) {
      setAiScanError(err?.message || 'No se pudo completar el escaneo profundo con Gemini AI.');
    } finally {
      setAiScanLoading(false);
    }
  };

  const toggleAnomalyResolved = (id: string) => {
    if (readOnly) return;
    const existsInState = detectedAnomalies.some((a) => a.id === id);
    if (existsInState) {
      onUpdateAnomalies(
        detectedAnomalies.map((a) => (a.id === id ? { ...a, resuelta: !a.resuelta } : a))
      );
    } else {
      const det = deterministicAnomalies.find((a) => a.id === id);
      if (det) {
        onUpdateAnomalies([...detectedAnomalies, { ...det, resuelta: true }]);
      }
    }
  };

  const stageCounts: Record<OperationFlowStage, number> = {
    '01. Apertura': audits.length,
    '02. Hallazgos e Evidencias': findings.length + evidences.length,
    '03. Réplicas Entidad': replies.length,
    '04. Dictamen y Firmas PKI': signedFullCount,
    '05. Calidad 6D y Órganos Rectores': Math.round(qualityGlobal),
    '06. Academia 100/100': completedLessons.length,
    '07. Reportes y Publicación': operationHistory.length,
  };

  const mod1 = ACADEMY_MODULES[0];
  const mod2 = ACADEMY_MODULES[1];
  const mod1Lessons = ACADEMY_LESSONS.filter((l) => l.moduloId === 'mod-1');
  const mod2Lessons = ACADEMY_LESSONS.filter((l) => l.moduloId === 'mod-2');

  return (
    <div className="space-y-6">
      {/* Top Workspace Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>{branding.companyName}</span>
            <span>·</span>
            <span>Guía Dinámica 0→100</span>
            <span>·</span>
            <span>Base de Datos Histórica & Anomalías</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Centro de Orientación Operativa, Flujo en Vivo e Histórico Editable
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Orienta paso a paso desde 0 hasta 100%, muestra el flujo completo de auditoría, guarda y edita el histórico en base de datos en línea, detecta anomalías automáticamente e integra la Academia Blockchain para Gobiernos y todos los reportes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-right">
            <span className="text-[11px] text-slate-400 block">Progreso Global 0→100</span>
            <span className="text-xl font-bold font-mono tabular-nums text-emerald-400">
              {totalJourneyScore}/100
            </span>
          </div>
          <div className="bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-right">
            <span className="text-[11px] text-slate-400 block">Anomalías Activas</span>
            <span
              className={`text-xl font-bold font-mono tabular-nums ${
                activeCriticalOrHigh > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {combinedAnomalies.filter((a) => !a.resuelta).length}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800">
        {[
          { id: 'guide' as const, label: 'Guía Dinámica 0→100', icon: Compass },
          { id: 'flow' as const, label: 'Flujo de Operaciones', icon: GitBranch },
          { id: 'history' as const, label: 'Histórico BD & Anomalías', icon: Database },
          { id: 'manual' as const, label: 'Manual: Uso y Aportes', icon: BookOpen },
          { id: 'academy_reports' as const, label: 'Academia 100/100 & Reportes', icon: GraduationCap },
        ].map((sec) => {
          const Icon = sec.icon;
          const isAct = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isAct
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: GUÍA DINÁMICA 0 -> 100 */}
      {activeSection === 'guide' && (
        <div className="space-y-5">
          {/* Progress Meter Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Ruta Guiada de Implementación y Auditoría (0 a 100 puntos)
                </h3>
                <p className="text-xs text-slate-400">
                  Cada etapa verifica en tiempo real el estado del sistema, la base de datos y la capacitación institucional.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSection('history')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap"
                >
                  Revisar Anomalías ({combinedAnomalies.filter((a) => !a.resuelta).length})
                </button>
                <button
                  type="button"
                  onClick={() => onOpenReportCategory('ejecutivo_integral')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Emitir Reporte 0→100
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-400">Nivel de Completitud Operativa</span>
                <span className="font-bold text-white">{totalJourneyScore}% / 100%</span>
              </div>
              <div className="w-full h-3 bg-slate-950 border border-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-emerald-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${totalJourneyScore}%` }}
                />
              </div>
            </div>
          </div>

          {/* 7 Interactive Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guideMilestones.map((m) => (
              <div
                key={m.step}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                      <span className="font-bold text-blue-400">PASO {m.step}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">{m.peso} pts</span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold font-mono ${
                        m.completado ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {m.completado ? 'Completado' : 'Pendiente'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{m.titulo}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">{m.descripcion}</p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-slate-300">
                    {m.progresoLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(m.tab)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-700/50 text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <span>{m.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: FLUJO DE OPERACIONES EN VIVO */}
      {activeSection === 'flow' && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Flujo Visual de Operaciones End-to-End (SITA-BLOCKCHAIN)
                </h3>
                <p className="text-xs text-slate-400">
                  Haz clic en cualquier etapa del flujo para abrir su módulo o filtrar las operaciones históricas registradas.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                7 Etapas · Trazabilidad Hyperledger Fabric v2.5
              </span>
            </div>

            {/* Flow Diagram */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
              {FLOW_STAGES.map((st, idx) => {
                const count = stageCounts[st.stage];
                return (
                  <div
                    key={st.stage}
                    className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between gap-3 hover:border-blue-500/60 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-blue-400 font-bold">0{idx + 1}</span>
                        <span className="text-emerald-400 font-bold">
                          {st.stage === '05. Calidad 6D y Órganos Rectores'
                            ? `${count}/100`
                            : `${count} reg.`}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white leading-snug">{st.titulo}</h4>
                      <p className="text-[11px] text-slate-400 leading-snug">{st.descripcion}</p>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-900">
                      <button
                        type="button"
                        onClick={() => onNavigateTab(st.tab)}
                        className="w-full py-1.5 px-2 rounded bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white text-[11px] font-semibold transition-colors"
                      >
                        Abrir Módulo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStageFilter(st.stage);
                          setActiveSection('history');
                        }}
                        className="w-full py-1 px-2 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] font-medium border border-slate-800"
                      >
                        Ver en Histórico
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary Table of Cross-Stage Metrics */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h4 className="text-sm font-bold text-white mb-3">
              Matriz Resumen del Flujo Operativo Activo
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="py-2 pr-4">Etapa del Flujo</th>
                    <th className="py-2 px-4">Módulo Responsable</th>
                    <th className="py-2 px-4 text-right">Indicador Actual</th>
                    <th className="py-2 pl-4 text-right">Acción Directa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {FLOW_STAGES.map((st) => (
                    <tr key={st.stage} className="hover:bg-slate-950/60">
                      <td className="py-2.5 pr-4 font-semibold text-white">{st.stage}</td>
                      <td className="py-2.5 px-4 text-slate-300">{st.titulo}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-400 font-bold">
                        {stageCounts[st.stage]}
                        {st.stage === '05. Calidad 6D y Órganos Rectores' ? ' / 100' : ''}
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigateTab(st.tab)}
                          className="text-blue-400 hover:text-blue-300 font-semibold"
                        >
                          Ir al módulo →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: HISTÓRICO EN LÍNEA / BD (CRUD) & DETECTOR DE ANOMALÍAS */}
      {activeSection === 'history' && (
        <div className="space-y-6">
          {/* Persistence Control Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Histórico Operativo Editable · Base de Datos Online del Servidor
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                <span>Registros: {operationHistory.length}</span>
                <span>·</span>
                <span className={unsavedDbCount > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                  {unsavedDbCount > 0
                    ? `${unsavedDbCount} cambio(s) pendiente(s) de sincronizar`
                    : 'Sincronizado en línea con BD'}
                </span>
                {lastDbSavedAt && (
                  <>
                    <span>·</span>
                    <span>Último guardado BD: {new Date(lastDbSavedAt).toLocaleString('es-DO')}</span>
                  </>
                )}
              </div>
              {dbStatusMessage && (
                <p className="text-xs text-emerald-400 font-medium">{dbStatusMessage}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onReloadHistoryFromDb}
                disabled={dbSyncLoading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dbSyncLoading ? 'animate-spin' : ''}`} />
                <span>Recargar BD</span>
              </button>

              {!readOnly && (
                <>
                  <button
                    type="button"
                    onClick={onSyncHistoryToDb}
                    disabled={dbSyncLoading}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Histórico en BD Online</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm((v) => !v)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showCreateForm ? 'Cerrar Formulario' : 'Registrar Operación'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {readOnly && (
            <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl px-4 py-3 text-xs text-amber-200 flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Perfil de Solo Consulta activo: puede consultar el histórico, exportar reportes y revisar anomalías, pero las funciones de crear, editar o borrar registros de base de datos están bloqueadas.
              </span>
            </div>
          )}

          {/* Create History Record Form */}
          {showCreateForm && !readOnly && (
            <form
              onSubmit={handleCreateSubmit}
              className="bg-slate-900 border border-blue-800/60 rounded-xl p-5 space-y-4"
            >
              <h4 className="text-sm font-bold text-white">Nueva Operación en Histórico & Base de Datos</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1 font-medium">Descripción de la Acción *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={newAccion}
                    onChange={(e) => setNewAccion(e.target.value)}
                    placeholder="Ej: Validación de expediente de compras DGCP y sellado SHA-256"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Entidad / Institución</label>
                  <input
                    type="text"
                    value={newEntidad}
                    onChange={(e) => setNewEntidad(e.target.value)}
                    placeholder="Ej: MINERD / Contraloría RD"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Módulo</label>
                  <select
                    value={newModulo}
                    onChange={(e) => setNewModulo(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    {MODULE_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Etapa del Flujo</label>
                  <select
                    value={newEtapa}
                    onChange={(e) => setNewEtapa(e.target.value as OperationFlowStage)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    {FLOW_STAGES.map((st) => (
                      <option key={st.stage} value={st.stage}>
                        {st.stage}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Monto Involucrado (DOP)</label>
                  <input
                    type="number"
                    min={0}
                    value={newMonto}
                    onChange={(e) => setNewMonto(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Avance (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={newProgreso}
                    onChange={(e) => setNewProgreso(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Estado Operativo</label>
                  <select
                    value={newEstado}
                    onChange={(e) => setNewEstado(e.target.value as OperationHistoryRecord['estado'])}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Completada">Completada</option>
                    <option value="En Revisión">En Revisión</option>
                    <option value="Anomalía Detectada">Anomalía Detectada</option>
                    <option value="Corregida">Corregida</option>
                  </select>
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block text-slate-400 mb-1 font-medium">Notas Técnicas / Observaciones</label>
                  <input
                    type="text"
                    value={newNotas}
                    onChange={(e) => setNewNotas(e.target.value)}
                    placeholder="Detalle de respaldo, número de expediente o referencia normativa..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                >
                  Guardar Operación en Línea & BD
                </button>
              </div>
            </form>
          )}

          {/* Filters Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por código, acción, entidad o responsable..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Todas las etapas del flujo</option>
              {FLOW_STAGES.map((st) => (
                <option key={st.stage} value={st.stage}>
                  {st.stage}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="ALL">Todos los estados</option>
              <option value="Completada">Completada</option>
              <option value="En Revisión">En Revisión</option>
              <option value="Anomalía Detectada">Anomalía Detectada</option>
              <option value="Corregida">Corregida</option>
            </select>
          </div>

          {/* Operations History Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            {filteredHistory.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-bold text-white">No hay registros en el histórico con este filtro</p>
                <p className="text-xs text-slate-400">
                  Ajusta la búsqueda o registra una nueva operación para guardarla en la base de datos.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3">Código / Fecha</th>
                      <th className="py-2.5 px-3">Etapa & Módulo</th>
                      <th className="py-2.5 px-3">Acción & Entidad</th>
                      <th className="py-2.5 px-3 text-right">Monto</th>
                      <th className="py-2.5 px-3">Estado / BD</th>
                      {!readOnly && <th className="py-2.5 px-3 text-right">Editar / Borrar</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {filteredHistory.map((row) => {
                      const isEditing = editingId === row.id && editDraft;
                      if (isEditing && editDraft) {
                        return (
                          <tr key={row.id} className="bg-blue-950/20">
                            <td className="p-3 align-top font-mono text-[11px] text-blue-300">
                              <div>{editDraft.codigoOperacion}</div>
                              <div className="text-slate-400">{editDraft.fechaHora}</div>
                            </td>
                            <td className="p-3 align-top space-y-1.5 min-w-[170px]">
                              <select
                                value={editDraft.etapaFlujo}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    etapaFlujo: e.target.value as OperationFlowStage,
                                  })
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-[11px]"
                              >
                                {FLOW_STAGES.map((st) => (
                                  <option key={st.stage} value={st.stage}>
                                    {st.stage}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={editDraft.modulo}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, modulo: e.target.value })
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-[11px]"
                              >
                                {MODULE_OPTIONS.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-3 align-top space-y-1.5 min-w-[260px]">
                              <input
                                type="text"
                                value={editDraft.accion}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, accion: e.target.value })
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                              />
                              <input
                                type="text"
                                value={editDraft.entidad}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, entidad: e.target.value })
                                }
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-300 text-[11px]"
                              />
                              <input
                                type="text"
                                value={editDraft.notas}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, notas: e.target.value })
                                }
                                placeholder="Notas..."
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-300 text-[11px]"
                              />
                            </td>
                            <td className="p-3 align-top">
                              <input
                                type="number"
                                min={0}
                                value={editDraft.montoInvolucrado}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    montoInvolucrado: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-28 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-right font-mono tabular-nums"
                              />
                            </td>
                            <td className="p-3 align-top space-y-1.5">
                              <select
                                value={editDraft.estado}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    estado: e.target.value as OperationHistoryRecord['estado'],
                                  })
                                }
                                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white text-[11px]"
                              >
                                <option value="Completada">Completada</option>
                                <option value="En Revisión">En Revisión</option>
                                <option value="Anomalía Detectada">Anomalía Detectada</option>
                                <option value="Corregida">Corregida</option>
                              </select>
                            </td>
                            <td className="p-3 align-top text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
                                  title="Guardar cambios en BD"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(null);
                                    setEditDraft(null);
                                  }}
                                  className="p-1.5 rounded bg-slate-700 hover:bg-slate-600 text-white"
                                  title="Cancelar"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={row.id} className="hover:bg-slate-950/60">
                          <td className="py-3 px-3 align-top font-mono tabular-nums whitespace-nowrap">
                            <div className="font-bold text-blue-400">{row.codigoOperacion}</div>
                            <div className="text-[11px] text-slate-400">{row.fechaHora}</div>
                            {row.ultimaEdicion && (
                              <div className="text-[10px] text-slate-500">Editado: {row.ultimaEdicion}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-slate-200">{row.etapaFlujo}</div>
                            <div className="text-[11px] text-slate-400">{row.modulo}</div>
                          </td>
                          <td className="py-3 px-3 align-top max-w-md">
                            <div className="font-semibold text-white">{row.accion}</div>
                            <div className="text-[11px] text-slate-400">
                              {row.entidad} · {row.responsable}
                            </div>
                            {row.notas && (
                              <div className="text-[11px] text-slate-300 mt-1">{row.notas}</div>
                            )}
                            <div className="text-[10px] font-mono text-slate-500 mt-1">
                              {row.hashOperacion}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-amber-400 font-semibold whitespace-nowrap">
                            {formatCurrency(row.montoInvolucrado, currency)}
                            <div className="text-[10px] text-slate-400">Avance: {row.puntajeProgreso}%</div>
                          </td>
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <div
                              className={`font-semibold ${
                                row.estado === 'Anomalía Detectada'
                                  ? 'text-rose-400'
                                  : row.estado === 'En Revisión'
                                  ? 'text-amber-400'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {row.estado}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400">
                              {row.guardadoEnDb ? 'Guardado en BD' : 'Solo Local'}
                            </div>
                          </td>
                          {!readOnly && (
                            <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                              {confirmDeleteId === row.id ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onDeleteHistory(row.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px]"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEdit(row)}
                                    className="p-1.5 rounded bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition-colors"
                                    title="Editar registro"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(row.id)}
                                    className="p-1.5 rounded bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors"
                                    title="Eliminar registro"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* DETECTOR AUTOMÁTICO DE ANOMALÍAS */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-bold text-white">
                    Detector Automático de Anomalías Operativas, Criptográficas y Normativas
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Supervisa continuamente evidencias sin hash, firmas PKI faltantes, réplicas vencidas, brechas de calidad 6D y registros marcados en histórico.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={anomalySeverityFilter}
                  onChange={(e) => setAnomalySeverityFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="ALL">Todas las severidades</option>
                  <option value="Crítica">Crítica</option>
                  <option value="Alta">Alta</option>
                  <option value="Media">Media</option>
                </select>
                <button
                  type="button"
                  onClick={handleRunAIScan}
                  disabled={aiScanLoading}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${aiScanLoading ? 'animate-spin' : ''}`} />
                  <span>{aiScanLoading ? 'Analizando con Gemini AI...' : 'Escaneo Profundo Gemini AI'}</span>
                </button>
              </div>
            </div>

            {aiScanError && (
              <div className="bg-rose-950/60 border border-rose-800 rounded-lg p-3 text-xs text-rose-200">
                <strong>Aviso del Motor IA:</strong> {aiScanError}
              </div>
            )}

            {filteredAnomalies.length === 0 ? (
              <div className="p-6 text-center text-xs text-emerald-400 font-semibold">
                Cero anomalías detectadas bajo el filtro actual. Todos los controles están en orden.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredAnomalies.map((anom) => (
                  <div
                    key={anom.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      anom.resuelta
                        ? 'bg-slate-950/40 border-slate-800 opacity-75'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className="font-bold text-slate-200">{anom.codigo}</span>
                          <span>·</span>
                          <span
                            className={`font-bold ${
                              anom.severidad === 'Crítica'
                                ? 'text-rose-400'
                                : anom.severidad === 'Alta'
                                ? 'text-amber-400'
                                : 'text-blue-400'
                            }`}
                          >
                            Severidad {anom.severidad}
                          </span>
                          <span>·</span>
                          <span className="text-slate-400">{anom.origen}</span>
                          <span>·</span>
                          <span className={anom.resuelta ? 'text-emerald-400' : 'text-rose-300'}>
                            {anom.resuelta ? 'Corregida' : 'Activa'}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white">{anom.titulo}</h4>
                        <p className="text-xs text-slate-300">{anom.descripcion}</p>
                        <div className="text-[11px] text-slate-400 space-y-0.5 pt-1">
                          <div>
                            <strong className="text-slate-200">Impacto:</strong> {anom.impacto}
                          </div>
                          <div>
                            <strong className="text-emerald-400">Acción Correctiva:</strong>{' '}
                            {anom.recomendacionCorreccion}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onNavigateTab(anom.moduloDestino)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Ir a Corregir
                        </button>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => toggleAnomalyResolved(anom.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border ${
                              anom.resuelta
                                ? 'bg-slate-800 text-slate-300 border-slate-700'
                                : 'bg-emerald-950/70 text-emerald-300 border-emerald-700 hover:bg-emerald-900'
                            }`}
                          >
                            {anom.resuelta ? 'Reabrir' : 'Marcar Corregida'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: MANUAL INSTITUCIONAL */}
      {activeSection === 'manual' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                <ShieldCheck className="w-4 h-4" />
                <span>1. ¿Para qué sirve SITA-BLOCKCHAIN?</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Es el Sistema Integral de Trazabilidad de Auditorías basado en Blockchain e Inteligencia Artificial diseñado para garantizar la integridad probatoria, custodia digital criptográfica, seguimiento de hallazgos y transparencia ciudadana en la fiscalización gubernamental (CCRD, Contraloría y firma consultora {branding.companyName}).
              </p>
              <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside pt-1">
                <li>Evita alteración retroactiva de hallazgos, evidencias y dictámenes.</li>
                <li>Automatiza el cotejo jurídico de réplicas y control de calidad en 6 dimensiones.</li>
                <li>Cumple con normas ISSAI, INTOSAI, NORTIC, ISO 27001/27701/37001 y Leyes 10-04, 340-06, 126-02, 172-13 y 200-04.</li>
              </ul>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <Compass className="w-4 h-4" />
                <span>2. ¿Cómo se usa desde 0 hasta 100?</span>
              </div>
              <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>Selecciona modo <strong className="text-white">Datos Reales</strong> o <strong className="text-white">Demo</strong> en el indicador Online superior.</li>
                <li>Registra auditorías en <strong className="text-white">Portal Auditor</strong> y formula hallazgos ISSAI con asistencia de Gemini AI.</li>
                <li>Adjunta evidencias con sello dual SHA-256 / SHA-512 y firma X.509 INDOTEL.</li>
                <li>Recibe descargos en <strong className="text-white">Portal Entidad Auditada</strong> y evalúalos en <strong className="text-white">Control Calidad & Firmas PKI</strong>.</li>
                <li>Sube el índice de calidad a <strong className="text-white">100/100</strong> cotejando informes oficiales de CGR/CCRD.</li>
                <li>Completa las 11 clases de la <strong className="text-white">Academia Gobiernos</strong>, guarda el histórico en BD y descarga informes o ZIP.</li>
              </ol>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Layers className="w-4 h-4" />
                <span>3. ¿Qué aportes institucionales brinda?</span>
              </div>
              <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside leading-relaxed">
                <li><strong className="text-white">Integridad Inmutable:</strong> cada acción genera un hash verificable en Hyperledger Fabric y carpeta automática de versiones.</li>
                <li><strong className="text-white">Reducción de Tiempos 70%:</strong> Gemini AI redacta atributos ISSAI, dictamina réplicas y detecta anomalías al instante.</li>
                <li><strong className="text-white">Control Interno Preventivo:</strong> vincula TeamMate+, NOBACI, Ley 18-24 y catálogos DGCP.</li>
                <li><strong className="text-white">Gobierno Abierto & Seguridad:</strong> acceso por roles con cuentas de Solo Consulta que reportan mejoras sin alterar datos.</li>
              </ul>
            </div>
          </div>

          {/* Roles Matrix */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h4 className="text-sm font-bold text-white">Guía Rápida por Perfil de Usuario</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                {
                  rol: 'Auditor / Supervisor CCRD',
                  uso: 'Crea auditorías, redacta hallazgos ISSAI, sella evidencias, evalúa réplicas con Gemini AI y firma X.509.',
                },
                {
                  rol: 'Entidad Auditada',
                  uso: 'Consulta observaciones notificadas y radica réplicas formales con descargos y anexos probatorios.',
                },
                {
                  rol: 'Admin / Colaborador BSA',
                  uso: 'Aprueba solicitudes de acceso, resuelve reportes de errores, sincroniza la BD histórica y publica informes.',
                },
                {
                  rol: 'Usuario Consulta / Ciudadano',
                  uso: 'Consulta datos, audita hashes y descarga reportes PDF/Excel/CSV sin modificar el sistema; puede reportar mejoras.',
                },
              ].map((item) => (
                <div key={item.rol} className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1">
                  <div className="font-bold text-blue-400">{item.rol}</div>
                  <p className="text-slate-400 leading-relaxed">{item.uso}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: ACADEMIA 100/100 & CENTRO DE REPORTES */}
      {activeSection === 'academy_reports' && (
        <div className="space-y-6">
          {/* Official Academy Curriculum Showcase matching uploaded image */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <GraduationCap className="w-4 h-4" />
                  <span>MÓDULOS DE LA ACADEMIA BLOCKCHAIN PARA GOBIERNOS</span>
                  <span>·</span>
                  <span>
                    {completedLessons.length}/{ACADEMY_LESSONS.length} Clases ({academyPct}/100) ·{' '}
                    {academyPassedCount}/11 Evaluaciones
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-1">
                  Programa Completo de Certificación Gubernamental (100/100)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('academy')}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Abrir Aula Interactiva & Emitir Certificado 100/100
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Module 1 */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 uppercase">{mod1.codigo}</span>
                  <span className="text-[11px] font-mono text-slate-400">{mod1.resumenDuracion}</span>
                </div>
                <h4 className="text-sm font-bold text-white">{mod1.titulo}</h4>
                <ol className="space-y-1.5 text-xs text-slate-300">
                  {mod1Lessons.map((l) => {
                    const done = completedLessons.includes(l.id);
                    return (
                      <li key={l.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-900">
                        <span>
                          {l.numero}. {l.titulo}
                        </span>
                        <span className={`font-mono text-[11px] shrink-0 ${done ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {done ? 'Completada' : l.duracionLabel}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Module 2 */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 uppercase">{mod2.codigo}</span>
                  <span className="text-[11px] font-mono text-slate-400">{mod2.resumenDuracion}</span>
                </div>
                <h4 className="text-sm font-bold text-white">{mod2.titulo}</h4>
                <ol className="space-y-1.5 text-xs text-slate-300">
                  {mod2Lessons.map((l) => {
                    const done = completedLessons.includes(l.id);
                    return (
                      <li key={l.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-900">
                        <span>
                          {l.numero}. {l.titulo}
                        </span>
                        <span className={`font-mono text-[11px] shrink-0 ${done ? 'text-emerald-400' : 'text-slate-500'}`}>
                          {done ? 'Completada' : l.duracionLabel}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Official Slide Reference Image */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Lámina Oficial del Plan Curricular · Academia Blockchain para Gobiernos</span>
                <span className="font-mono text-[11px]">~5.0 horas totales (11 clases)</span>
              </div>
              <img
                src="/assets/aistudio/image_28355d12.png"
                alt="Módulos de la Academia Blockchain para Gobiernos"
                className="w-full max-w-3xl mx-auto rounded-lg border border-slate-800 object-contain"
              />
            </div>
          </div>

          {/* Complete Report Generator Hub */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Generación Directa de Todos los Reportes del Sistema</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Selecciona cualquier categoría para abrir la vista de impresión PDF oficial o descarga en CSV / Excel.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {[
                {
                  id: 'ejecutivo_integral' as SystemReportCategory,
                  titulo: 'Reporte Ejecutivo Integral (0→100)',
                  desc: 'Consolidado de auditorías, calidad 6D, histórico BD, anomalías y Academia.',
                },
                {
                  id: 'financiero' as SystemReportCategory,
                  titulo: 'Informe Financiero de Auditoría',
                  desc: 'Montos examinados, observados, aclarados y hallazgos ISSAI por expediente.',
                },
                {
                  id: 'legal' as SystemReportCategory,
                  titulo: 'Informe Legal y Cumplimiento',
                  desc: 'Base normativa Ley 10-04, Ley 340-06, Ley 126-02 y dictámenes de réplicas.',
                },
                {
                  id: 'forense' as SystemReportCategory,
                  titulo: 'Informe Forense & Evidencias',
                  desc: 'Trazabilidad criptográfica SHA-256/512, nodos peer y firmas PKI X.509.',
                },
                {
                  id: 'calidad_6d' as SystemReportCategory,
                  titulo: 'Reporte Calidad 6D & Órganos Rectores',
                  desc: 'Puntuación DIM-01 a DIM-06 y comparativa Contraloría / Cámara de Cuentas.',
                },
                {
                  id: 'historico_anomalias' as SystemReportCategory,
                  titulo: 'Reporte Histórico BD & Anomalías',
                  desc: 'Bitácora editable guardada en servidor y hallazgos del detector de anomalías.',
                },
                {
                  id: 'academia_gobiernos' as SystemReportCategory,
                  titulo: 'Reporte Academia Gobiernos (100/100)',
                  desc: 'Avance de las 11 clases de Módulo 1 y Módulo 2, evaluaciones y certificado.',
                },
              ].map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onOpenReportCategory(rep.id)}
                  className="text-left bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/60 rounded-xl p-3.5 space-y-1.5 transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-white">{rep.titulo}</div>
                    <p className="text-[11px] text-slate-400 leading-snug">{rep.desc}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-blue-400 pt-2 inline-flex items-center gap-1">
                    <span>Generar PDF / CSV</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
