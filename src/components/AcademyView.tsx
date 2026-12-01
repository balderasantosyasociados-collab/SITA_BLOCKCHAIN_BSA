import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Play,
  Pause,
  CheckCircle2,
  BookOpen,
  Award,
  Sparkles,
  Layers,
  Shield,
  Clock,
  ChevronRight,
  Compass,
  Image as ImageIcon,
  X,
  Send,
  RotateCcw,
  FileCheck,
} from 'lucide-react';
import { AcademyLesson, BrandingConfig, UserProfile } from '../types';
import { ACADEMY_MODULES, ACADEMY_LESSONS } from '../services/academyData';
import { requestAIAcademyTutor, AcademyTutorResult } from '../services/aiService';
import { blockchainService } from '../services/blockchain';

interface AcademyViewProps {
  branding: BrandingConfig;
  currentUser: UserProfile;
  completedLessons: string[];
  quizScores: Record<string, boolean>;
  onMarkLessonComplete: (lessonId: string) => void;
  onRecordQuizScore: (lessonId: string, passed: boolean) => void;
  onCompleteAll100: () => void;
  onCertificateMinted: (txId: string, blockNumber: number, hash: string) => void;
  certificateTx?: { txId: string; blockNumber: number; hash: string; issuedAt: string } | null;
}

