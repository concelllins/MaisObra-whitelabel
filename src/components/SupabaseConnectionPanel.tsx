import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Link2,
  RefreshCw,
  ShieldAlert,
  Unplug,
  XCircle,
} from 'lucide-react';
import { SupabaseCloudStatus } from '../store/useObraStore';
import {
  SUPABASE_SCHEMA_SQL,
  SupabaseHealthResult,
  SupabaseSyncResult,
} from '../lib/supabaseRepository';
import {
  buildEnvFileSnippet,
  buildSupabaseDiagnostics,
  DiagnosticStepStatus,
} from '../utils/supabaseConnection';
import { UserRole } from '../types';

interface SupabaseConnectionPanelProps {
  supabaseStatus: SupabaseCloudStatus;
  defaultUserName?: string;
  defaultUserEmail?: string;
  onTestSupabase: () => Promise<SupabaseHealthResult>;
  onConfigureSupabase?: (
    url: string,
    anonKey: string
  ) => Promise<{ ok: boolean; error?: string; health?: SupabaseHealthResult }>;
  onClearSupabaseConfig?: () => Promise<SupabaseHealthResult>;
  onSyncSupabaseNow: () => Promise<SupabaseSyncResult>;
  onSupabaseLogin: (
    identifier: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<{ ok: boolean; error?: string; role?: UserRole; projectId?: string }>;
  onSupabaseRegister: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsEmailConfirm?: boolean; error?: string }>;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below for iframe clipboard restrictions
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      textarea.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

function StepIcon({ status }: { status: DiagnosticStepStatus }) {
  switch (status) {
    case 'done':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />;
    case 'warn':
      return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
    case 'error':
      return <XCircle className="h-4 w-4 text-red-600 shrink-0" />;
    default:
      return <span className="h-2.5 w-2.5 rounded-full bg-slate-300 shrink-0" />;
  }
}

export const SupabaseConnectionPanel: React.FC<SupabaseConnectionPanelProps> = ({
  supabaseStatus,
  defaultUserName = '',
  defaultUserEmail = '',
  onTestSupabase,
  onConfigureSupabase,
  onClearSupabaseConfig,
  onSyncSupabaseNow,
  onSupabaseLogin,
  onSupabaseRegister,
}) => {
  const [sbBusy, setSbBusy] = useState(false);
  const [sbFeedback, setSbFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [urlInput, setUrlInput] = useState(supabaseStatus.url || '');
  const [keyInput, setKeyInput] = useState('');
  const [showAnonKey, setShowAnonKey] = useState(false);

  const [guideTab, setGuideTab] = useState<'sql' | 'env'>('sql');
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [showSqlPreview, setShowSqlPreview] = useState(false);

  const [sbAuthMode, setSbAuthMode] = useState<'login' | 'register'>('login');
  const [sbName, setSbName] = useState(defaultUserName);
  const [sbEmail, setSbEmail] = useState(defaultUserEmail);
  const [sbPassword, setSbPassword] = useState('');

  useEffect(() => {
    if (supabaseStatus.url) {
      setUrlInput(supabaseStatus.url);
    }
  }, [supabaseStatus.url]);

  const describeHealthResult = (res: SupabaseHealthResult): { type: 'ok' | 'err'; text: string } => {
    if (!res.configured) {
      return {
        type: 'err',
        text: res.error || 'Supabase não configurado. Informe a URL e a chave pública anon abaixo.',
      };
    }
    if (!res.authReachable && res.error) {
      return { type: 'err', text: res.error };
    }
    if (!res.tablesReady) {
      return {
        type: 'err',
        text:
          res.error ||
          'Conectado ao projeto Supabase, mas as tabelas ainda precisam ser criadas via Script SQL abaixo.',
      };
    }
    if (!res.multiUserReady) {
      return {
        type: 'err',
        text:
          'Banco conectado em modo básico. Execute o Script SQL atualizado abaixo para ativar a sincronização multi-usuário em tempo real.',
      };
    }
    return {
      type: 'ok',
      text: `Conexão confirmada! Banco multi-usuário, 19 tabelas relacionais e sincronização em tempo real ativos (${res.obrasCount} obra(s) na nuvem).`,
    };
  };

  const handleTestSupabaseConnection = async () => {
    setSbBusy(true);
    setSbFeedback(null);
    try {
      const res = await onTestSupabase();
      setSbFeedback(describeHealthResult(res));
    } finally {
      setSbBusy(false);
    }
  };

  const handleSaveRuntimeConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onConfigureSupabase) return;
    setSbBusy(true);
    setSbFeedback(null);
    try {
      const res = await onConfigureSupabase(urlInput, keyInput);
      if (!res.ok) {
        setSbFeedback({
          type: 'err',
          text: res.error || 'Não foi possível validar as credenciais do Supabase.',
        });
        return;
      }
      setKeyInput('');
      if (res.health) {
        const msg = describeHealthResult(res.health);
        setSbFeedback({
          type: res.health.multiUserReady ? 'ok' : msg.type,
          text:
            res.health.multiUserReady
              ? msg.text
              : `Projeto salvo no navegador! Próximo passo: ${msg.text}`,
        });
      } else {
        setSbFeedback({
          type: 'ok',
          text: 'Credenciais do Supabase salvas no navegador!',
        });
      }
    } finally {
      setSbBusy(false);
    }
  };

