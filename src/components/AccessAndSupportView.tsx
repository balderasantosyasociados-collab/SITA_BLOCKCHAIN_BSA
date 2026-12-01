import React, { useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Bug,
  Lightbulb,
  Lock,
  CheckCircle2,
  XCircle,
  Clock,
  GitBranch,
  Copy,
  Check,
  AlertTriangle,
  Eye,
  Send,
  Shield,
  Wrench,
} from 'lucide-react';
import {
  AccessRequestRecord,
  FeedbackReportRecord,
  UserProfile,
  UserRole,
} from '../types';
import { computeSHA256 } from '../services/blockchain';

interface AccessAndSupportViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  onSwitchUser: (user: UserProfile) => void;
  onAddUser: (user: UserProfile) => void;
  onGrantFullAccess?: (userId: string) => void;
  accessRequests: AccessRequestRecord[];
  onSubmitAccessRequest: (req: AccessRequestRecord) => void;
  onReviewAccessRequest: (
    requestId: string,
    decision: 'Aprobado' | 'Rechazado'
  ) => void;
  feedbackReports: FeedbackReportRecord[];
  onSubmitFeedback: (item: FeedbackReportRecord) => Promise<void>;
  onSolveFeedback: (feedbackId: string, solutionText: string) => Promise<void>;
  isReadOnlyUser: boolean;
  isAdminUser: boolean;
}