export const AcademyView: React.FC<AcademyViewProps> = ({
  branding,
  currentUser,
  completedLessons,
  quizScores,
  onMarkLessonComplete,
  onRecordQuizScore,
  onCompleteAll100,
  onCertificateMinted,
  certificateTx,
}) => {
  const [activeModuleId, setActiveModuleId] = useState<'mod-1' | 'mod-2'>('mod-1');
  const moduleLessons = ACADEMY_LESSONS.filter((l) => l.moduloId === activeModuleId);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(moduleLessons[0].id);

  // Sync selected lesson when switching module
  useEffect(() => {
    const firstInMod = ACADEMY_LESSONS.find((l) => l.moduloId === activeModuleId);
    if (firstInMod) {
      setSelectedLessonId(firstInMod.id);
    }
  }, [activeModuleId]);

  const currentModule = ACADEMY_MODULES.find((m) => m.id === activeModuleId)!;
  const currentLesson: AcademyLesson =
    ACADEMY_LESSONS.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  // Simulated Recorded Class Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPct, setPlaybackPct] = useState(18);

  useEffect(() => {
    setIsPlaying(false);
    setPlaybackPct(18);
  }, [selectedLessonId]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setPlaybackPct((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          onMarkLessonComplete(currentLesson.id);
          return 100;
        }
        return prev + 2;
      });
    }, 350);
    return () => clearInterval(timer);
  }, [isPlaying, currentLesson.id, onMarkLessonComplete]);

  // Quiz state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{ passed: boolean; text: string } | null>(null);

  useEffect(() => {
    setSelectedOption(null);
    setQuizFeedback(null);
  }, [selectedLessonId]);

  const handleCheckQuiz = () => {
    if (selectedOption === null) return;
    const passed = selectedOption === currentLesson.quiz.correctaIndex;
    onRecordQuizScore(currentLesson.id, passed);
    if (passed) {
      onMarkLessonComplete(currentLesson.id);
    }
    setQuizFeedback({
      passed,
      text: passed
        ? `Respuesta correcta. ${currentLesson.quiz.explicacion}`
        : `Respuesta incorrecta. Pista: ${currentLesson.quiz.explicacion}`,
    });
  };

  // Interactive Policy Decision Framework (Módulo 2)
  const [showDecisionTool, setShowDecisionTool] = useState(false);
  const [criteria, setCriteria] = useState({
    multiOrg: true,
    immutability: true,
    externalAudit: true,
    smartContracts: true,
    offChainPrivacy: true,
    publicVerification: true,
  });

  const positiveCount = Object.values(criteria).filter(Boolean).length;
  const decisionScore = Math.round((positiveCount / 6) * 100);

  // Gemini AI Tutor state
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorEntity, setTutorEntity] = useState('Cámara de Cuentas / DGCP');
  const [tutorResult, setTutorResult] = useState<AcademyTutorResult | null>(null);
  const [isTutorLoading, setIsTutorLoading] = useState(false);

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTutorLoading(true);
    try {
      const res = await requestAIAcademyTutor({
        moduleTitle: `${currentModule.codigo}: ${currentModule.titulo}`,
        lessonTitle: currentLesson.titulo,
        question:
          tutorQuestion.trim() ||
          `Explica cómo aplicar "${currentLesson.titulo}" en una auditoría gubernamental en República Dominicana.`,
        entityContext: tutorEntity,
      });
      setTutorResult(res);
    } finally {
      setIsTutorLoading(false);
    }
  };

  // Official curriculum slide preview modal
  const [showSlideModal, setShowSlideModal] = useState(false);

  // Mint Blockchain Certificate
  const [isMintingCert, setIsMintingCert] = useState(false);
  const totalLessons = ACADEMY_LESSONS.length; // 11 lessons
  const passedQuizzesCount = Object.values(quizScores).filter(Boolean).length;
  const overallScore = Math.round(
    ((completedLessons.length * 0.5 + passedQuizzesCount * 0.5) / totalLessons) * 100
  );

  const handleMintCertificate = async () => {
    setIsMintingCert(true);
    try {
      const payload = JSON.stringify({
        programa: 'Academia Blockchain para Gobiernos',
        modulos: ['Módulo 1: Fundamentos de Blockchain y la IA', 'Módulo 2: Blockchain en Todos los Sectores'],
        estudiante: currentUser.nombre,
        institucion: branding.companyName,
        calificacion: `${overallScore}/100`,
        desarrollador_soporte: `${branding.developerName} (${branding.developerContact})`,
        fecha: new Date().toISOString(),
      });

      const { tx, block } = await blockchainService.commitTransaction(
        'CERTIFICAR_ACADEMIA',
        currentUser.nombre,
        currentUser.rol,
        'AcademyChaincode:IssueGovCertificate',
        `Certificación Academia Blockchain para Gobiernos (${overallScore}/100) - ${currentUser.nombre}`,
        payload
      );

      onCertificateMinted(tx.tx_id, block.block_number, tx.payload_hash);
    } finally {
      setIsMintingCert(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Executive Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold">
            <GraduationCap className="w-4 h-4" />
            <span>Academia Blockchain para Gobiernos</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-300 font-normal">Producción Online 100/100</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-emerald-400 font-mono">11 Clases (~5.0 horas)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Módulos de Formación Ejecutiva en DLT, IA y Políticas Públicas
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Programa de especialización integrado en {branding.companyName} para auditores, reguladores y directivos públicos. Incluye simulador de clases grabadas, evaluaciones 100/100, marco de decisión DLT y certificación inmutable en Hyperledger Fabric.
          </p>
        </div>

        {/* Progress & Quick Actions */}
        <div className="flex flex-col sm:items-end gap-3 flex-shrink-0">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 min-w-[260px] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Puntuación Académica</span>
              <span className="font-mono font-bold text-amber-400 text-sm">{overallScore}/100</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400 transition-all duration-500"
                style={{ width: `${overallScore}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{completedLessons.length}/{totalLessons} clases</span>
              <span>{passedQuizzesCount}/{totalLessons} evaluaciones</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowSlideModal(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
              <span>Ver Programa Oficial</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDecisionTool(!showDecisionTool)}
              className="px-3.5 py-2 rounded-xl bg-indigo-900/70 hover:bg-indigo-800 text-indigo-100 border border-indigo-700/80 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>Marco de Decisión DLT</span>
            </button>

            {overallScore < 100 && (
              <button
                type="button"
                onClick={onCompleteAll100}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-amber-500/20"
                title="Aprobar y completar las 11 clases al 100/100"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Completar 100/100</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Module Switcher Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ACADEMY_MODULES.map((mod) => {
          const isActive = activeModuleId === mod.id;
          const modLessons = ACADEMY_LESSONS.filter((l) => l.moduloId === mod.id);
          const modDone = modLessons.filter((l) => completedLessons.includes(l.id)).length;

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => setActiveModuleId(mod.id)}
              className={`text-left p-5 rounded-xl border transition-all space-y-2 ${
                isActive
                  ? 'bg-blue-950/50 border-blue-500 shadow-lg shadow-blue-950/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`font-bold uppercase tracking-wider ${isActive ? 'text-amber-400' : 'text-blue-400'}`}>
                  {mod.codigo}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {modDone}/{mod.totalClases} completadas · {mod.totalHoras}
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{mod.titulo}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{mod.subtitulo}</p>
              <div className="text-[11px] text-blue-300 font-mono pt-1 border-t border-slate-800/80">
                *{mod.resumenDuracion}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Policy Decision Framework Drawer (Módulo 2 Class 1) */}
      {showDecisionTool && (
        <div className="bg-slate-900 border border-indigo-800/70 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-400" />
                <span>Marco de Decisión para Políticas Públicas (Evaluador de Viabilidad DLT)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Selecciona las condiciones institucionales de tu proyecto estatal para determinar la arquitectura recomendada.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDecisionTool(false)}
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { key: 'multiOrg', label: 'Participan múltiples entidades estatales sin confianza única' },
                { key: 'immutability', label: 'Se exige historial inmutable y no repudio legal (Ley 126-02)' },
                { key: 'externalAudit', label: 'Requiere fiscalización externa en tiempo real (CCRD / Contraloría)' },
                { key: 'smartContracts', label: 'Existen reglas presupuestarias o de compras automatizables (Ley 340-06)' },
                { key: 'offChainPrivacy', label: 'Separa datos sensibles off-chain para cumplir Ley 172-13' },
                { key: 'publicVerification', label: 'Ciudadanos pueden verificar documentos públicamente (Ley 200-04)' },
              ].map((item) => {
                const checked = criteria[item.key as keyof typeof criteria];
                return (
                  <label
                    key={item.key}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-blue-950/40 border-blue-700 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCriteria({ ...criteria, [item.key]: !checked })
                      }
                      className="mt-0.5 rounded"
                    />
                    <span className="leading-snug">{item.label}</span>
                  </label>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Índice de Idoneidad Blockchain
                </span>
                <div className="text-3xl font-black text-amber-400 font-mono mt-1">
                  {decisionScore}/100
                </div>
              </div>
              <div className="text-xs text-slate-300 space-y-1">
                <div className="font-bold text-emerald-400">
                  {decisionScore >= 65
                    ? 'Recomendado: Consorcio Hyperledger Fabric Permisionado'
                    : decisionScore >= 35
                    ? 'Recomendado: Arquitectura Híbrida Web2.5 con Sellado Hash'
                    : 'Recomendado: Base de Datos Relacional Tradicional (PostgreSQL)'}
                </div>
                <p className="text-[11px] text-slate-400">
                  Evaluado según metodología de la Academia Blockchain para Gobiernos y normas NORTIC.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content: Left Syllabus List + Right Active Lesson & AI Tutor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Sidebar: Lessons List */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Temario · {currentModule.codigo}
            </h3>
            <span className="text-[11px] font-mono text-amber-400">
              {moduleLessons.length} clases
            </span>
          </div>

          <div className="space-y-2">
            {moduleLessons.map((lesson) => {
              const isSelected = lesson.id === currentLesson.id;
              const isCompleted = completedLessons.includes(lesson.id);
              const isQuizPassed = quizScores[lesson.id] === true;

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all text-xs space-y-1.5 ${
                    isSelected
                      ? 'bg-blue-600/20 border-blue-500 text-white shadow-md'
                      : 'bg-slate-950/70 border-slate-800/80 text-slate-300 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-blue-400">
                      Clase {lesson.numero} · {lesson.duracionLabel}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      {isCompleted && (
                        <span className="text-emerald-400 flex items-center gap-0.5 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isQuizPassed ? '100%' : 'Vista'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="font-semibold text-white leading-snug">
                    {lesson.titulo}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Blockchain Certificate Issuance Card */}
          <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-amber-900/50 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-amber-400">
              <Award className="w-4 h-4" />
              <span>Certificación Blockchain Oficial</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Al completar el programa o alcanzar 100/100, emite tu certificado verificable en Hyperledger Fabric.
            </p>

            {certificateTx ? (
              <div className="p-2.5 rounded-lg bg-emerald-950/50 border border-emerald-800 text-[10px] font-mono text-emerald-300 space-y-1 break-all">
                <div className="font-bold text-emerald-400 font-sans">✓ Certificado Emitido en Ledger</div>
                <div>Tx: {certificateTx.txId}</div>
                <div>Bloque: #{certificateTx.blockNumber}</div>
                <div>Hash: {certificateTx.hash.substring(0, 28)}...</div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleMintCertificate}
                disabled={isMintingCert}
                className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isMintingCert ? 'Registrando en Ledger...' : 'Emitir Certificado en Blockchain'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Area: Interactive Lesson Player, Content, Quiz & Gemini Tutor */}
        <div className="lg:col-span-2 space-y-5">
          
          {/* Class Player & Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-mono text-amber-400">
                  {currentModule.codigo} · Clase {currentLesson.numero} de {currentModule.totalClases} · {currentLesson.duracionLabel} grabada
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {currentLesson.titulo}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onMarkLessonComplete(currentLesson.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 flex-shrink-0 transition-colors ${
                  completedLessons.includes(currentLesson.id)
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {completedLessons.includes(currentLesson.id) ? 'Clase Completada' : 'Marcar Completada'}
                </span>
              </button>
            </div>

            {/* Simulated Video Class Player */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 transition-colors"
                    aria-label={isPlaying ? 'Pausar clase' : 'Reproducir clase'}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Sesión Magistral Grabada · {currentLesson.duracionLabel}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Instructor: {branding.developerName} · {branding.companyName}
                    </div>
                  </div>
                </div>

                <span className="font-mono text-xs text-amber-400 font-bold">
                  {Math.round((playbackPct / 100) * currentLesson.duracionMin)}:00 / {currentLesson.duracionMin}:00
                </span>
              </div>

              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={playbackPct}
                  onChange={(e) => setPlaybackPct(Number(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>01. Fundamento Teórico</span>
                  <span>02. Arquitectura Técnica</span>
                  <span>03. Caso de Uso Público RD</span>
                </div>
              </div>
            </div>

            {/* Structured Lesson Content */}
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400 block">
                  Resumen Ejecutivo de la Clase
                </span>
                <p className="text-slate-200 leading-relaxed">{currentLesson.resumenEjecutivo}</p>
              </div>

              <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-900/50 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 block">
                  Aplicación Directa al Sector Público y Auditoría (RD / LATAM)
                </span>
                <p className="text-slate-200 leading-relaxed">{currentLesson.aplicacionGobiernoRD}</p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Puntos Clave de Aprendizaje
                </span>
                <ul className="space-y-1.5 text-slate-300">
                  {currentLesson.puntosClave.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300">Conceptos clave:</span>
                {currentLesson.conceptosTecnicos.map((c, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <span className="text-blue-300">{c}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Lesson Evaluation (Quiz) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span>Evaluación de Competencia (Clase {currentLesson.numero})</span>
              </h4>
              {quizScores[currentLesson.id] && (
                <span className="text-emerald-400 font-mono font-bold text-[11px]">
                  Aprobada 100/100
                </span>
              )}
            </div>

            <p className="font-semibold text-slate-100 text-xs sm:text-sm">
              {currentLesson.quiz.pregunta}
            </p>

            <div className="space-y-2">
              {currentLesson.quiz.opciones.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedOption(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedOption === idx
                      ? 'bg-blue-600/20 border-blue-500 text-white font-semibold'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {idx + 1}. {opt}
                </button>
              ))}
            </div>

            {quizFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  quizFeedback.passed
                    ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                    : 'bg-rose-950/50 border-rose-800 text-rose-200'
                }`}
              >
                {quizFeedback.text}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCheckQuiz}
                disabled={selectedOption === null}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-40 transition-colors"
              >
                Validar Respuesta
              </button>
            </div>
          </div>

          {/* Gemini AI Academy Tutor */}
          <div className="bg-slate-900 border border-blue-900/50 rounded-xl p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Tutor IA Gemini · Casos de Uso en Gobierno</span>
                </h4>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Consulta dudas técnicas o solicita casos prácticos de implementación en ministerios y órganos de control.
                </p>
              </div>
            </div>

            <form onSubmit={handleAskTutor} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    placeholder={`Pregunta sobre "${currentLesson.titulo}"...`}
                    value={tutorQuestion}
                    onChange={(e) => setTutorQuestion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={tutorEntity}
                    onChange={(e) => setTutorEntity(e.target.value)}
                    placeholder="Institución (ej. CCRD, DGCP)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isTutorLoading}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isTutorLoading ? 'Consultando a Gemini...' : 'Consultar al Tutor IA'}</span>
                </button>
              </div>
            </form>

            {tutorResult && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block mb-1">
                    Explicación Académica
                  </span>
                  <p className="text-slate-200 leading-relaxed">{tutorResult.respuestaAcademica}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 block mb-1">
                    Caso Práctico Sector Público
                  </span>
                  <p className="text-slate-300 leading-relaxed">{tutorResult.casoPracticoRD}</p>
                </div>
                <div className="pt-2 border-t border-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <div>
                    Normativa: <strong className="text-slate-200">{tutorResult.marcoNormativoAplicable.join(' · ')}</strong>
                  </div>
                  <div className="font-mono text-emerald-400">
                    Despliegue: {tutorResult.nivelMadurezSugerido}
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Official Program Slide Modal */}
      {showSlideModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">
                Programa Oficial · Módulos de la Academia Blockchain para Gobiernos
              </h3>
              <button
                type="button"
                onClick={() => setShowSlideModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <img
                src="/assets/aistudio/image_28355d12.png"
                alt="Módulos de la Academia Blockchain para Gobiernos"
                className="w-full h-auto object-contain max-h-[75vh]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
