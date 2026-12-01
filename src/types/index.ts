export type UserRole = 
  | 'AUDITOR_CCRD' 
  | 'SUPERVISOR_CCRD' 
  | 'DIRECTOR_CCRD' 
  | 'ENTIDAD_AUDITADA' 
  | 'CIUDADANO' 
  | 'ADMIN_DEVELOPER'
  | 'ADMIN_SISTEMA'
  | 'COLABORADOR'
  | 'USUARIO_CONSULTA';

export interface DeveloperKeyHistory {
  id: string;
  fecha: string;
  modificado_por: string;
  motivo_soporte: string;
  hash_anterior: string;
  clave_temporal_soporte: string;
  expira: string;
  estado: 'Activa' | 'Revocada' | 'Expirada';
}

export interface UserProfile {
  id: string;
  nombre: string;
  email: string;
  cargo: string;
  institucion: string;
  rol: UserRole;
  mfa_activo: boolean;
  mfa_codigo_actual?: string;
  ultimo_acceso: string;
  historico_claves: DeveloperKeyHistory[];
  certificado_x509_valido: boolean;
  avatar_url?: string;
}

export type AuditType = 
  | 'Auditoría Financiera' 
  | 'Auditoría de Cumplimiento' 
  | 'Auditoría de Gestión' 
  | 'Auditoría Forense' 
  | 'Investigación Especial';

export type AuditStatus = 
  | 'Planificación' 
  | 'En Ejecución' 
  | 'En Réplicas' 
  | 'En Aprobación Pleno' 
  | 'Informe Definitivo Publicado';

export interface AuditRecord {
  id: string;
  codigo: string;
  nombre: string;
  entidad: string;
  siglas: string;
  sector: string;
  tipo: AuditType;
  fecha_inicio: string;
  fecha_fin: string;
  periodo_auditado: string;
  estado: AuditStatus;
  monto_examinado: number;
  monto_observado: number;
  monto_recuperado: number;
  auditor_lider: string;
  supervisor: string;
  blockchain_tx_id: string;
  bloque_genesis: number;
  hallazgos_count: number;
  recomendaciones_count: number;
  cumplimiento_pct: number;
  firmas: {
    auditor: boolean;
    supervisor: boolean;
    director: boolean;
    pleno: boolean;
  };
}

export interface BrandingConfig {
  brandMode: 'BALDERA_SANTOS' | 'CAMARA_DE_CUENTAS';
  companyName: string;
  companyShort: string;
  subtitle: string;
  developerName: string;
  developerContact: string;
  developerEmail: string;
  developerRole: string;
  institutionLocation: string;
  githubUrl?: string;
}

export interface FindingVersion {
  version: string;
  timestamp: string;
  modificado_por: string;
  motivo_cambio: string;
  titulo: string;
  condicion: string;
  criterio: string;
  causa: string;
  efecto: string;
  recomendacion: string;
  riesgo: RiskLevel;
  monto_observado: number;
  hash_version: string;
}

export interface TechnologicalPlugin {
  id: string;
  nombre: string;
  version: string;
  categoria: 'Auditoría Forense' | 'Seguridad Zero Trust' | 'Interoperabilidad DGCP' | 'Motor IA Gemini' | 'Cumplimiento Normativo';
  descripcion: string;
  activo: boolean;
  ultima_actualizacion: string;
  mejora_ia: string;
  impacto: 'Alto' | 'Crítico' | 'Estratégico';
}

export type RiskLevel = 'Crítico' | 'Alto' | 'Medio' | 'Bajo';

export interface FindingRecord {
  id: string;
  auditoria_id: string;
  codigo: string;
  titulo: string;
  condicion: string;
  criterio: string;
  causa: string;
  efecto: string;
  recomendacion: string;
  riesgo: RiskLevel;
  monto_observado: number;
  estado: 'Abierto' | 'Notificado' | 'En Réplica' | 'Validado' | 'Cerrado';
  fecha_registro: string;
  blockchain_hash: string;
  tx_id: string;
  bloque_numero: number;
  evidencias_count: number;
  replica_registrada: boolean;
  dictamen_replica?: 'Aceptada' | 'Parcialmente aceptada' | 'No aceptada';
  version_actual?: string;
  historico_versiones?: FindingVersion[];
}

export interface DigitalSignatureInfo {
  firmante: string;
  cargo: string;
  institucion: string;
  algoritmo: 'RSA-4096 / SHA-256' | 'ECDSA-secp256r1';
  serial_certificado: string;
  emisor_ac: string; // e.g. 'AC Raíz del Estado Dominicano - INDOTEL'
  fecha_firma: string;
  sello_tiempo_rfc3161: string;
  valida: boolean;
}