  const handleClearRuntimeConfig = async () => {
    if (!onClearSupabaseConfig) return;
    setSbBusy(true);
    setSbFeedback(null);
    try {
      await onClearSupabaseConfig();
      setKeyInput('');
      setUrlInput('');
      setSbFeedback({
        type: 'ok',
        text: supabaseStatus.hasEnvConfig
          ? 'Vínculo local removido. Usando as variáveis configuradas no arquivo .env.'
          : 'Vínculo local removido. O aplicativo voltou a operar em modo offline/local.',
      });
    } finally {
      setSbBusy(false);
    }
  };

  const handleManualSupabaseSync = async () => {
    setSbBusy(true);
    setSbFeedback(null);
    try {
      const res = await onSyncSupabaseNow();
      if (res.ok) {
        setSbFeedback({
          type: 'ok',
          text: 'Obras, cronogramas e configurações sincronizados com o Supabase!',
        });
      } else {
        setSbFeedback({
          type: 'err',
          text: res.error || 'Não foi possível sincronizar agora.',
        });
      }
    } finally {
      setSbBusy(false);
    }
  };

  const handleCopySchemaSql = async () => {
    const ok = await copyTextWithFallback(SUPABASE_SCHEMA_SQL);
    if (ok) {
      setCopiedSql(true);
      setSbFeedback({
        type: 'ok',
        text: 'Script SQL copiado! Cole no SQL Editor do Supabase, clique em Run e depois em Testar Conexão.',
      });
      setTimeout(() => setCopiedSql(false), 3000);
    } else {
      setShowSqlPreview(true);
      setSbFeedback({
        type: 'err',
        text: 'O navegador bloqueou a cópia automática. Use "Baixar SQL (.sql)" ou copie pelo visualizador abaixo.',
      });
    }
  };

