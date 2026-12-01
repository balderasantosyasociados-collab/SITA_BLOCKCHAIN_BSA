import React, { useState, useEffect, useCallback } from 'react';
import {
  AuditRecord,
  FindingRecord,
  DigitalEvidence,
  AuditReply,
  UserProfile,
  SecurityAuditLog,
  SupportedCurrency,
  SupportedLanguage,
  BrandingConfig,
  TechnologicalPlugin,
  QualityDimensionId,
  OfficialRectorReport,
  OfficialReportAnalysisResult,
  OnlineTelemetryStatus,
  AccessRequestRecord,
  FeedbackReportRecord,
  OperationHistoryRecord,
  AnomalyFinding,
  SystemReportCategory,
} from './types';
import {
  INITIAL_AUDITS,
  INITIAL_FINDINGS,
  INITIAL_EVIDENCES,
  INITIAL_REPLIES,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  DEFAULT_BRANDING,
  INITIAL_PLUGINS,
  INITIAL_ACCESS_REQUESTS,
  INITIAL_FEEDBACK_REPORTS,
  INITIAL_OPERATION_HISTORY,
} from './services/mockData';
import { blockchainService } from './services/blockchain';
import { generateAndDownloadProjectZip } from './services/zipExporter';
import {
  INITIAL_AUTONOMOUS_SCORES,
  OFFICIAL_RECTOR_REPORTS_REFERENCE,
  calculateWeightedQualityScore,
} from './services/qualityDimensionsData';
import {
  loadPersistedState,
  savePersistedState,
} from './services/storageService';
import {
  checkServerOnlineStatus,
  fetchOperationsHistoryFromDb,
  createOperationHistoryInDb,
  updateOperationHistoryInDb,
  deleteOperationHistoryInDb,
  syncOperationsHistoryToDb,
  requestAIDetectAnomalies,
} from './services/aiService';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { AuditsView } from './components/AuditsView';
import { FindingsView } from './components/FindingsView';
import { AuditedEntityPortal } from './components/AuditedEntityPortal';
import { SupervisorPortal } from './components/SupervisorPortal';
import { CitizenPortal } from './components/CitizenPortal';
import { BlockchainExplorer } from './components/BlockchainExplorer';
import { ReportsView } from './components/ReportsView';
import { ArchitectureView } from './components/ArchitectureView';
import { PluginsView } from './components/PluginsView';
import { AcademyView } from './components/AcademyView';
import { QualityControlView } from './components/QualityControlView';
import { SystemStatusModal } from './components/SystemStatusModal';
import { ACADEMY_LESSONS } from './services/academyData';
import { UserSecurityModal } from './components/UserSecurityModal';
import { BrandingModal } from './components/BrandingModal';
import { FindingCrudModal } from './components/FindingCrudModal';
import { PublishOnlineModal } from './components/PublishOnlineModal';
import { AccessAndSupportView } from './components/AccessAndSupportView';
import { GuideAndOperationsView } from './components/GuideAndOperationsView';
import { Shield, Lock, ExternalLink, Globe, Eye } from 'lucide-react';

const FULL_ACCESS_EMAILS = new Set([
  'licpedrobaldera@gmail.com',
  'balderasantosyasociados@gmail.com',
  'balderasantosyasoc@gmail.com',
  'balderasantosyasociados-collab@github.com',
]);

function mergeUsersWithRequiredAccounts(savedUsers?: UserProfile[]): UserProfile[] {
  const base = [...INITIAL_USERS];
  if (!savedUsers || savedUsers.length === 0) return base;
  const merged = [...base];
  for (const u of savedUsers) {
    const emailLower = u.email.toLowerCase();
    const enforcedRole =
      emailLower === 'licpedrobaldera@gmail.com'
        ? 'ADMIN_DEVELOPER'
        : emailLower === 'balderasantosyasociados@gmail.com' ||
          emailLower === 'balderasantosyasoc@gmail.com' ||
          emailLower === 'balderasantosyasociados-collab@github.com'
        ? 'ADMIN_SISTEMA'
        : u.rol;
    const normalizedUser: UserProfile = { ...u, rol: enforcedRole };
    const existingIdx = merged.findIndex(
      (b) => b.id === u.id || b.email.toLowerCase() === emailLower
    );
    if (existingIdx >= 0) {
      merged[existingIdx] = normalizedUser;
    } else {
      merged.push(normalizedUser);
    }
  }
  return merged;
}

