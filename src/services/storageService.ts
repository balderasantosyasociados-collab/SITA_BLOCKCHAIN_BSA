import {
  AuditRecord,
  FindingRecord,
  DigitalEvidence,
  AuditReply,
  SecurityAuditLog,
  BrandingConfig,
  TechnologicalPlugin,
  QualityDimensionId,
  OfficialRectorReport,
  OfficialReportAnalysisResult,
  UserProfile,
  AccessRequestRecord,
  FeedbackReportRecord,
  OperationHistoryRecord,
  AnomalyFinding,
} from '../types';

export interface PersistedAppState {
  mode: 'demo_seed' | 'real_clean';
  audits: AuditRecord[];
  findings: FindingRecord[];
  evidences: DigitalEvidence[];
  replies: AuditReply[];
  auditLogs: SecurityAuditLog[];
  branding: BrandingConfig;
  plugins: TechnologicalPlugin[];
  qualityScores: Record<QualityDimensionId, number>;
  appliedImprovements: Partial<Record<QualityDimensionId, string>>;
  tmEvidenceFiles: string[];
  officialReports: OfficialRectorReport[];
  officialReportAnalysis: OfficialReportAnalysisResult | null;
  completedLessons: string[];
  quizScores: Record<string, boolean>;
  certificateTx: { txId: string; blockNumber: number; hash: string; issuedAt: string } | null;
  allUsers?: UserProfile[];
  currentUserId?: string;
  accessRequests?: AccessRequestRecord[];
  feedbackReports?: FeedbackReportRecord[];
  operationHistory?: OperationHistoryRecord[];
  detectedAnomalies?: AnomalyFinding[];
  updatedAt: string;
}

const STORAGE_KEY = 'sita_blockchain_state_v2';

export function loadPersistedState(): PersistedAppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedAppState;
  } catch (err) {
    console.warn('Error reading persisted app state:', err);
    return null;
  }
}

export function savePersistedState(state: Omit<PersistedAppState, 'updatedAt'>): void {
  try {
    const payload: PersistedAppState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Error saving persisted app state:', err);
  }
}

export function clearPersistedState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('Error clearing persisted state:', err);
  }
}