export interface DigitalEvidence {
  id: string;
  hallazgo_id: string;
  codigo_evidencia: string;
  documento_nombre: string;
  tamano_bytes: number;
  tamano_formateado: string;
  tipo_mime: string;
  categoria: 'Comprobante de Pago' | 'Contrato' | 'Acta de Recepción' | 'Informe Pericial' | 'Correspondencia' | 'Registro Contable';
  sha256: string;
  sha512: string;
  timestamp_rfc3161: string;
  firma_digital: DigitalSignatureInfo;
  blockchain_id: string;
  nodo_custodia: string;
  estado_custodia: 'Cadena de Custodia Intacta' | 'Sello Criptográfico Válido' | 'Inmutable en Ledger';
  fecha_subida: string;
  subido_por: string;
}

export interface AuditReply {
  id: string;
  hallazgo_id: string;
  entidad_nombre: string;
  fecha_radicacion: string;
  representante_legal: string;
  cargo_representante: string;
  texto_replica: string;
  evidencias_adjuntas: string[];
  dictamen_supervisor: 'Pendiente de Evaluación' | 'Aceptada' | 'Parcialmente aceptada' | 'No aceptada';
  fundamentacion_dictamen?: string;
  fecha_dictamen?: string;
  supervisor_responsable?: string;
  ajuste_monto?: number;
  tx_id: string;
  blockchain_hash: string;
}

export interface RecommendationRecord {
  id: string;
  hallazgo_id: string;
  auditoria_id: string;
  codigo: string;
  descripcion: string;
  responsable_entidad: string;
  plazo_dias: number;
  fecha_limite: string;
  porcentaje_avance: number;
  estado: 'Pendiente' | 'En Implementación' | 'Cumplida' | 'Vencida';
  plan_accion_aprobado: boolean;
  ultima_actualizacion: string;
  tx_id: string;
}

export interface BlockchainTransaction {
  tx_id: string;
  block_number: number;
  timestamp: string;
  accion: 
    | 'CREAR_AUDITORIA' 
    | 'CREAR_HALLAZGO' 
    | 'ACTUALIZAR_HALLAZGO'
    | 'REGISTRAR_EVIDENCIA' 
    | 'VALIDAR_EVIDENCIA'
    | 'RADICAR_REPLICA' 
    | 'DICTAMINAR_REPLICA' 
    | 'FIRMAR_X509' 
    | 'CREAR_RECOMENDACION'
    | 'CERRAR_HALLAZGO'
    | 'CERTIFICAR_ACADEMIA'
    | 'RESET_MODO_REAL'
    | 'SUBSANAR_CALIDAD'
    | 'ANALIZAR_INFORME_OFICIAL'
    | 'APROBAR_ACCESO_USUARIO'
    | 'REPORTAR_ERROR_MEJORA'
    | 'SOLUCIONAR_ERROR'
    | 'GUARDAR_HISTORICO_DB'
    | 'DETECTAR_ANOMALIA';
  usuario: string;
  rol: string;
  nodo_peer: string;
  payload_hash: string;
  smart_contract: string;
  estado: 'COMMITTED' | 'VALIDATED';
  detalles: string;
}

export interface AcademyQuizQuestion {
  pregunta: string;
  opciones: string[];
  correctaIndex: number;
  explicacion: string;
}

export interface AcademyLesson {
  id: string;
  moduloId: 'mod-1' | 'mod-2';
  numero: number;
  titulo: string;
  duracionMin: number;
  duracionLabel: string;
  resumenEjecutivo: string;
  aplicacionGobiernoRD: string;
  puntosClave: string[];
  conceptosTecnicos: string[];
  quiz: AcademyQuizQuestion;
}

export interface AcademyModule {
  id: 'mod-1' | 'mod-2';
  codigo: string;
  titulo: string;
  subtitulo: string;
  resumenDuracion: string;
  totalClases: number;
  totalHoras: string;
  objetivoGeneral: string;
}

export interface BlockchainBlock {
  block_number: number;
  block_hash: string;
  previous_hash: string;
  merkle_root: string;
  timestamp: string;
  tx_count: number;
  validator_peer: string;
  size_kb: number;
  transacciones: BlockchainTransaction[];
}

export interface PeerNode {
  id: string;
  nombre: string;
  endpoint: string;
  institucion: string;
  rol_red: 'Anchor Peer (Líder)' | 'Endorsing Peer' | 'Commit Peer' | 'Auditor Read-Only Peer';
  estado: 'ONLINE' | 'SYNCED';
  bloques_sincronizados: number;
  latencia_ms: number;
  certificado_tls: string;
}

export interface SecurityAuditLog {
  id: string;
  timestamp: string;
  usuario_id: string;
  usuario_nombre: string;
  rol: string;
  ip_origen: string;
  accion: string;
  modulo: string;
  resultado: 'AUTORIZADO' | 'ADVERTENCIA' | 'BLOQUEADO' | '2FA_EXITOSO';
  hash_evento: string;
  mfa_utilizado: boolean;
}

