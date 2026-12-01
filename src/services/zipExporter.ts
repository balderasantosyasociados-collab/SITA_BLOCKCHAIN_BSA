import JSZip from 'jszip';
import {
  AuditRecord,
  FindingRecord,
  DigitalEvidence,
  AuditReply,
  BrandingConfig,
  TechnologicalPlugin,
  QualityDimensionId,
  OfficialReportAnalysisResult,
  FeedbackReportRecord,
  AccessRequestRecord,
  OperationHistoryRecord,
  AnomalyFinding,
} from '../types';
import { ACADEMY_MODULES, ACADEMY_LESSONS } from './academyData';
import { STREAMLIT_QUALITY_SCRIPT } from './qualityDimensionsData';

export async function generateAndDownloadProjectZip(params: {
  branding: BrandingConfig;
  audits: AuditRecord[];
  findings: FindingRecord[];
  evidences: DigitalEvidence[];
  replies: AuditReply[];
  plugins: TechnologicalPlugin[];
  blocksCount: number;
  academySummary?: {
    completedLessons: string[];
    quizScores: Record<string, boolean>;
    certificateTx?: { txId: string; blockNumber: number; hash: string; issuedAt: string } | null;
  };
  qualitySummary?: {
    qualityScores: Record<QualityDimensionId, number>;
    globalScore: number;
    appliedImprovements: Partial<Record<QualityDimensionId, string>>;
    officialReportAnalysis: OfficialReportAnalysisResult | null;
    persistenceMode: string;
  };
  feedbackReports?: FeedbackReportRecord[];
  accessRequests?: AccessRequestRecord[];
  operationHistory?: OperationHistoryRecord[];
  detectedAnomalies?: AnomalyFinding[];
}): Promise<void> {
  const zip = new JSZip();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const folderName = `SITA_BLOCKCHAIN_${params.branding.companyShort}_${timestamp}`;
  const root = zip.folder(folderName) || zip;

  // 1. Developer and Firm Profile
  const devInfo = `=============================================================================
SITA-BLOCKCHAIN - SISTEMA INTEGRAL DE TRAZABILIDAD DE AUDITORÍAS CON BLOCKCHAIN
FIRMA CONSULTORA & AUDITORÍA FORENSE: ${params.branding.companyName.toUpperCase()}
=============================================================================

DATOS DEL DESARROLLADOR Y ARQUITECTO PRINCIPAL:
-----------------------------------------------------------------------------
Desarrollador Principal: ${params.branding.developerName}
Rol Institucional:        ${params.branding.developerRole}
Teléfono / Contacto:     ${params.branding.developerContact}
Correo Electrónico:      ${params.branding.developerEmail}
Ubicación / Jurisdicción: ${params.branding.institutionLocation}

DESCRIPCIÓN DE LA PLATAFORMA:
-----------------------------------------------------------------------------
Plataforma de Auditoría Gubernamental y Forense con trazabilidad inmutable
en Blockchain Hyperledger Fabric, Inteligencia Artificial Gemini para análisis
normativo de normas ISSAI 100/200/300/400, Ley 10-04, Ley 340-06 y Ley 126-02.

CARPETA AUTOMÁTICA Y TRAZABILIDAD:
-----------------------------------------------------------------------------
Cada hallazgo e informe cuenta con histórico de versiones auditables,
hashes criptográficos SHA-256 / SHA-512 y sellos de tiempo RFC 3161.

Fecha de Exportación:    ${new Date().toLocaleString('es-DO')}
Bloques en Ledger:       ${params.blocksCount}
=============================================================================`;

  root.file('00_DESARROLLADOR_Y_FIRMA_LIC_PEDRO_BALDERA.txt', devInfo);

  // 2. Audits JSON
  root.file(
    '01_EXPEDIENTES_AUDITORIAS.json',
    JSON.stringify(params.audits, null, 2)
  );

  // 3. ISSAI Findings with complete version history
  root.file(
    '02_HALLAZGOS_ISSAI_CON_HISTORICO_VERSIONES.json',
    JSON.stringify(params.findings, null, 2)
  );

  // 4. Digital Evidence Cryptographic Proofs
  root.file(
    '03_CUSTODIA_DIGITAL_EVIDENCIAS_SHA256_SHA512.json',
    JSON.stringify(params.evidences, null, 2)
  );

  // 5. Replies & Gemini AI Verdicts
  root.file(
    '04_REPLICAS_Y_DICTAMENES_IA_GEMINI.json',
    JSON.stringify(params.replies, null, 2)
  );

  // 6. Technological Plugins & Auto-Optimizer
  root.file(
    '05_COMPLEMENTOS_TECNOLOGICOS_OPTIMIZADOS.json',
    JSON.stringify(params.plugins, null, 2)
  );

  // 7. CSV Export for Excel interoperability (NORTIC A3)
  const csvRows = [
    [
      'Codigo_Auditoria',
      'Codigo_Hallazgo',
      'Version',
      'Titulo',
      'Riesgo',
      'Monto_Observado_DOP',
      'Estado',
      'Hash_Blockchain',
      'Desarrollador_Soporte',
    ].join(','),
  ];

  params.findings.forEach((f) => {
    csvRows.push(
      [
        `"${f.auditoria_id}"`,
        `"${f.codigo}"`,
        `"${f.version_actual || 'v1.0'}"`,
        `"${f.titulo.replace(/"/g, '""')}"`,
        `"${f.riesgo}"`,
        f.monto_observado,
        `"${f.estado}"`,
        `"${f.blockchain_hash}"`,
        `"${params.branding.developerName} (${params.branding.developerContact})"`,
      ].join(',')
    );
  });

  root.file('06_TABLA_GENERAL_EXCEL_CSV.csv', '\uFEFF' + csvRows.join('\n'));

  if (params.academySummary) {
    root.file(
      '07_ACADEMIA_BLOCKCHAIN_GOBIERNOS.json',
      JSON.stringify(
        {
          programa: 'Módulos de la Academia Blockchain para Gobiernos',
          modulos: ACADEMY_MODULES,
          clases: ACADEMY_LESSONS.map((l) => ({
            id: l.id,
            moduloId: l.moduloId,
            numero: l.numero,
            titulo: l.titulo,
            duracion: l.duracionLabel,
            duracionMinutos: l.duracionMin,
            completada: params.academySummary!.completedLessons.includes(l.id),
            evaluacionAprobada: !!params.academySummary!.quizScores[l.id],
          })),
          certificadoBlockchain: params.academySummary.certificateTx || null,
        },
        null,
        2
      )
    );
  }

  if (params.qualitySummary) {
    root.file(
      '08_CALIDAD_6_DIMENSIONES_Y_ORGANOS_RECTORES.json',
      JSON.stringify(params.qualitySummary, null, 2)
    );
    root.file('sita_calidad_dimensiones_streamlit.py', STREAMLIT_QUALITY_SCRIPT);
  }

  if (params.feedbackReports || params.accessRequests) {
    root.file(
      '09_REPORTES_ERRORES_MEJORAS_INMUTABLES_Y_ACCESO.json',
      JSON.stringify(
        {
          politica: 'Registro inmutable no borrable de errores y mejoras',
          reportesErroresMejoras: params.feedbackReports || [],
          solicitudesAcceso: params.accessRequests || [],
        },
        null,
        2
      )
    );
  }

  if (params.operationHistory || params.detectedAnomalies) {
    root.file(
      '10_HISTORICO_OPERACIONES_DB_Y_ANOMALIAS.json',
      JSON.stringify(
        {
          totalOperaciones: params.operationHistory?.length || 0,
          historicoOperaciones: params.operationHistory || [],
          anomaliasDetectadas: params.detectedAnomalies || [],
        },
        null,
        2
      )
    );
  }

  root.file(
    '11_GUIA_USO_0_A_100_Y_APORTES_SISTEMA.txt',
    `SITA-BLOCKCHAIN · GUÍA DINÁMICA 0 A 100 Y MANUAL INSTITUCIONAL
Firma: ${params.branding.companyName} | Desarrollador: ${params.branding.developerName} (${params.branding.developerContact})

1. PARA QUÉ SIRVE:
Garantiza integridad probatoria, custodia digital SHA-256/SHA-512, trazabilidad Hyperledger Fabric y evaluación inteligente Gemini AI en auditorías gubernamentales (ISSAI, INTOSAI, Ley 10-04, Ley 340-06, Ley 126-02, Ley 172-13, Ley 200-04).

2. CÓMO SE USA (0 -> 100):
- Paso 01: Apertura de Auditoría (Portal Auditor)
- Paso 02: Hallazgos ISSAI & Evidencias con Sello RFC 3161
- Paso 03: Radicación de Réplicas (Portal Entidad Auditada)
- Paso 04: Dictámenes IA y 4 Firmas PKI X.509
- Paso 05: Control de Calidad 6D (100/100) y Órganos Rectores (CGR / CCRD / TM+)
- Paso 06: Academia Blockchain para Gobiernos (Módulo 1: 6 clases + Módulo 2: 5 clases)
- Paso 07: Histórico en Base de Datos Online, Detector de Anomalías y Reportes PDF/CSV/ZIP.
`
  );

  // Generate ZIP blob and trigger browser download
  const blob = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `${params.branding.companyShort}_SITA_BLOCKCHAIN_${timestamp}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
}