export default function App() {
  const persisted = React.useMemo(() => loadPersistedState(), []);

  const initialMergedUsers = React.useMemo(
    () => mergeUsersWithRequiredAccounts(persisted?.allUsers),
    [persisted]
  );

  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [persistenceMode, setPersistenceMode] = useState<'demo_seed' | 'real_clean'>(
    persisted?.mode || 'demo_seed'
  );
  const [allUsers, setAllUsers] = useState<UserProfile[]>(initialMergedUsers);
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    if (persisted?.currentUserId) {
      const found = initialMergedUsers.find((u) => u.id === persisted.currentUserId);
      if (found) return found;
    }
    return initialMergedUsers[0];
  });
  const [audits, setAudits] = useState<AuditRecord[]>(persisted ? persisted.audits : INITIAL_AUDITS);
  const [findings, setFindings] = useState<FindingRecord[]>(persisted ? persisted.findings : INITIAL_FINDINGS);
  const [evidences, setEvidences] = useState<DigitalEvidence[]>(persisted ? persisted.evidences : INITIAL_EVIDENCES);
  const [replies, setReplies] = useState<AuditReply[]>(persisted ? persisted.replies : INITIAL_REPLIES);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>(persisted ? persisted.auditLogs : INITIAL_AUDIT_LOGS);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>(
    persisted?.accessRequests || INITIAL_ACCESS_REQUESTS
  );
  const [feedbackReports, setFeedbackReports] = useState<FeedbackReportRecord[]>(
    persisted?.feedbackReports || INITIAL_FEEDBACK_REPORTS
  );
  const [operationHistory, setOperationHistory] = useState<OperationHistoryRecord[]>(
    persisted?.operationHistory || INITIAL_OPERATION_HISTORY
  );
  const [detectedAnomalies, setDetectedAnomalies] = useState<AnomalyFinding[]>(
    persisted?.detectedAnomalies || []
  );
  const [lastDbSavedAt, setLastDbSavedAt] = useState<string | null>(null);
  const [dbSyncLoading, setDbSyncLoading] = useState(false);
  const [dbStatusMessage, setDbStatusMessage] = useState<string | null>(null);

  const isAdminUser =
    currentUser.rol === 'ADMIN_DEVELOPER' ||
    currentUser.rol === 'ADMIN_SISTEMA' ||
    currentUser.rol === 'DIRECTOR_CCRD' ||
    FULL_ACCESS_EMAILS.has(currentUser.email.toLowerCase());
  const isReadOnlyUser =
    !isAdminUser &&
    (currentUser.rol === 'USUARIO_CONSULTA' || currentUser.rol === 'CIUDADANO');

  // Branding & Developer profile
  const [branding, setBranding] = useState<BrandingConfig>(persisted?.branding || DEFAULT_BRANDING);
  const [plugins, setPlugins] = useState<TechnologicalPlugin[]>(persisted?.plugins || INITIAL_PLUGINS);
  const [isAiOptimizing, setIsAiOptimizing] = useState(false);

  // Modals state
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isBrandingModalOpen, setIsBrandingModalOpen] = useState(false);
  const [isFindingCrudModalOpen, setIsFindingCrudModalOpen] = useState(false);
  const [isPublishOnlineModalOpen, setIsPublishOnlineModalOpen] = useState(false);
  const [isSystemStatusModalOpen, setIsSystemStatusModalOpen] = useState(false);

  // Selected finding for in-screen editing
  const [activeFindingForEdit, setActiveFindingForEdit] = useState<FindingRecord | undefined>();

  const [currency, setCurrency] = useState<SupportedCurrency>('DOP');
  const [lang, setLang] = useState<SupportedLanguage>('es');

  // Cross-navigation props
  const [preselectedAuditForFinding, setPreselectedAuditForFinding] = useState<string | undefined>();
  const [initialReportAudit, setInitialReportAudit] = useState<AuditRecord | undefined>();
  const [initialReportType, setInitialReportType] = useState<SystemReportCategory>('financiero');

  // Blockchain blocks state
  const [blocks, setBlocks] = useState(blockchainService.getBlocks());
  const [transactions, setTransactions] = useState(blockchainService.getTransactions());

  // Academia Blockchain para Gobiernos state
  const [completedLessons, setCompletedLessons] = useState<string[]>(
    persisted?.completedLessons || ['m1-c1']
  );
  const [quizScores, setQuizScores] = useState<Record<string, boolean>>(
    persisted?.quizScores || {}
  );
  const [certificateTx, setCertificateTx] = useState<{
    txId: string;
    blockNumber: number;
    hash: string;
    issuedAt: string;
  } | null>(persisted?.certificateTx || null);

  // Quality 6-Dimension & Official Rector Reports state
  const [qualityScores, setQualityScores] = useState<Record<QualityDimensionId, number>>(
    persisted?.qualityScores || INITIAL_AUTONOMOUS_SCORES
  );
  const [appliedImprovements, setAppliedImprovements] = useState<
    Partial<Record<QualityDimensionId, string>>
  >(persisted?.appliedImprovements || {});
  const [tmEvidenceFiles, setTmEvidenceFiles] = useState<string[]>(
    persisted?.tmEvidenceFiles || []
  );
  const [officialReports, setOfficialReports] = useState<OfficialRectorReport[]>(
    persisted?.officialReports || OFFICIAL_RECTOR_REPORTS_REFERENCE
  );
  const [officialReportAnalysis, setOfficialReportAnalysis] =
    useState<OfficialReportAnalysisResult | null>(persisted?.officialReportAnalysis || null);

  // Live Full Online Telemetry detection
  const [telemetry, setTelemetry] = useState<OnlineTelemetryStatus>({
    browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    serverOnline: true,
    aiEngineOnline: true,
    aiModel: 'gemini-4-hydrogen',
    latencyMs: 12,
    isHttps: typeof window !== 'undefined' ? window.location.protocol === 'https:' : true,
    originUrl:
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://ais-pre-x5g5xf525eyb4oqklk6pje-182188652662.us-west2.run.app',
    lastChecked: new Date().toLocaleTimeString('es-DO'),
    persistenceMode: persisted?.mode || 'demo_seed',
  });

  const refreshOnlineTelemetry = useCallback(async () => {
    const probe = await checkServerOnlineStatus();
    setTelemetry((prev) => ({
      ...prev,
      browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      serverOnline: probe.serverOnline,
      aiEngineOnline: probe.aiEngineOnline,
      aiModel: probe.aiModel,
      latencyMs: probe.latencyMs,
      isHttps: typeof window !== 'undefined' ? window.location.protocol === 'https:' : true,
      originUrl: typeof window !== 'undefined' ? window.location.origin : prev.originUrl,
      lastChecked: new Date().toLocaleTimeString('es-DO'),
      persistenceMode,
    }));
  }, [persistenceMode]);

  useEffect(() => {
    refreshOnlineTelemetry();
    const interval = setInterval(refreshOnlineTelemetry, 15000);
    const onNetworkChange = () => refreshOnlineTelemetry();
    window.addEventListener('online', onNetworkChange);
    window.addEventListener('offline', onNetworkChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener('online', onNetworkChange);
      window.removeEventListener('offline', onNetworkChange);
    };
  }, [refreshOnlineTelemetry]);

  // Sync immutable feedback reports from server on mount
  useEffect(() => {
    let active = true;
    fetch('/api/feedback')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.items) && data.items.length > 0) {
          setFeedbackReports((prev) => {
            const byId = new Map<string, FeedbackReportRecord>();
            [...prev, ...data.items].forEach((r: FeedbackReportRecord) => {
              byId.set(r.id, r);
            });
            return Array.from(byId.values());
          });
        }
      })
      .catch(() => {
        // Keep local persisted immutable reports if server unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync operations history from server DB on mount
  useEffect(() => {
    let active = true;
    fetchOperationsHistoryFromDb()
      .then((res) => {
        if (!active) return;
        if (res.lastSavedAt) {
          setLastDbSavedAt(res.lastSavedAt);
        }
        if (res.items.length > 0) {
          setOperationHistory(res.items);
        }
      })
      .catch(() => {
        // Fallback smoothly to local state when offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist real app data automatically
  useEffect(() => {
    savePersistedState({
      mode: persistenceMode,
      audits,
      findings,
      evidences,
      replies,
      auditLogs,
      branding,
      plugins,
      qualityScores,
      appliedImprovements,
      tmEvidenceFiles,
      officialReports,
      officialReportAnalysis,
      completedLessons,
      quizScores,
      certificateTx,
      allUsers,
      currentUserId: currentUser.id,
      accessRequests,
      feedbackReports,
      operationHistory,
      detectedAnomalies,
    });
  }, [
    persistenceMode,
    audits,
    findings,
    evidences,
    replies,
    auditLogs,
    branding,
    plugins,
    qualityScores,
    appliedImprovements,
    tmEvidenceFiles,
    officialReports,
    officialReportAnalysis,
    completedLessons,
    quizScores,
    certificateTx,
    allUsers,
    currentUser.id,
    accessRequests,
    feedbackReports,
    operationHistory,
    detectedAnomalies,
  ]);

  const handleAddAudit = (newAudit: AuditRecord) => {
    if (isReadOnlyUser) return;
    setAudits([newAudit, ...audits]);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
    
    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: 'APERTURA_AUDITORIA',
      modulo: 'audit-service',
      resultado: 'AUTORIZADO',
      hash_evento: newAudit.blockchain_tx_id,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleAddFinding = (newFinding: FindingRecord) => {
    if (isReadOnlyUser) return;
    setFindings([newFinding, ...findings]);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());

    setAudits(
      audits.map((a) => {
        if (a.id === newFinding.auditoria_id) {
          return {
            ...a,
            hallazgos_count: a.hallazgos_count + 1,
            monto_observado: a.monto_observado + newFinding.monto_observado,
          };
        }
        return a;
      })
    );

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: 'REGISTRO_HALLAZGO_ISSAI',
      modulo: 'finding-service',
      resultado: 'AUTORIZADO',
      hash_evento: newFinding.blockchain_hash,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleUpdateFinding = (updatedFinding: FindingRecord) => {
    if (isReadOnlyUser) return;
    setFindings(findings.map((f) => (f.id === updatedFinding.id ? updatedFinding : f)));
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: branding.developerName,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: `ACTUALIZAR_HALLAZGO_${updatedFinding.version_actual || 'v1.1'}`,
      modulo: 'finding-service (Carpeta Automática)',
      resultado: 'AUTORIZADO',
      hash_evento: updatedFinding.blockchain_hash,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleDeleteFinding = (findingId: string) => {
    if (isReadOnlyUser) return;
    setFindings(findings.filter((f) => f.id !== findingId));
    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: branding.developerName,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: 'ELIMINAR_HALLAZGO',
      modulo: 'finding-service',
      resultado: 'AUTORIZADO',
      hash_evento: 'delete-' + findingId,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleAddEvidence = (newEvidence: DigitalEvidence) => {
    if (isReadOnlyUser) return;
    setEvidences([newEvidence, ...evidences]);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());

    setFindings(
      findings.map((f) => {
        if (f.id === newEvidence.hallazgo_id) {
          return { ...f, evidencias_count: f.evidencias_count + 1 };
        }
        return f;
      })
    );

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: 'CUSTODIA_DIGITAL_SELLADA',
      modulo: 'evidence-service',
      resultado: 'AUTORIZADO',
      hash_evento: newEvidence.sha256,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleAddReply = (newReply: AuditReply) => {
    if (isReadOnlyUser) return;
    setReplies([newReply, ...replies]);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());

    setFindings(
      findings.map((f) => {
        if (f.id === newReply.hallazgo_id) {
          return { ...f, replica_registrada: true, estado: 'En Réplica' };
        }
        return f;
      })
    );

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: '200.88.112.34 (Santo Domingo, RD)',
      accion: 'RADICAR_REPLICA_ENTIDAD',
      modulo: 'reply-service',
      resultado: 'AUTORIZADO',
      hash_evento: newReply.tx_id,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs([log, ...auditLogs]);
  };

  const handleUpdateAuditFirmas = (auditId: string, firmas: AuditRecord['firmas']) => {
    if (isReadOnlyUser) return;
    setAudits(
      audits.map((a) => {
        if (a.id === auditId) {
          const isFullySigned = firmas.auditor && firmas.supervisor && firmas.director && firmas.pleno;
          return {
            ...a,
            firmas,
            estado: isFullySigned ? 'Informe Definitivo Publicado' : a.estado,
          };
        }
        return a;
      })
    );
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleUpdateReplyVerdict = (
    replyId: string,
    verdict: 'Aceptada' | 'Parcialmente aceptada' | 'No aceptada',
    fund: string
  ) => {
    if (isReadOnlyUser) return;
    setReplies(
      replies.map((r) => {
        if (r.id === replyId) {
          return {
            ...r,
            dictamen_supervisor: verdict,
            fundamentacion_dictamen: fund,
            fecha_dictamen: new Date().toLocaleString('es-DO'),
          };
        }
        return r;
      })
    );
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleUpdateUser = (updatedUser: UserProfile) => {
    setCurrentUser(updatedUser);
    setAllUsers(allUsers.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
  };

  const handleAddUser = (newUser: UserProfile) => {
    if (!isAdminUser) return;
    setAllUsers((prev) => [...prev, newUser]);
  };

  const handleGrantFullAccess = (userId: string) => {
    if (!isAdminUser) return;
    setAllUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              rol: u.email.toLowerCase() === 'licpedrobaldera@gmail.com' ? 'ADMIN_DEVELOPER' : 'ADMIN_SISTEMA',
              mfa_activo: true,
              certificado_x509_valido: true,
            }
          : u
      )
    );
    if (currentUser.id === userId) {
      setCurrentUser((prev) => ({
        ...prev,
        rol: prev.email.toLowerCase() === 'licpedrobaldera@gmail.com' ? 'ADMIN_DEVELOPER' : 'ADMIN_SISTEMA',
        mfa_activo: true,
        certificado_x509_valido: true,
      }));
    }
  };

  const handleSubmitAccessRequest = (req: AccessRequestRecord) => {
    setAccessRequests((prev) => [req, ...prev]);
    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toLocaleString('es-DO'),
      usuario_id: currentUser.id,
      usuario_nombre: req.nombre,
      rol: 'USUARIO_CONSULTA',
      ip_origen: 'Portal Acceso SITA',
      accion: 'SOLICITUD_ACCESO_USUARIO',
      modulo: 'iam-access-control',
      resultado: 'AUTORIZADO',
      hash_evento: req.id,
      mfa_utilizado: false,
    };
    setAuditLogs((prev) => [log, ...prev]);
  };

  const handleReviewAccessRequest = async (
    requestId: string,
    decision: 'Aprobado' | 'Rechazado'
  ) => {
    if (!isAdminUser) return;
    const reqTarget = accessRequests.find((r) => r.id === requestId);
    if (!reqTarget || reqTarget.estado !== 'Pendiente') return;

    const fechaRev = new Date().toLocaleString('es-DO');
    setAccessRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              estado: decision,
              revisadoPor: currentUser.email,
              fechaRevision: fechaRev,
            }
          : r
      )
    );

    if (decision === 'Aprobado') {
      const exists = allUsers.some(
        (u) => u.email.toLowerCase() === reqTarget.email.toLowerCase()
      );
      if (!exists) {
        const newReadOnlyUser: UserProfile = {
          id: 'usr-ro-' + Date.now(),
          nombre: reqTarget.nombre,
          cargo: `${reqTarget.cargo} (Solo Consulta / Reporte)`,
          email: reqTarget.email,
          rol: 'USUARIO_CONSULTA',
          institucion: reqTarget.institucion,
          mfa_activo: true,
          certificado_x509_valido: true,
          historico_claves: [],
          ultimo_acceso: fechaRev,
        };
        setAllUsers((prev) => [...prev, newReadOnlyUser]);
      }

      await blockchainService.commitTransaction(
        'APROBAR_ACCESO_USUARIO',
        currentUser.nombre,
        currentUser.rol,
        'IAMChaincode:ApproveReadOnlyUser',
        `Aprobación de usuario de consulta ${reqTarget.email}`,
        JSON.stringify({ email: reqTarget.email, rol: 'USUARIO_CONSULTA', aprobadoPor: currentUser.email })
      );
      setBlocks(blockchainService.getBlocks());
      setTransactions(blockchainService.getTransactions());
    }

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: fechaRev,
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: 'Administración IAM SITA',
      accion: decision === 'Aprobado' ? 'APROBAR_ACCESO_CONSULTA' : 'RECHAZAR_ACCESO_CONSULTA',
      modulo: 'iam-access-control',
      resultado: 'AUTORIZADO',
      hash_evento: requestId,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs((prev) => [log, ...prev]);
  };

  const handleSubmitFeedback = async (item: FeedbackReportRecord) => {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'No se pudo registrar el reporte en el servidor.');
    }
    const saved = await res.json();
    const finalRecord: FeedbackReportRecord = saved.item || item;

    setFeedbackReports((prev) => [finalRecord, ...prev]);

    await blockchainService.commitTransaction(
      'REPORTAR_ERROR_MEJORA',
      finalRecord.reportadoPorNombre,
      finalRecord.reportadoPorRol,
      'FeedbackChaincode:AppendImmutableReport',
      `Registro inmutable (${finalRecord.tipo}): ${finalRecord.titulo}`,
      JSON.stringify({ id: finalRecord.id, hash: finalRecord.blockchainHash, modulo: finalRecord.moduloAfectado })
    );
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleSolveFeedback = async (feedbackId: string, solutionText: string) => {
    if (isReadOnlyUser) {
      throw new Error('Los usuarios de Solo Consulta no pueden modificar el estado de reportes.');
    }
    const res = await fetch(`/api/feedback/${encodeURIComponent(feedbackId)}/solve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        solucionReal: solutionText,
        actorEmail: currentUser.email,
        actorRole: currentUser.rol,
      }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Error al registrar solución real en el servidor.');
    }
    const data = await res.json();
    const updatedReport: FeedbackReportRecord | undefined = data.item;

    setFeedbackReports((prev) =>
      prev.map((r) =>
        r.id === feedbackId
          ? updatedReport || {
              ...r,
              estado: 'Solución Real Aplicada',
              solucionReal: solutionText,
              resueltoPor: currentUser.email,
              fechaSolucion: new Date().toLocaleString('es-DO'),
            }
          : r
      )
    );

    await blockchainService.commitTransaction(
      'SOLUCIONAR_ERROR',
      currentUser.nombre,
      currentUser.rol,
      'FeedbackChaincode:ResolveIssue',
      `Solución real aplicada al reporte ${feedbackId}`,
      JSON.stringify({ feedbackId, resueltoPor: currentUser.email })
    );
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleOpenFindingWithAudit = (auditId: string) => {
    setPreselectedAuditForFinding(auditId);
    setCurrentTab('findings');
  };

  const handleGenerateReport = (audit: AuditRecord, reportType: SystemReportCategory) => {
    setInitialReportAudit(audit);
    setInitialReportType(reportType);
    setCurrentTab('reports');
  };

  const handleOpenReportCategory = (category: SystemReportCategory) => {
    setInitialReportType(category);
    setCurrentTab('reports');
  };

  const handleAddHistory = async (record: OperationHistoryRecord) => {
    if (isReadOnlyUser) return;
    setDbSyncLoading(true);
    setDbStatusMessage(null);
    try {
      const saved = await createOperationHistoryInDb({
        item: record,
        actorEmail: currentUser.email,
        actorRole: currentUser.rol,
      });
      setOperationHistory((prev) => [saved.item, ...prev.filter((x) => x.id !== saved.item.id)]);
      setLastDbSavedAt(saved.lastSavedAt);
      setDbStatusMessage(`Operación ${saved.item.codigoOperacion} guardada en base de datos online.`);
      await blockchainService.commitTransaction(
        'GUARDAR_HISTORICO_DB',
        currentUser.nombre,
        currentUser.rol,
        'HistoryDBChaincode:Insert',
        `Registro histórico ${saved.item.codigoOperacion}`,
        saved.item.hashOperacion
      );
      setBlocks(blockchainService.getBlocks());
      setTransactions(blockchainService.getTransactions());
    } catch (err: any) {
      setOperationHistory((prev) => [record, ...prev]);
      setDbStatusMessage(err?.message || 'Guardado localmente (pendiente de sincronización BD).');
    } finally {
      setDbSyncLoading(false);
    }
  };

  const handleUpdateHistory = async (record: OperationHistoryRecord) => {
    if (isReadOnlyUser) return;
    setDbSyncLoading(true);
    setDbStatusMessage(null);
    try {
      const saved = await updateOperationHistoryInDb({
        id: record.id,
        item: record,
        actorEmail: currentUser.email,
        actorRole: currentUser.rol,
      });
      setOperationHistory((prev) => prev.map((x) => (x.id === saved.item.id ? saved.item : x)));
      setLastDbSavedAt(saved.lastSavedAt);
      setDbStatusMessage(`Registro ${saved.item.codigoOperacion} actualizado en base de datos online.`);
    } catch (err: any) {
      setOperationHistory((prev) => prev.map((x) => (x.id === record.id ? { ...record, guardadoEnDb: false } : x)));
      setDbStatusMessage(err?.message || 'Editado localmente (error al sincronizar con BD).');
    } finally {
      setDbSyncLoading(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    if (isReadOnlyUser) return;
    setDbSyncLoading(true);
    setDbStatusMessage(null);
    try {
      const res = await deleteOperationHistoryInDb({
        id,
        actorEmail: currentUser.email,
        actorRole: currentUser.rol,
      });
      setOperationHistory((prev) => prev.filter((x) => x.id !== id));
      setLastDbSavedAt(res.lastSavedAt);
      setDbStatusMessage('Registro eliminado de la base de datos online.');
    } catch (err: any) {
      setDbStatusMessage(err?.message || 'No se pudo eliminar el registro en el servidor.');
    } finally {
      setDbSyncLoading(false);
    }
  };

  const handleSyncHistoryToDb = async () => {
    if (isReadOnlyUser) return;
    setDbSyncLoading(true);
    setDbStatusMessage(null);
    try {
      const res = await syncOperationsHistoryToDb({
        items: operationHistory,
        actorEmail: currentUser.email,
        actorRole: currentUser.rol,
      });
      setOperationHistory(res.items);
      setLastDbSavedAt(res.lastSavedAt);
      setDbStatusMessage(`Base de datos sincronizada (${res.items.length} registros guardados en línea).`);
      await blockchainService.commitTransaction(
        'GUARDAR_HISTORICO_DB',
        currentUser.nombre,
        currentUser.rol,
        'HistoryDBChaincode:SyncSnapshot',
        `Sincronización completa de ${res.items.length} operaciones históricas`,
        JSON.stringify({ count: res.items.length, savedAt: res.lastSavedAt })
      );
      setBlocks(blockchainService.getBlocks());
      setTransactions(blockchainService.getTransactions());
    } catch (err: any) {
      setDbStatusMessage(err?.message || 'Error al sincronizar con el servidor.');
    } finally {
      setDbSyncLoading(false);
    }
  };

  const handleReloadHistoryFromDb = async () => {
    setDbSyncLoading(true);
    setDbStatusMessage(null);
    try {
      const res = await fetchOperationsHistoryFromDb();
      if (res.items.length > 0) {
        setOperationHistory(res.items);
      }
      setLastDbSavedAt(res.lastSavedAt);
      setDbStatusMessage(`Recargado desde BD online (${res.items.length} registro(s) almacenado(s)).`);
    } catch (err: any) {
      setDbStatusMessage(err?.message || 'No se pudo recargar desde el servidor.');
    } finally {
      setDbSyncLoading(false);
    }
  };

  const handleRunAIDetectAnomalies = async (): Promise<AnomalyFinding[]> => {
    const summary = {
      auditsCount: audits.length,
      audits: audits.map((a) => ({
        codigo: a.codigo,
        entidad: a.entidad,
        estado: a.estado,
        monto_observado: a.monto_observado,
        firmas: a.firmas,
      })),
      findingsCount: findings.length,
      findings: findings.map((f) => ({
        codigo: f.codigo,
        riesgo: f.riesgo,
        monto_observado: f.monto_observado,
        estado: f.estado,
        evidencias_count: f.evidencias_count,
        replica_registrada: f.replica_registrada,
      })),
      qualityScores,
      qualityGlobal: calculateWeightedQualityScore(qualityScores),
      completedLessonsCount: completedLessons.length,
      totalAcademyLessons: ACADEMY_LESSONS.length,
      operationHistoryCount: operationHistory.length,
      operationHistorySample: operationHistory.slice(0, 10),
    };
    const aiAnomalies = await requestAIDetectAnomalies(summary);
    await blockchainService.commitTransaction(
      'DETECTAR_ANOMALIA',
      currentUser.nombre,
      currentUser.rol,
      'AnomalyDetector:GeminiScan',
      `Escaneo de anomalías completado (${aiAnomalies.length} hallazgo(s) IA)`,
      JSON.stringify({ count: aiAnomalies.length })
    );
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
    return aiAnomalies;
  };

  // Download complete ZIP
  const handleDownloadZip = async () => {
    await generateAndDownloadProjectZip({
      branding,
      audits,
      findings,
      evidences,
      replies,
      plugins,
      blocksCount: blocks[0]?.block_number || 1,
      academySummary: {
        completedLessons,
        quizScores,
        certificateTx,
      },
      qualitySummary: {
        qualityScores,
        globalScore: calculateWeightedQualityScore(qualityScores),
        appliedImprovements,
        officialReportAnalysis,
        persistenceMode,
      },
      feedbackReports,
      accessRequests,
      operationHistory,
      detectedAnomalies,
    });
  };

  // Quality 6-Dimension Handlers
  const handleUpdateQualityScore = (
    dimId: QualityDimensionId,
    newScore: number,
    improvementText: string
  ) => {
    if (isReadOnlyUser) return;
    setQualityScores((prev) => ({ ...prev, [dimId]: newScore }));
    setAppliedImprovements((prev) => ({ ...prev, [dimId]: improvementText }));
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleAttachTmEvidence = (fileName: string) => {
    if (isReadOnlyUser) return;
    setTmEvidenceFiles((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]));
  };

  const handleRemediateAll100 = (improvements: Record<QualityDimensionId, string>) => {
    if (isReadOnlyUser) return;
    setQualityScores({
      'DIM-01': 100,
      'DIM-02': 100,
      'DIM-03': 100,
      'DIM-04': 100,
      'DIM-05': 100,
      'DIM-06': 100,
    });
    setAppliedImprovements(improvements);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
  };

  const handleResetQualityBaseline = () => {
    if (isReadOnlyUser) return;
    setQualityScores(INITIAL_AUTONOMOUS_SCORES);
    setAppliedImprovements({});
  };

  const handlePurgeDemoAndRunReal = async () => {
    if (isReadOnlyUser) return;
    setAudits([]);
    setFindings([]);
    setEvidences([]);
    setReplies([]);
    setAuditLogs([
      {
        id: 'log-prod-' + Date.now(),
        timestamp: new Date().toLocaleString('es-DO'),
        usuario_id: currentUser.id,
        usuario_nombre: branding.developerName,
        rol: currentUser.rol,
        ip_origen: 'Producción Real En Línea',
        accion: 'PURGA_DATOS_DEMO_MODO_REAL',
        modulo: 'system-lifecycle',
        resultado: 'AUTORIZADO',
        hash_evento: 'genesis-real-mode',
        mfa_utilizado: currentUser.mfa_activo,
      },
    ]);
    setOfficialReports([]);
    setOfficialReportAnalysis(null);
    setTmEvidenceFiles([]);
    setAppliedImprovements({});
    setQualityScores(INITIAL_AUTONOMOUS_SCORES);
    setOperationHistory([]);
    setDetectedAnomalies([]);
    setPersistenceMode('real_clean');
    await blockchainService.resetLedgerToProduction(branding.developerName);
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
    setTelemetry((prev) => ({ ...prev, persistenceMode: 'real_clean' }));
  };

  const handleRestoreDemoData = () => {
    if (isReadOnlyUser) return;
    setAudits(INITIAL_AUDITS);
    setFindings(INITIAL_FINDINGS);
    setEvidences(INITIAL_EVIDENCES);
    setReplies(INITIAL_REPLIES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setOfficialReports(OFFICIAL_RECTOR_REPORTS_REFERENCE);
    setOfficialReportAnalysis(null);
    setAppliedImprovements({});
    setQualityScores(INITIAL_AUTONOMOUS_SCORES);
    setOperationHistory(INITIAL_OPERATION_HISTORY);
    setDetectedAnomalies([]);
    setPersistenceMode('demo_seed');
    blockchainService.restoreDemoLedger();
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());
    setTelemetry((prev) => ({ ...prev, persistenceMode: 'demo_seed' }));
  };

  const handleMarkLessonComplete = (lessonId: string) => {
    setCompletedLessons((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
  };

  const handleRecordQuizScore = (lessonId: string, passed: boolean) => {
    setQuizScores((prev) => ({ ...prev, [lessonId]: passed }));
  };

  const handleCompleteAll100 = () => {
    setCompletedLessons(ACADEMY_LESSONS.map((l) => l.id));
    const allPassed: Record<string, boolean> = {};
    ACADEMY_LESSONS.forEach((l) => {
      allPassed[l.id] = true;
    });
    setQuizScores(allPassed);
  };

  const handleCertificateMinted = (txId: string, blockNumber: number, hash: string) => {
    const issuedAt = new Date().toLocaleString('es-DO');
    setCertificateTx({ txId, blockNumber, hash, issuedAt });
    setBlocks(blockchainService.getBlocks());
    setTransactions(blockchainService.getTransactions());

    const log: SecurityAuditLog = {
      id: 'log-' + Date.now(),
      timestamp: issuedAt,
      usuario_id: currentUser.id,
      usuario_nombre: currentUser.nombre,
      rol: currentUser.rol,
      ip_origen: '190.166.45.12 (Santo Domingo, RD)',
      accion: 'CERTIFICADO_ACADEMIA_BLOCKCHAIN',
      modulo: 'academy-service',
      resultado: 'AUTORIZADO',
      hash_evento: hash,
      mfa_utilizado: currentUser.mfa_activo,
    };
    setAuditLogs((prev) => [log, ...prev]);
  };

  // Run AI Auto-Optimizer on plugins
  const handleRunAIOptimizer = async () => {
    if (isReadOnlyUser) return;
    setIsAiOptimizing(true);
    await new Promise((r) => setTimeout(r, 1200));

    // Update plugins with AI heuristic updates
    const updatedPlugins = plugins.map((p) => ({
      ...p,
      version: p.version.replace(/\.0$/, '.1'),
      ultima_actualizacion: new Date().toLocaleString('es-DO'),
      mejora_ia: `${p.mejora_ia} [Actualizado y verificado por Gemini AI Developer]`,
    }));

    setPlugins(updatedPlugins);
    setIsAiOptimizing(false);

    // Commit to Hyperledger Fabric
    await blockchainService.commitTransaction(
      'ACTUALIZAR_HALLAZGO',
      branding.developerName,
      'ADMIN_DEVELOPER',
      'PluginOptimizer:AutoOptimize',
      'Auto-optimización tecnológica de complementos con IA Gemini',
      JSON.stringify(updatedPlugins)
    );
    setBlocks(blockchainService.getBlocks());
  };

  const handleOpenFindingEditor = (finding: FindingRecord) => {
    setActiveFindingForEdit(finding);
    setIsFindingCrudModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Institutional Top Navigation Header */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentUser={currentUser}
        allUsers={allUsers}
        onSwitchUser={(user) => setCurrentUser(user)}
        onOpenUserModal={() => setIsUserModalOpen(true)}
        branding={branding}
        onOpenBrandingModal={() => {
          if (!isReadOnlyUser) setIsBrandingModalOpen(true);
        }}
        onDownloadZip={handleDownloadZip}
        onPublishOnline={() => setIsPublishOnlineModalOpen(true)}
        onOpenFindingCrudModal={() => {
          setActiveFindingForEdit(findings[0]);
          setIsFindingCrudModalOpen(true);
        }}
        lang={lang}
        setLang={setLang}
        currency={currency}
        setCurrency={setCurrency}
        blocksCount={blocks[0]?.block_number || 1}
        telemetry={telemetry}
        onOpenSystemStatusModal={() => setIsSystemStatusModalOpen(true)}
        readOnly={isReadOnlyUser}
      />

      {/* Read-Only Banner for USUARIO_CONSULTA / CIUDADANO */}
      {isReadOnlyUser && (
        <div className="bg-amber-950/60 border-b border-amber-800/70 text-amber-200 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>
                <strong>Modo Solo Consulta ({currentUser.email}):</strong> Puede consultar auditorías, hallazgos y reportes sin modificar ni borrar datos del sistema. Sí puede reportar errores o sugerir mejoras (inmutables).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentTab('access')}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] self-start sm:self-auto flex-shrink-0"
            >
              Reportar Error o Mejora
            </button>
          </div>
        </div>
      )}

      {/* Main App Content View Switcher */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentTab === 'dashboard' && (
          <DashboardView
            audits={audits}
            findings={findings}
            currency={currency}
            lang={lang}
            onNavigateTab={setCurrentTab}
            onSelectAudit={(audit) => {
              setInitialReportAudit(audit);
              setCurrentTab('audits');
            }}
            qualityGlobalScore={calculateWeightedQualityScore(qualityScores)}
            persistenceMode={persistenceMode}
            onOpenSystemStatusModal={() => setIsSystemStatusModalOpen(true)}
          />
        )}

        {currentTab === 'guide' && (
          <GuideAndOperationsView
            branding={branding}
            currentUser={currentUser}
            currency={currency}
            audits={audits}
            findings={findings}
            evidences={evidences}
            replies={replies}
            qualityScores={qualityScores}
            completedLessons={completedLessons}
            quizScores={quizScores}
            operationHistory={operationHistory}
            detectedAnomalies={detectedAnomalies}
            lastDbSavedAt={lastDbSavedAt}
            dbSyncLoading={dbSyncLoading}
            dbStatusMessage={dbStatusMessage}
            onAddHistory={handleAddHistory}
            onUpdateHistory={handleUpdateHistory}
            onDeleteHistory={handleDeleteHistory}
            onSyncHistoryToDb={handleSyncHistoryToDb}
            onReloadHistoryFromDb={handleReloadHistoryFromDb}
            onUpdateAnomalies={setDetectedAnomalies}
            onRunAIDetectAnomalies={handleRunAIDetectAnomalies}
            onNavigateTab={setCurrentTab}
            onOpenReportCategory={handleOpenReportCategory}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'audits' && (
          <AuditsView
            audits={audits}
            findings={findings}
            onAddAudit={handleAddAudit}
            currency={currency}
            lang={lang}
            onOpenFindingWithAudit={handleOpenFindingWithAudit}
            onGenerateReport={handleGenerateReport}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'findings' && (
          <FindingsView
            findings={findings}
            audits={audits}
            evidences={evidences}
            onAddFinding={handleAddFinding}
            onAddEvidence={handleAddEvidence}
            onOpenFindingEditor={handleOpenFindingEditor}
            currency={currency}
            lang={lang}
            preselectedAuditId={preselectedAuditForFinding}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'quality' && (
          <QualityControlView
            branding={branding}
            audits={audits}
            findings={findings}
            qualityScores={qualityScores}
            appliedImprovements={appliedImprovements}
            tmEvidenceFiles={tmEvidenceFiles}
            officialReports={officialReports}
            officialReportAnalysis={officialReportAnalysis}
            onUpdateScore={handleUpdateQualityScore}
            onAttachTmEvidence={handleAttachTmEvidence}
            onRemediateAll100={handleRemediateAll100}
            onResetQualityBaseline={handleResetQualityBaseline}
            onAddOfficialReport={(rep) => {
              if (!isReadOnlyUser) setOfficialReports((prev) => [rep, ...prev]);
            }}
            onSetOfficialAnalysis={(analysis) => {
              setOfficialReportAnalysis(analysis);
              setBlocks(blockchainService.getBlocks());
              setTransactions(blockchainService.getTransactions());
            }}
            onApplyOfficialScoresToDimensions={(scores) => {
              if (isReadOnlyUser) return;
              setQualityScores(scores);
              setAppliedImprovements({});
            }}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'plugins' && (
          <PluginsView
            plugins={plugins}
            onAddPlugin={(p) => {
              if (!isReadOnlyUser) setPlugins([...plugins, p]);
            }}
            onUpdatePlugin={(p) => {
              if (!isReadOnlyUser) setPlugins(plugins.map((x) => (x.id === p.id ? p : x)));
            }}
            onDeletePlugin={(id) => {
              if (!isReadOnlyUser) setPlugins(plugins.filter((x) => x.id !== id));
            }}
            onRunAIOptimizer={handleRunAIOptimizer}
            branding={branding}
            onDownloadZip={handleDownloadZip}
            onPublishOnline={() => setIsPublishOnlineModalOpen(true)}
            isAiOptimizing={isAiOptimizing}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'academy' && (
          <AcademyView
            branding={branding}
            currentUser={currentUser}
            completedLessons={completedLessons}
            quizScores={quizScores}
            onMarkLessonComplete={handleMarkLessonComplete}
            onRecordQuizScore={handleRecordQuizScore}
            onCompleteAll100={handleCompleteAll100}
            onCertificateMinted={handleCertificateMinted}
            certificateTx={certificateTx}
          />
        )}

        {currentTab === 'entity' && (
          <AuditedEntityPortal
            audits={audits}
            findings={findings}
            replies={replies}
            onAddReply={handleAddReply}
            currency={currency}
            lang={lang}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'supervisor' && (
          <SupervisorPortal
            audits={audits}
            findings={findings}
            replies={replies}
            onUpdateAuditFirmas={handleUpdateAuditFirmas}
            onUpdateReplyVerdict={handleUpdateReplyVerdict}
            currency={currency}
            lang={lang}
            readOnly={isReadOnlyUser}
          />
        )}

        {currentTab === 'citizen' && (
          <CitizenPortal
            audits={audits}
            findings={findings}
            currency={currency}
            lang={lang}
            onDownloadReport={(audit) => handleGenerateReport(audit, 'financiero')}
          />
        )}

        {currentTab === 'blockchain' && (
          <BlockchainExplorer blocks={blocks} transactions={transactions} />
        )}

        {currentTab === 'reports' && (
          <ReportsView
            audits={audits}
            findings={findings}
            evidences={evidences}
            replies={replies}
            branding={branding}
            currency={currency}
            lang={lang}
            initialSelectedAudit={initialReportAudit}
            initialReportType={initialReportType}
            qualityScores={qualityScores}
            officialReportAnalysis={officialReportAnalysis}
            operationHistory={operationHistory}
            detectedAnomalies={detectedAnomalies}
            completedLessons={completedLessons}
            quizScores={quizScores}
          />
        )}

        {currentTab === 'access' && (
          <AccessAndSupportView
            currentUser={currentUser}
            allUsers={allUsers}
            onSwitchUser={(user) => setCurrentUser(user)}
            onAddUser={handleAddUser}
            onGrantFullAccess={handleGrantFullAccess}
            accessRequests={accessRequests}
            onSubmitAccessRequest={handleSubmitAccessRequest}
            onReviewAccessRequest={handleReviewAccessRequest}
            feedbackReports={feedbackReports}
            onSubmitFeedback={handleSubmitFeedback}
            onSolveFeedback={handleSolveFeedback}
            isReadOnlyUser={isReadOnlyUser}
            isAdminUser={isAdminUser}
          />
        )}

        {currentTab === 'architecture' && <ArchitectureView />}
      </main>

      {/* Security, User Profile, Support Key History & 2FA Modal */}
      <UserSecurityModal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        currentUser={currentUser}
        allUsers={allUsers}
        onUpdateUser={handleUpdateUser}
        onAddUser={handleAddUser}
        auditLogs={auditLogs}
        readOnly={isReadOnlyUser}
      />

      {/* Branding and Developer Information Customizer Modal */}
      <BrandingModal
        isOpen={isBrandingModalOpen}
        onClose={() => setIsBrandingModalOpen(false)}
        branding={branding}
        onUpdateBranding={(newBranding) => {
          if (!isReadOnlyUser) setBranding(newBranding);
        }}
      />

      {/* In-Screen Findings Manager & Automatic Version Folder Modal */}
      <FindingCrudModal
        isOpen={isFindingCrudModalOpen}
        onClose={() => setIsFindingCrudModalOpen(false)}
        findings={findings}
        onUpdateFinding={handleUpdateFinding}
        onDeleteFinding={handleDeleteFinding}
        currency={currency}
        developerName={branding.developerName}
        readOnly={isReadOnlyUser}
      />

      {/* Publish Online Modal */}
      <PublishOnlineModal
        isOpen={isPublishOnlineModalOpen}
        onClose={() => setIsPublishOnlineModalOpen(false)}
        branding={branding}
      />

      {/* Full Online & Real-Data Mode Modal */}
      <SystemStatusModal
        isOpen={isSystemStatusModalOpen}
        onClose={() => setIsSystemStatusModalOpen(false)}
        telemetry={telemetry}
        onRefreshTelemetry={refreshOnlineTelemetry}
        counts={{
          audits: audits.length,
          findings: findings.length,
          evidences: evidences.length,
          replies: replies.length,
          officialReports: officialReports.length,
          blocks: blocks.length,
        }}
        onPurgeDemoAndRunReal={handlePurgeDemoAndRunReal}
        onRestoreDemoData={handleRestoreDemoData}
        readOnly={isReadOnlyUser}
      />

      {/* Institutional Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950/80 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 flex-wrap">
                <span className="font-bold text-white tracking-wide">
                  SITA-BLOCKCHAIN
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-amber-400 font-semibold">
                  {branding.companyName}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-300 font-mono">
                  Desarrollador: {branding.developerName} ({branding.developerContact})
                </span>
              </div>
              <p className="text-slate-400 text-[11px] max-w-2xl">
                Plataforma de Auditoría Forense y Gubernamental con Custodia Digital, Trazabilidad Inmutable con Hyperledger Fabric y Normas Internacionales de Entidades Fiscalizadoras Superiores (ISSAI / INTOSAI).
              </p>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Zero Trust • ISO 27001 • PKI X.509 INDOTEL</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-900/80 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-500">
            <div className="flex flex-wrap gap-3">
              <span>Ley 10-04 (Cámara de Cuentas)</span>
              <span>•</span>
              <span>Ley 340-06 (Compras Públicas)</span>
              <span>•</span>
              <span>Ley 126-02 (Firma Digital)</span>
              <span>•</span>
              <span>Ley 172-13 (Protección de Datos)</span>
              <span>•</span>
              <span>Ley 200-04 (Libre Acceso)</span>
              <span>•</span>
              <span>NORTIC A2/A3/E1</span>
            </div>
            <span>© 2025-2026 {branding.companyName}. Desarrollador: {branding.developerName} • {branding.developerContact}.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