export type SupportedLanguage = 'es' | 'en';
export type SupportedCurrency = 'DOP' | 'USD' | 'EUR';

export type QualityDimensionId =
  | 'DIM-01'
  | 'DIM-02'
  | 'DIM-03'
  | 'DIM-04'
  | 'DIM-05'
  | 'DIM-06';

export interface QualityDimensionConfig {
  id: QualityDimensionId;
  nombre: string;
  peso: number;
  campo_afectado: string;
  brecha_detectada: string;
  accion_automatica: boolean;
  mejora_ia: string;
}

export interface OfficialRectorReport {
  id: string;
  organoRector:
    | 'Contraloría General de la República (CGR)'
    | 'Cámara de Cuentas de la República Dominicana (CCRD)'
    | 'Dirección General de Contrataciones Públicas (DGCP)';
  tipoDocumento:
    | 'Informe Previo de Control Interno (CGR)'
    | 'Informe Definitivo Publicado (CCRD)'
    | 'Informe Especial / Forense'
    | 'Papel de Trabajo TeamMate+';
  codigoOficial: string;
  entidad: string;
  periodo: string;
  fechaPublicacion: string;
  urlReferencia?: string;
  contenidoTexto: string;
  esOficialReferencia?: boolean;
}

export interface OfficialReportAnalysisResult {
  organoRector: string;
  codigoOficial: string;
  resumenComparativo: string;
  hallazgosReincidentes: string[];
  brechasNormativas: string[];
  notasSugeridasPorDimension: Record<QualityDimensionId, number>;
  observacionesPorDimension: Record<QualityDimensionId, string>;
  puntuacionGlobalCalculada: number;
  dictamenConsistencia:
    | 'Conforme con Órganos Rectores'
    | 'Requiere Subsanación Prioritaria'
    | 'Brecha Crítica Detectada';
  recomendacionesPriorizadas: string[];
  fechaAnalisis: string;
  engine?: string;
}

export interface OnlineTelemetryStatus {
  browserOnline: boolean;
  serverOnline: boolean;
  aiEngineOnline: boolean;
  aiModel: string;
  latencyMs: number;
  isHttps: boolean;
  originUrl: string;
  lastChecked: string;
  persistenceMode: 'real_clean' | 'demo_seed';
}

export interface AccessRequestRecord {
  id: string;
  nombre: string;
  email: string;
  institucion: string;
  cargo: string;
  motivo: string;
  fechaSolicitud: string;
  estado: 'Pendiente' | 'Aprobado' | 'Rechazado';
  revisadoPor?: string;
  fechaRevision?: string;
  rolAsignado?: UserRole;
}

export interface FeedbackReportRecord {
  id: string;
  tipo: 'Error del Sistema' | 'Aporte de Mejora';
  moduloAfectado: string;
  titulo: string;
  descripcion: string;
  reportadoPorNombre: string;
  reportadoPorEmail: string;
  reportadoPorRol: UserRole;
  fechaReporte: string;
  estado: 'Abierto' | 'En Análisis' | 'Solución Real Aplicada';
  solucionReal?: string;
  resueltoPor?: string;
  fechaSolucion?: string;
  blockchainHash: string;
  inmutableNoBorrable: true;
}

export type OperationFlowStage =
  | '01. Apertura'
  | '02. Hallazgos e Evidencias'
  | '03. Réplicas Entidad'
  | '04. Dictamen y Firmas PKI'
  | '05. Calidad 6D y Órganos Rectores'
  | '06. Academia 100/100'
  | '07. Reportes y Publicación';

export interface OperationHistoryRecord {
  id: string;
  codigoOperacion: string;
  fechaHora: string;
  modulo: string;
  etapaFlujo: OperationFlowStage;
  accion: string;
  entidad: string;
  responsable: string;
  rol: UserRole;
  montoInvolucrado: number;
  puntajeProgreso: number;
  estado: 'Completada' | 'En Revisión' | 'Anomalía Detectada' | 'Corregida';
  notas: string;
  guardadoEnDb: boolean;
  ultimaEdicion?: string;
  hashOperacion: string;
}

export interface AnomalyFinding {
  id: string;
  codigo: string;
  severidad: 'Crítica' | 'Alta' | 'Media';
  origen: 'Reglas Determinísticas' | 'Motor Gemini AI';
  moduloDestino: string;
  titulo: string;
  descripcion: string;
  impacto: string;
  recomendacionCorreccion: string;
  referenciaId?: string;
  resuelta: boolean;
  detectadaEn: string;
}

export type SystemReportCategory =
  | 'financiero'
  | 'legal'
  | 'forense'
  | 'calidad_6d'
  | 'historico_anomalias'
  | 'academia_gobiernos'
  | 'ejecutivo_integral';