export const AccessAndSupportView: React.FC<AccessAndSupportViewProps> = ({
  currentUser,
  allUsers,
  onSwitchUser,
  onAddUser,
  onGrantFullAccess,
  accessRequests,
  onSubmitAccessRequest,
  onReviewAccessRequest,
  feedbackReports,
  onSubmitFeedback,
  onSolveFeedback,
  isReadOnlyUser,
  isAdminUser,
}) => {
  const [activeTab, setActiveTab] = useState<
    'colaboradores' | 'solicitudes' | 'errores_mejoras' | 'github'
  >('colaboradores');

  // Add collaborator / admin state
  const [collabName, setCollabName] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabCargo, setCollabCargo] = useState('Colaborador Técnico');
  const [collabInstitucion, setCollabInstitucion] = useState('Baldera Santos y Asociados');
  const [collabRole, setCollabRole] = useState<UserRole>('COLABORADOR');
  const [collabNotice, setCollabNotice] = useState<string | null>(null);

  // Access request form state (new query user)
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqInst, setReqInst] = useState('');
  const [reqCargo, setReqCargo] = useState('');
  const [reqMotivo, setReqMotivo] = useState('');
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);

  // Immutable error / improvement form state
  const [fbTipo, setFbTipo] = useState<'Error del Sistema' | 'Aporte de Mejora'>('Error del Sistema');
  const [fbModulo, setFbModulo] = useState('Calidad 6D & Órganos Rectores');
  const [fbTitulo, setFbTitulo] = useState('');
  const [fbDescripcion, setFbDescripcion] = useState('');
  const [fbSending, setFbSending] = useState(false);
  const [fbFeedbackMsg, setFbFeedbackMsg] = useState<string | null>(null);

  // Solution input per feedback ID
  const [solutionDrafts, setSolutionDrafts] = useState<Record<string, string>>({});
  const [solvingId, setSolvingId] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // GitHub automated verifier & access state
  const [ghOwner, setGhOwner] = useState('balderasantosyasociados');
  const [ghRepo, setGhRepo] = useState('BLOCKCHAIN');
  const [ghCollaborator, setGhCollaborator] = useState('balderasantosyasociados-collab');
  const [ghChecking, setGhChecking] = useState(false);
  const [ghGranting, setGhGranting] = useState(false);
  const [ghStatus, setGhStatus] = useState<any>(null);
  const [ghMessage, setGhMessage] = useState<string | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'github' && !ghStatus && !ghChecking) {
      handleVerifyGitHubRepo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const canManageUsers =
    isAdminUser ||
    currentUser.rol === 'ADMIN_DEVELOPER' ||
    currentUser.rol === 'ADMIN_SISTEMA' ||
    currentUser.rol === 'DIRECTOR_CCRD';

  const canResolveFeedback = !isReadOnlyUser;

  const handleVerifyGitHubRepo = async () => {
    setGhChecking(true);
    setGhError(null);
    setGhMessage(null);
    try {
      const res = await fetch('/api/github/verify-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: ghOwner.trim(),
          repo: ghRepo.trim(),
          collaborator: ghCollaborator.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setGhError(json.error || 'No se pudo verificar el repositorio en GitHub.');
      } else {
        setGhStatus(json);
      }
    } catch (err: any) {
      setGhError(err?.message || 'Error de red al conectar con el verificador GitHub.');
    } finally {
      setGhChecking(false);
    }
  };

  const handleGrantGitHubCollaborator = async () => {
    setGhGranting(true);
    setGhError(null);
    setGhMessage(null);
    try {
      const res = await fetch('/api/github/grant-collaborator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: ghOwner.trim(),
          repo: ghRepo.trim(),
          collaborator: ghCollaborator.trim(),
          permission: 'admin',
          actorEmail: currentUser.email,
          actorRole: currentUser.rol,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setGhError(json.error || 'No se pudo asignar el colaborador automáticamente.');
      } else {
        setGhMessage(json.message);
        await handleVerifyGitHubRepo();
      }
    } catch (err: any) {
      setGhError(err?.message || 'Error de conexión al asignar colaborador.');
    } finally {
      setGhGranting(false);
    }
  };

  const handleAddCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers || !collabName.trim() || !collabEmail.trim()) return;

    const existing = allUsers.find(
      (u) => u.email.toLowerCase() === collabEmail.trim().toLowerCase()
    );
    if (existing) {
      setCollabNotice(`La cuenta ${collabEmail} ya está registrada en el sistema.`);
      return;
    }

    const created: UserProfile = {
      id: `usr-${collabRole.toLowerCase().slice(0, 5)}-${Date.now().toString().slice(-4)}`,
      nombre: collabName.trim(),
      email: collabEmail.trim().toLowerCase(),
      cargo: collabCargo.trim() || 'Colaborador / Administrador',
      institucion: collabInstitucion.trim() || 'Baldera Santos y Asociados',
      rol: collabRole,
      mfa_activo: true,
      mfa_codigo_actual: Math.floor(100000 + Math.random() * 900000).toString(),
      ultimo_acceso: 'Activo en línea',
      certificado_x509_valido: true,
      historico_claves: [],
    };

    onAddUser(created);
    setCollabNotice(`Cuenta agregada exitosamente: ${created.email} (${created.rol}).`);
    setCollabName('');
    setCollabEmail('');
    setTimeout(() => setCollabNotice(null), 5000);
  };

  const handleRequestAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqEmail.trim() || !reqMotivo.trim()) return;

    const request: AccessRequestRecord = {
      id: `req-${Date.now()}`,
      nombre: reqName.trim(),
      email: reqEmail.trim().toLowerCase(),
      institucion: reqInst.trim() || 'Entidad / Consulta Externa',
      cargo: reqCargo.trim() || 'Analista de Consulta',
      motivo: reqMotivo.trim(),
      fechaSolicitud: new Date().toLocaleString('es-DO'),
      estado: 'Pendiente',
    };

    onSubmitAccessRequest(request);
    setReqSuccess(
      `Solicitud enviada para ${request.email}. Un administrador puede aprobarla para habilitar acceso de consulta (solo lectura).`
    );
    setReqName('');
    setReqEmail('');
    setReqInst('');
    setReqCargo('');
    setReqMotivo('');
    setTimeout(() => setReqSuccess(null), 6000);
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbTitulo.trim() || !fbDescripcion.trim()) return;
    setFbSending(true);
    setFbFeedbackMsg(null);
    try {
      const hash = await computeSHA256(
        `${fbTipo}-${fbTitulo}-${currentUser.email}-${Date.now()}`
      );
      const item: FeedbackReportRecord = {
        id: `fb-${Date.now()}`,
        tipo: fbTipo,
        moduloAfectado: fbModulo,
        titulo: fbTitulo.trim(),
        descripcion: fbDescripcion.trim(),
        reportadoPorNombre: currentUser.nombre,
        reportadoPorEmail: currentUser.email,
        reportadoPorRol: currentUser.rol,
        fechaReporte: new Date().toLocaleString('es-DO'),
        estado: 'Abierto',
        blockchainHash: hash,
        inmutableNoBorrable: true,
      };
      await onSubmitFeedback(item);
      setFbFeedbackMsg(
        'Reporte registrado con sello criptográfico inmutable (protegido contra borrado).'
      );
      setFbTitulo('');
      setFbDescripcion('');
    } finally {
      setFbSending(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const pendingRequests = accessRequests.filter((r) => r.estado === 'Pendiente');

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-bold text-white">
              Administradores, Colaboradores, Solicitudes de Acceso, Errores & GitHub
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Control de cuentas autorizadas, aprobación de usuarios de consulta (solo lectura), registro inmutable de errores/mejoras y solución de conexión GitHub.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          {[
            { id: 'colaboradores', label: `Cuentas & Admins (${allUsers.length})` },
            { id: 'solicitudes', label: `Solicitudes Acceso (${pendingRequests.length})` },
            { id: 'errores_mejoras', label: `Errores & Mejoras (${feedbackReports.length})` },
            { id: 'github', label: 'Solución GitHub Push' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Administradores y Colaboradores */}
      {activeTab === 'colaboradores' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Cuentas Oficiales, Administradores y Colaboradores Registrados</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-400">
                Sesión actual: {currentUser.email}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {allUsers.map((u) => {
                const isActive = u.id === currentUser.id;
                const isQueryOnly = u.rol === 'USUARIO_CONSULTA' || u.rol === 'CIUDADANO';
                return (
                  <div
                    key={u.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-blue-950/40 border-blue-600/70'
                        : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{u.nombre}</span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                            u.rol === 'ADMIN_DEVELOPER' || u.rol === 'ADMIN_SISTEMA'
                              ? 'bg-amber-950 text-amber-300 border-amber-800'
                              : u.rol === 'COLABORADOR'
                              ? 'bg-blue-950 text-blue-300 border-blue-800'
                              : isQueryOnly
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {u.rol}
                        </span>
                        {isQueryOnly && (
                          <span className="text-[10px] text-emerald-300 flex items-center gap-1">
                            <Eye className="w-3 h-3" /> Solo Consulta + Reportar Errores/Mejoras
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-blue-300 text-[11px]">{u.email}</div>
                      <div className="text-slate-400 text-[11px]">
                        {u.cargo} • {u.institucion}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {onGrantFullAccess &&
                        canManageUsers &&
                        u.rol !== 'ADMIN_DEVELOPER' &&
                        u.rol !== 'ADMIN_SISTEMA' && (
                          <button
                            type="button"
                            onClick={() => onGrantFullAccess(u.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-700/60 font-bold text-xs transition-colors"
                          >
                            Dar Acceso Full
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => onSwitchUser(u)}
                        disabled={isActive}
                        className={`px-3 py-1.5 rounded-lg font-bold text-xs flex-shrink-0 ${
                          isActive
                            ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700 cursor-default'
                            : 'bg-slate-800 hover:bg-blue-600 text-white border border-slate-700'
                        }`}
                      >
                        {isActive ? 'Cuenta Activa (Full)' : 'Cambiar a Cuenta'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form to Add Collaborator or Administrator */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-xs h-fit">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <UserPlus className="w-4 h-4 text-amber-400" />
              <span>Agregar Colaborador o Administrador</span>
            </h3>

            {!canManageUsers ? (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800 text-amber-200 space-y-1">
                <strong className="block">Permiso Restringido</strong>
                <span>
                  Solo los Administradores ({' '}
                  <code>licpedrobaldera@gmail.com</code>,{' '}
                  <code>balderasantosyasoc@gmail.com</code>,{' '}
                  <code>balderasantosyasociados@gmail.com</code>) pueden crear colaboradores o administradores.
                </span>
              </div>
            ) : (
              <form onSubmit={handleAddCollaborator} className="space-y-3">
                {collabNotice && (
                  <div className="p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-300">
                    {collabNotice}
                  </div>
                )}

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={collabName}
                    onChange={(e) => setCollabName(e.target.value)}
                    placeholder="Ej. Lic. María Santos"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={collabEmail}
                    onChange={(e) => setCollabEmail(e.target.value)}
                    placeholder="colaborador@balderasantos.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Rol Asignado</label>
                  <select
                    value={collabRole}
                    onChange={(e) => setCollabRole(e.target.value as UserRole)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  >
                    <option value="ADMIN_SISTEMA">Administrador del Sistema (Acceso Total)</option>
                    <option value="COLABORADOR">Colaborador Técnico Autorizado</option>
                    <option value="AUDITOR_CCRD">Auditor CCRD</option>
                    <option value="SUPERVISOR_CCRD">Supervisor de Calidad</option>
                    <option value="USUARIO_CONSULTA">Usuario de Consulta (Solo Lectura)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Cargo</label>
                  <input
                    type="text"
                    value={collabCargo}
                    onChange={(e) => setCollabCargo(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Firma / Institución</label>
                  <input
                    type="text"
                    value={collabInstitucion}
                    onChange={(e) => setCollabInstitucion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md"
                >
                  Registrar Cuenta Autorizada
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Solicitud de Permiso de Nuevo Usuario (Solo Consulta + Reporte) */}
      {activeTab === 'solicitudes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          {/* Request Access Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                <span>Solicitar Permiso de Nuevo Usuario (Consulta de Datos y Reportes)</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Al aprobarse la solicitud, el nuevo usuario podrá consultar datos y reportes sin modificar o eliminar información del sistema, y podrá reportar errores y aportar mejoras inmutables.
              </p>
            </div>

            {reqSuccess && (
              <div className="p-3 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span>{reqSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRequestAccess} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    placeholder="Ej. Lic. Carlos Méndez"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={reqEmail}
                    onChange={(e) => setReqEmail(e.target.value)}
                    placeholder="cmendez@entidad.gob.do"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Institución</label>
                  <input
                    type="text"
                    value={reqInst}
                    onChange={(e) => setReqInst(e.target.value)}
                    placeholder="Ej. Contraloría / Ciudadano / Auditoría"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Cargo / Función</label>
                  <input
                    type="text"
                    value={reqCargo}
                    onChange={(e) => setReqCargo(e.target.value)}
                    placeholder="Ej. Analista de Transparencia"
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Justificación de Solicitud *</label>
                <textarea
                  rows={3}
                  required
                  value={reqMotivo}
                  onChange={(e) => setReqMotivo(e.target.value)}
                  placeholder="Explique para qué requiere consultar expedientes y reportes..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Enviar Solicitud de Acceso para Aprobación</span>
              </button>
            </form>
          </div>

          {/* Pending Requests & Permission Matrix */}
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center justify-between border-b border-slate-800 pb-3">
                <span>Bandeja de Solicitudes de Permiso ({accessRequests.length})</span>
                <span className="text-[10px] font-mono text-amber-400">
                  {pendingRequests.length} Pendientes
                </span>
              </h3>

              {accessRequests.length === 0 ? (
                <p className="text-slate-400 py-6 text-center">
                  No hay solicitudes de acceso registradas todavía. Utilice el formulario de la izquierda para registrar un nuevo usuario.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {accessRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <strong className="text-white block">{req.nombre}</strong>
                          <span className="font-mono text-[11px] text-blue-300">{req.email}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            req.estado === 'Aprobado'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : req.estado === 'Rechazado'
                              ? 'bg-rose-950 text-rose-300 border-rose-800'
                              : 'bg-amber-950 text-amber-300 border-amber-800'
                          }`}
                        >
                          {req.estado}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        {req.cargo} • {req.institucion}
                      </div>
                      <p className="text-slate-300 italic bg-slate-900 p-2 rounded border border-slate-800">
                        "{req.motivo}"
                      </p>

                      {req.estado === 'Pendiente' && canManageUsers && (
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onReviewAccessRequest(req.id, 'Aprobado')}
                            className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprobar (Solo Consulta)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReviewAccessRequest(req.id, 'Rechazado')}
                            className="px-3 py-1.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-rose-200 font-bold flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Rechazar</span>
                          </button>
                        </div>
                      )}

                      {req.revisadoPor && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          Revisado por: {req.revisadoPor} • {req.fechaRevision}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-900 border border-emerald-900/50 rounded-xl p-4 space-y-2">
              <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                <span>Perfil de Permisos: USUARIO_CONSULTA (Aprobado)</span>
              </div>
              <ul className="space-y-1 text-slate-300 list-disc pl-4">
                <li><strong>Permitido:</strong> Consultar Dashboard, Auditorías, Hallazgos, Calidad 6D, Informes PDF/Excel, Blockchain Explorer y <strong>Reportar Errores / Aportar Mejoras</strong>.</li>
                <li><strong>Bloqueado:</strong> No puede crear, editar, borrar ni purgar auditorías, hallazgos, evidencias, firmas PKI, complementos ni configuración de marca.</li>
                <li><strong>Protección de Historial:</strong> Ningún usuario puede eliminar reportes de errores o aportes de mejoras.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Errores, Soluciones Reales & Aportes de Mejoras (No Borrable) */}
      {activeTab === 'errores_mejoras' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
          {/* Submit Error or Improvement Form (Allowed for ALL roles including USUARIO_CONSULTA) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 h-fit">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bug className="w-4 h-4 text-amber-400" />
                <span>Reportar Error o Aportar Mejora</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Habilitado para todos los usuarios (incluyendo Usuarios de Consulta). Los registros quedan sellados con hash SHA-256 y <strong>no se pueden borrar</strong>.
              </p>
            </div>

            {fbFeedbackMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span>{fbFeedbackMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitFeedback} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(['Error del Sistema', 'Aporte de Mejora'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFbTipo(t)}
                    className={`py-2 px-2.5 rounded-lg font-bold border flex items-center justify-center gap-1.5 ${
                      fbTipo === t
                        ? t === 'Error del Sistema'
                          ? 'bg-rose-900/70 border-rose-500 text-white'
                          : 'bg-emerald-900/70 border-emerald-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {t === 'Error del Sistema' ? (
                      <Bug className="w-3.5 h-3.5" />
                    ) : (
                      <Lightbulb className="w-3.5 h-3.5" />
                    )}
                    <span>{t}</span>
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Módulo / Sección</label>
                <select
                  value={fbModulo}
                  onChange={(e) => setFbModulo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                >
                  <option>Calidad 6D & Órganos Rectores</option>
                  <option>Dashboard y Reportes PDF/Excel</option>
                  <option>Hallazgos ISSAI & Evidencias</option>
                  <option>Portal Supervisor y Réplicas IA</option>
                  <option>GitHub / Publicación Online</option>
                  <option>Academia Blockchain para Gobiernos</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Título del Reporte *</label>
                <input
                  type="text"
                  required
                  value={fbTitulo}
                  onChange={(e) => setFbTitulo(e.target.value)}
                  placeholder="Resumen claro del error o propuesta de mejora..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Detalle Técnico o Sugerencia *</label>
                <textarea
                  rows={4}
                  required
                  value={fbDescripcion}
                  onChange={(e) => setFbDescripcion(e.target.value)}
                  placeholder="Describa los pasos para reproducir el error o el beneficio de la mejora..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white"
                />
              </div>

              <button
                type="submit"
                disabled={fbSending}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{fbSending ? 'Registrando...' : 'Grabar Registro Inmutable (No Borrable)'}</span>
              </button>
            </form>
          </div>

          {/* Immutable List (No Delete Button) */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wrench className="w-4 h-4 text-emerald-400" />
                <span>Bitácora de Errores, Aportes y Soluciones Reales ({feedbackReports.length})</span>
              </h3>
              <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 border border-amber-800 px-2 py-0.5 rounded flex items-center gap-1">
                <Lock className="w-3 h-3" /> Inmutable (Prohibido Borrar)
              </span>
            </div>

            <div className="space-y-3">
              {feedbackReports.map((fb) => (
                <div
                  key={fb.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          fb.tipo === 'Error del Sistema'
                            ? 'bg-rose-950 text-rose-300 border-rose-800'
                            : 'bg-blue-950 text-blue-300 border-blue-800'
                        }`}
                      >
                        {fb.tipo}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{fb.moduloAfectado}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        fb.estado === 'Solución Real Aplicada'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                          : 'bg-amber-950 text-amber-300 border-amber-700'
                      }`}
                    >
                      {fb.estado}
                    </span>
                  </div>

                  <h4 className="font-bold text-white text-sm">{fb.titulo}</h4>
                  <p className="text-slate-300 leading-relaxed">{fb.descripcion}</p>

                  <div className="text-[10px] text-slate-500 font-mono flex flex-wrap justify-between gap-2 pt-1 border-t border-slate-900">
                    <span>
                      Reportado por: {fb.reportadoPorNombre} ({fb.reportadoPorEmail}) • {fb.fechaReporte}
                    </span>
                    <span>Hash: {fb.blockchainHash.substring(0, 20)}...</span>
                  </div>

                  {fb.solucionReal ? (
                    <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-800 text-emerald-200 space-y-1">
                      <strong className="text-emerald-400 block">Solución Real Aplicada:</strong>
                      <p>{fb.solucionReal}</p>
                      <span className="text-[10px] font-mono text-emerald-400/80 block">
                        Resuelto por: {fb.resueltoPor} • {fb.fechaSolucion}
                      </span>
                    </div>
                  ) : (
                    canResolveFeedback && (
                      <div className="pt-2 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={solutionDrafts[fb.id] || ''}
                          onChange={(e) =>
                            setSolutionDrafts({ ...solutionDrafts, [fb.id]: e.target.value })
                          }
                          placeholder="Escriba la solución real aplicada y verificada..."
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                        />
                        <button
                          type="button"
                          disabled={solvingId === fb.id || !(solutionDrafts[fb.id] || '').trim()}
                          onClick={async () => {
                            setSolvingId(fb.id);
                            await onSolveFeedback(fb.id, solutionDrafts[fb.id]);
                            setSolvingId(null);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                        >
                          {solvingId === fb.id ? 'Guardando...' : 'Aplicar Solución Real'}
                        </button>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Solución Real Error GitHub Push & Verificador Automático */}
      {activeTab === 'github' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-950 border border-rose-800 text-rose-400">
                <GitBranch className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Conexión GitHub Full 100/100 · @balderasantosyasociados & @balderasantosyasociados-collab
                </h3>
                <p className="text-slate-400 mt-0.5">
                  Dentro de SITA-BLOCKCHAIN, <strong className="text-emerald-400">licpedrobaldera@gmail.com</strong> (ADMIN_DEVELOPER) y{' '}
                  <strong className="text-emerald-400">balderasantosyasociados@gmail.com</strong> (ADMIN_SISTEMA) ya tienen <strong>Acceso Full 100/100</strong>. Aquí puedes verificar la conexión real con GitHub y resolver el bloqueo de push.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 font-mono text-[11px] text-rose-200">
            Failed to push commit to GitHub, You are signed in as @balderasantosyasociados-collab, which does not have access to this repository (owned by @balderasantosyasociados). Switch to @balderasantosyasociados or grant repository access.
          </div>

          {/* Integrated GitHub Repository & Collaborator Profile Box */}
          <div className="bg-slate-950 border border-emerald-800/60 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-emerald-400 uppercase font-bold">
                Repositorio y Perfil GitHub Integrados en el Sistema
              </div>
              <div className="flex flex-col gap-1">
                <a
                  href="https://github.com/balderasantosyasociados/BLOCKCHAIN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-white hover:text-emerald-300 underline font-mono"
                >
                  Repositorio Principal: https://github.com/balderasantosyasociados/BLOCKCHAIN
                </a>
                <a
                  href="https://github.com/balderasantosyasociados-collab"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-300 hover:text-blue-200 underline font-mono"
                >
                  Perfil Colaborador: https://github.com/balderasantosyasociados-collab
                </a>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGhOwner('balderasantosyasociados');
                  setGhRepo('BLOCKCHAIN');
                  setGhCollaborator('balderasantosyasociados-collab');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  ghOwner === 'balderasantosyasociados' && ghRepo === 'BLOCKCHAIN'
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                Conectar balderasantosyasociados/BLOCKCHAIN
              </button>
              <button
                type="button"
                onClick={() => {
                  setGhOwner('balderasantosyasociados-collab');
                  setGhCollaborator('balderasantosyasociados');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  ghOwner === 'balderasantosyasociados-collab'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                }`}
              >
                Usar @balderasantosyasociados-collab
              </button>
            </div>
          </div>

          {/* Interactive Live GitHub Verifier & Auto-Connector */}
          <div className="bg-slate-950 border border-blue-800/60 rounded-xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Verificador y Conector Automático GitHub (API v3 en Servidor)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Verifica el repositorio propietario y concede permiso de colaborador Admin automáticamente si <code>GITHUB_TOKEN</code> está configurado en Secrets.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleVerifyGitHubRepo}
                  disabled={ghChecking}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold whitespace-nowrap disabled:opacity-50"
                >
                  {ghChecking ? 'Verificando GitHub...' : 'Verificar Conexión GitHub'}
                </button>
                <button
                  type="button"
                  onClick={handleGrantGitHubCollaborator}
                  disabled={ghGranting}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold whitespace-nowrap disabled:opacity-50"
                >
                  {ghGranting ? 'Aplicando Permiso...' : 'Conceder Acceso Full (@collab)'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Propietario GitHub (Owner)</label>
                <input
                  type="text"
                  value={ghOwner}
                  onChange={(e) => setGhOwner(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Nombre del Repositorio</label>
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  placeholder="Ej. SITA-BLOCKCHAIN-CCRD"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Cuenta Colaboradora a Autorizar</label>
                <select
                  value={ghCollaborator}
                  onChange={(e) => setGhCollaborator(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                >
                  <option value="balderasantosyasociados-collab">@balderasantosyasociados-collab</option>
                  <option value="balderasantosyasociados">@balderasantosyasociados</option>
                  <option value="licpedrobaldera-collab">@licpedrobaldera-collab</option>
                </select>
              </div>
            </div>

            {ghMessage && (
              <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-200 font-semibold">
                {ghMessage}
              </div>
            )}

            {ghError && (
              <div className="p-3 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-200 space-y-1">
                <div>{ghError}</div>
                <div className="text-[11px] text-amber-300">
                  Enlace directo para conceder permiso en GitHub:{' '}
                  <a
                    href={`https://github.com/${ghOwner}/${ghRepo}/settings/access`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline font-bold"
                  >
                    https://github.com/{ghOwner}/{ghRepo}/settings/access
                  </a>
                </div>
              </div>
            )}

            {ghStatus && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono">
                  <div>
                    <span className="text-slate-400 block">Cuenta Propietaria:</span>
                    <strong className={ghStatus.ownerExists ? 'text-emerald-400' : 'text-rose-400'}>
                      @{ghStatus.owner} ({ghStatus.ownerExists ? 'Activa en GitHub' : 'No verificada'})
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Repositorio & Token Servidor:</span>
                    <strong className={ghStatus.repoAccessible ? 'text-emerald-400' : 'text-amber-400'}>
                      {ghStatus.repoAccessible ? 'Accesible' : ghStatus.repoError || 'Privado / Sin Token'} ·{' '}
                      {ghStatus.tokenConfigured ? `Token @${ghStatus.authenticatedGitHubUser || 'OK'}` : 'Sin GITHUB_TOKEN'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Estado @{ghStatus.collaborator}:</span>
                    <strong
                      className={
                        ghStatus.collaboratorHasAccess === true
                          ? 'text-emerald-400'
                          : ghStatus.collaboratorExists
                          ? 'text-blue-400'
                          : 'text-amber-400'
                      }
                    >
                      {ghStatus.collaboratorHasAccess === true
                        ? 'Autorizado con Acceso'
                        : ghStatus.collaboratorHasAccess === false
                        ? 'Sin acceso aún en repo'
                        : ghStatus.collaboratorExists
                        ? 'Cuenta GitHub Activa'
                        : 'Requiere Switch Account o GITHUB_TOKEN'}
                    </strong>
                  </div>
                </div>

                {(ghStatus.discoveredOwnerRepos?.length > 0 || ghStatus.discoveredCollabRepos?.length > 0) && (
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2 text-[11px]">
                    <div className="font-semibold text-slate-300">
                      Repositorios públicos detectados (clic para seleccionar):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[...(ghStatus.discoveredOwnerRepos || []), ...(ghStatus.discoveredCollabRepos || [])].map(
                        (r: any) => (
                          <button
                            key={`${r.url}`}
                            type="button"
                            onClick={() => setGhRepo(r.name)}
                            className="px-2.5 py-1 rounded bg-slate-950 hover:bg-blue-600 text-blue-300 hover:text-white border border-slate-700 font-mono"
                          >
                            {r.name}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-800/70 space-y-2.5">
              <div className="font-bold text-sm text-emerald-400">
                Paso 1 (Solución Inmediata en AI Studio): "Switch Account"
              </div>
              <ol className="space-y-1.5 text-slate-300 list-decimal pl-4">
                <li>
                  En la ventana donde apareció el error, haz clic en <strong>Switch Account</strong>.
                </li>
                <li>
                  Inicia sesión en GitHub con <strong>@balderasantosyasociados</strong> (correo{' '}
                  <code>balderasantosyasociados@gmail.com</code>).
                </li>
                <li>
                  Autoriza el acceso al repositorio y vuelve a pulsar <strong>Push / Commit</strong>.
                </li>
              </ol>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-blue-800/70 space-y-2.5">
              <div className="font-bold text-sm text-blue-400">
                Paso 2 (Acceso Permanente para @balderasantosyasociados-collab):
              </div>
              <ol className="space-y-1.5 text-slate-300 list-decimal pl-4">
                <li>
                  Entra a <strong>github.com</strong> como <strong>@balderasantosyasociados</strong>.
                </li>
                <li>
                  Abre el repositorio → <strong>Settings</strong> → <strong>Collaborators and teams</strong> →{' '}
                  <strong>Add people</strong>.
                </li>
                <li>
                  Agrega a <strong>@balderasantosyasociados-collab</strong> (y opcionalmente{' '}
                  <strong>@licpedrobaldera-collab</strong>) con rol <strong>Admin</strong>.
                </li>
                <li>
                  Acepta la invitación desde la cuenta <strong>@balderasantosyasociados-collab</strong> y el push funcionará 100/100 desde cualquier sesión.
                </li>
              </ol>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">
                Comandos Git para sincronizar automáticamente con el ZIP descargado:
              </span>
              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    'git-cmd',
                    `git remote set-url origin https://github.com/${ghOwner}/${ghRepo || 'NOMBRE-DEL-REPO'}.git\ngit config user.name "Baldera Santos y Asociados"\ngit config user.email "balderasantosyasociados@gmail.com"\ngit push -u origin main`
                  )
                }
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1"
              >
                {copiedCmd === 'git-cmd' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCmd === 'git-cmd' ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-slate-900 text-blue-300 font-mono text-[11px] overflow-x-auto">
{`git remote set-url origin https://github.com/${ghOwner}/${ghRepo || 'NOMBRE-DEL-REPO'}.git
git config user.name "Baldera Santos y Asociados"
git config user.email "balderasantosyasociados@gmail.com"
git push -u origin main`}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