  const handleDownloadSchemaSql = () => {
    const blob = new Blob([SUPABASE_SCHEMA_SQL], { type: 'application/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'maisobra_schema.sql';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const envSnippet = buildEnvFileSnippet(urlInput || supabaseStatus.url, keyInput);

  const handleCopyEnvSnippet = async () => {
    const ok = await copyTextWithFallback(envSnippet);
    if (ok) {
      setCopiedEnv(true);
      setSbFeedback({
        type: 'ok',
        text: 'Configuração .env copiada para a área de transferência!',
      });
      setTimeout(() => setCopiedEnv(false), 3000);
    }
  };

  const handleSupabaseConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSbBusy(true);
    setSbFeedback(null);
    try {
      if (sbAuthMode === 'register') {
        const res = await onSupabaseRegister(sbName.trim() || 'Gestor', sbEmail, sbPassword);
        if (!res.ok) {
          setSbFeedback({ type: 'err', text: res.error || 'Erro ao criar conta no Supabase.' });
        } else if (res.needsEmailConfirm) {
          setSbFeedback({
            type: 'ok',
            text: 'Conta criada! Confirme o e-mail enviado pelo Supabase e depois entre por aqui.',
          });
          setSbAuthMode('login');
        } else {
          setSbFeedback({
            type: 'ok',
            text: 'Conta conectada ao Supabase e dados sincronizados!',
          });
          setSbPassword('');
        }
      } else {
        const res = await onSupabaseLogin(sbEmail, sbPassword, 'gestor');
        if (!res.ok) {
          setSbFeedback({ type: 'err', text: res.error || 'Falha ao entrar no Supabase.' });
        } else {
          setSbFeedback({ type: 'ok', text: 'Conectado ao Supabase com sucesso!' });
          setSbPassword('');
        }
      }
    } finally {
      setSbBusy(false);
    }
  };

  const diagnosticSteps = buildSupabaseDiagnostics({
    configured: supabaseStatus.configured,
    source: supabaseStatus.source,
    authReachable: supabaseStatus.authReachable,
    tablesReady: supabaseStatus.tablesReady,
    multiUserReady: supabaseStatus.multiUserReady,
    workspaceInitialized: supabaseStatus.workspaceInitialized,
    obrasCount: supabaseStatus.obrasCount,
    isAuthenticated: supabaseStatus.isAuthenticated,
    portalCloudConnected: supabaseStatus.portalCloudConnected,
    realtimeConnected: supabaseStatus.realtimeConnected,
    missingTables: supabaseStatus.missingTables,
    error: supabaseStatus.lastError,
  });

  return (
    <section
      id="sec-cfg-cloud"
      className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-5 scroll-mt-20"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 text-blue-700 shrink-0" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Banco de Dados na Nuvem (Supabase)
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  supabaseStatus.configured
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {supabaseStatus.source === 'env'
                  ? 'Ativo via .env / Secrets'
                  : supabaseStatus.source === 'runtime'
                    ? 'Vinculado no Navegador'
                    : 'Modo Local (Sem vínculo)'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Vincule seu projeto Supabase para sincronizar obras, cronogramas, finanças e identidade white-label em PostgreSQL.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {supabaseStatus.hasRuntimeOverride && onClearSupabaseConfig && (
            <button
              type="button"
              disabled={sbBusy}
              onClick={() => void handleClearRuntimeConfig()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 whitespace-nowrap"
            >
              <Unplug className="h-3.5 w-3.5" />
              {supabaseStatus.hasEnvConfig ? 'Usar .env' : 'Desvincular'}
            </button>
          )}
          <button
            type="button"
            disabled={sbBusy}
            onClick={() => void handleTestSupabaseConnection()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${sbBusy ? 'animate-spin' : ''}`} />
            Testar Conexão
          </button>
          <button
            type="button"
            disabled={sbBusy || !supabaseStatus.configured}
            onClick={() => void handleManualSupabaseSync()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            <Database className="h-3.5 w-3.5" />
            Sincronizar Agora
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1">
          <span className="block text-[11px] font-medium text-slate-500">Projeto Conectado</span>
          <p className="font-mono text-xs font-semibold text-slate-900 break-all">
            {supabaseStatus.url || 'Não vinculado ainda'}
          </p>
          {supabaseStatus.lastSyncAt && (
            <p className="text-[11px] text-slate-500 tabular-nums">
              Última sincronização:{' '}
              {new Date(supabaseStatus.lastSyncAt).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1">
          <span className="block text-[11px] font-medium text-slate-500">Tabelas & Esquema SQL</span>
          {!supabaseStatus.configured ? (
            <p className="text-xs font-medium text-slate-600">
              Conecte URL e Chave Anon abaixo
            </p>
          ) : supabaseStatus.multiUserReady ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Prontas · Multi-Usuário &amp; Tempo Real
            </p>
          ) : supabaseStatus.tablesReady === true ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Modo básico (SQL de atualização disponível)
            </p>
          ) : supabaseStatus.tablesReady === false ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Pendentes ({supabaseStatus.missingTables.join(', ') || 'SQL não executado'})
            </p>
          ) : (
            <p className="text-xs font-medium text-slate-600">Verificando conexão...</p>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1">
          <span className="block text-[11px] font-medium text-slate-500">Sincronização &amp; Conta</span>
          {supabaseStatus.isAuthenticated ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 truncate max-w-full">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="truncate">{supabaseStatus.userEmail || 'Autenticada'}</span>
            </p>
          ) : supabaseStatus.portalCloudConnected ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Portal Conectado {supabaseStatus.realtimeConnected ? 'em Tempo Real' : 'na Nuvem'}
            </p>
          ) : (
            <p className="text-xs font-medium text-slate-700">
              Sessão local (vincule e sincronize abaixo)
            </p>
          )}
          {supabaseStatus.realtimeConnected && (
            <p className="text-[11px] font-medium text-emerald-700">
              Realtime ativo entre todos os usuários
            </p>
          )}
        </div>
      </div>

      {sbFeedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            sbFeedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {sbFeedback.text}
        </div>
      )}

      {/* Interactive Runtime Credentials Form (URL + Anon Key) */}
      {onConfigureSupabase && (
        <form
          onSubmit={handleSaveRuntimeConfig}
          className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-blue-700 shrink-0" />
              <h3 className="text-xs font-semibold text-slate-900">
                1. Credenciais de Vinculação do Projeto Supabase
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Supabase Dashboard &rarr; Project Settings &rarr; API
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sb-project-url"
                className="mb-1 block text-[11px] font-medium text-slate-700"
              >
                Project URL (VITE_SUPABASE_URL)
              </label>
              <input
                id="sb-project-url"
                type="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://seu-projeto.supabase.co"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sb-anon-key"
                className="mb-1 block text-[11px] font-medium text-slate-700"
              >
                Chave Pública Anon / Publishable (VITE_SUPABASE_ANON_KEY)
              </label>
              <div className="relative">
                <input
                  id="sb-anon-key"
                  type={showAnonKey ? 'text' : 'password'}
                  required
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIs... ou sb_publishable_..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-9 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowAnonKey((s) => !s)}
                  aria-label={showAnonKey ? 'Ocultar chave Supabase' : 'Mostrar chave Supabase'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showAnonKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-[11px] text-slate-600 min-w-0">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 text-amber-600 shrink-0" />
              <p className="leading-relaxed">
                Use apenas a chave pública <code className="font-mono font-semibold">anon</code> /{' '}
                <code className="font-mono font-semibold">sb_publishable_</code>. Chaves secretas{' '}
                <code className="font-mono font-semibold">service_role</code> são bloqueadas no navegador.
              </p>
            </div>
            <button
              type="submit"
              disabled={sbBusy}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Link2 className="h-3.5 w-3.5" />
              Salvar e Conectar ao Supabase
            </button>
          </div>
        </form>
      )}

      {/* 5-Step Live Diagnostic Checklist */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-900">
          Diagnóstico Passo a Passo da Vinculação
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {diagnosticSteps.map((step) => (
            <div
              key={step.id}
              className={`rounded-lg border p-3 space-y-1 ${
                step.status === 'done'
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : step.status === 'error'
                    ? 'border-red-200 bg-red-50/40'
                    : step.status === 'warn'
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  Passo {step.stepNumber}
                </span>
                <StepIcon status={step.status} />
              </div>
              <p className="text-xs font-semibold text-slate-900 leading-snug">{step.title}</p>
              <p className="text-[11px] text-slate-600 leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* SQL Schema & .env Setup Workbench (Always available) */}
      <div
        className={`min-w-0 rounded-xl border p-4 space-y-3 ${
          supabaseStatus.configured && (!supabaseStatus.tablesReady || !supabaseStatus.multiUserReady)
            ? 'border-amber-200 bg-amber-50'
            : 'border-slate-200 bg-slate-50'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-900">
              {supabaseStatus.configured && supabaseStatus.tablesReady === false
                ? '2. Execute o Script SQL no Supabase para criar as 19 tabelas'
                : supabaseStatus.configured && !supabaseStatus.multiUserReady
                  ? '2. Atualização do Banco de Dados disponível (Multi-Usuário & Tempo Real)'
                  : '2. Script SQL Completo (19 tabelas, 12 views, RLS & Realtime) + Arquivo .env'}
            </p>
            <p className="text-xs text-slate-600">
              No painel do Supabase acesse <strong>SQL Editor &rarr; New query</strong>, cole o conteúdo de{' '}
              <code className="font-mono text-[11px]">supabase/schema.sql</code>, clique em{' '}
              <strong>Run</strong> e depois em <strong>Testar Conexão</strong>.
            </p>
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shrink-0 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setGuideTab('sql')}
              className={`rounded-md px-3 py-1 text-[11px] font-semibold whitespace-nowrap ${
                guideTab === 'sql' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Script SQL
            </button>
            <button
              type="button"
              onClick={() => setGuideTab('env')}
              className={`rounded-md px-3 py-1 text-[11px] font-semibold whitespace-nowrap ${
                guideTab === 'env' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Variáveis .env
            </button>
          </div>
        </div>

        {guideTab === 'sql' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-600">
                Script idempotente: preserva dados existentes, cria hash seguro (<code className="font-mono">pgcrypto</code>) e libera publicação Realtime.
              </p>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSqlPreview((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  {showSqlPreview ? 'Ocultar SQL' : 'Ver SQL Completo'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSchemaSql}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar SQL (.sql)
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySchemaSql()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  {copiedSql ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedSql ? 'SQL Copiado!' : 'Copiar SQL Completo'}
                </button>
              </div>
            </div>

            {showSqlPreview && (
              <pre className="max-h-72 max-w-full overflow-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] text-slate-800">
                {SUPABASE_SCHEMA_SQL}
              </pre>
            )}
          </>
        ) : (
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-600">
                Para deploy definitivo (Vercel, Netlify, Docker ou AI Studio Secrets), adicione estas variáveis de ambiente:
              </p>
              <button
                type="button"
                onClick={() => void handleCopyEnvSnippet()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                {copiedEnv ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedEnv ? '.env Copiado!' : 'Copiar .env'}
              </button>
            </div>
            <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] text-slate-800">
              {envSnippet}
            </pre>
          </div>
        )}
      </div>

      {/* Inline Supabase Account Link Form (when configured and logged in locally without Supabase Auth) */}
      {supabaseStatus.configured && !supabaseStatus.isAuthenticated && (
        <form
          onSubmit={handleSupabaseConnectAccount}
          className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-900">
                3. Vincular Conta de Gestor ao Supabase Auth (Opcional)
              </h3>
              <p className="text-[11px] text-slate-500">
                Entre ou crie sua conta por e-mail para vincular o proprietário oficial e sincronizar suas obras na nuvem.
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setSbAuthMode('login')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  sbAuthMode === 'login' ? 'bg-blue-700 text-white' : 'text-slate-600'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => setSbAuthMode('register')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  sbAuthMode === 'register' ? 'bg-blue-700 text-white' : 'text-slate-600'
                }`}
              >
                Criar Conta
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {sbAuthMode === 'register' && (
              <div>
                <label
                  htmlFor="sb-auth-name"
                  className="mb-1 block text-[11px] font-medium text-slate-600"
                >
                  Nome Completo
                </label>
                <input
                  id="sb-auth-name"
                  type="text"
                  required
                  value={sbName}
                  onChange={(e) => setSbName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="sb-auth-email"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                E-mail Supabase
              </label>
              <input
                id="sb-auth-email"
                type="email"
                required
                value={sbEmail}
                onChange={(e) => setSbEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="sb-auth-password"
                className="mb-1 block text-[11px] font-medium text-slate-600"
              >
                Senha (mín. 6 caracteres)
              </label>
              <input
                id="sb-auth-password"
                type="password"
                required
                minLength={6}
                value={sbPassword}
                onChange={(e) => setSbPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sbBusy}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              {sbAuthMode === 'register' ? 'Criar Conta e Conectar' : 'Conectar Conta'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
