export type SupabaseConfigSource = 'env' | 'runtime' | 'none';

export type SupabaseKeyKind =
  | 'anon_jwt'
  | 'publishable'
  | 'service_role_blocked'
  | 'invalid';

export interface SupabaseKeyInspection {
  valid: boolean;
  kind: SupabaseKeyKind;
  roleClaim?: string;
  message?: string;
}

export interface SupabaseCredentialsValidation {
  valid: boolean;
  url: string;
  anonKey: string;
  keyKind?: SupabaseKeyKind;
  error?: string;
}

export type DiagnosticStepStatus = 'done' | 'warn' | 'error' | 'pending';

export interface SupabaseDiagnosticStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  status: DiagnosticStepStatus;
}

export interface SupabaseDiagnosticInput {
  configured: boolean;
  source: SupabaseConfigSource;
  authReachable: boolean;
  tablesReady: boolean | null;
  multiUserReady: boolean | null;
  workspaceInitialized: boolean;
  obrasCount: number;
  isAuthenticated: boolean;
  portalCloudConnected: boolean;
  realtimeConnected: boolean;
  missingTables?: string[];
  error?: string | null;
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);

  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }

  throw new Error('Base64 decoder unavailable');
}

export function normalizeSupabaseUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth|storage|realtime)\/v1$/i, '')
    .replace(/\/+$/, '');
}

export function isValidSupabaseUrl(rawUrl: string): boolean {
  const normalized = normalizeSupabaseUrl(rawUrl);
  if (!normalized || /\s/.test(normalized)) return false;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const isLocalHost = host === 'localhost' || host === '127.0.0.1';
    if (parsed.protocol === 'http:' && !isLocalHost) {
      return false;
    }
    return Boolean(host && (host.includes('.') || isLocalHost));
  } catch {
    return false;
  }
}

export function inspectSupabaseKey(rawKey: string): SupabaseKeyInspection {
  const key = (rawKey || '').trim();
  if (!key || key.length < 20 || /\s/.test(key)) {
    return {
      valid: false,
      kind: 'invalid',
      message:
        'Chave inválida ou incompleta. Cole a chave pública "anon" (eyJ...) ou "Publishable key" (sb_publishable_...) do seu projeto Supabase.',
    };
  }

  if (/^sb_secret_/i.test(key)) {
    return {
      valid: false,
      kind: 'service_role_blocked',
      roleClaim: 'service_role',
      message:
        'Chave secreta (sb_secret_) bloqueada por segurança! Nunca use chaves secretas no navegador; utilize apenas a chave pública "anon" ou "sb_publishable_".',
    };
  }

  if (/^sb_publishable_/i.test(key)) {
    return {
      valid: true,
      kind: 'publishable',
    };
  }

  const segments = key.split('.');
  if (segments.length === 3 && segments[0].length >= 6 && segments[1].length >= 10) {
    try {
      const payloadJson = decodeBase64Url(segments[1]);
      const payload = JSON.parse(payloadJson) as { role?: unknown; iss?: unknown };
      const roleClaim = typeof payload.role === 'string' ? payload.role.trim().toLowerCase() : '';
      if (roleClaim === 'service_role' || roleClaim === 'supabase_admin') {
        return {
          valid: false,
          kind: 'service_role_blocked',
          roleClaim,
          message:
            'Chave "service_role" bloqueada por segurança! No aplicativo web utilize apenas a chave pública "anon" (Project Settings -> API -> anon public).',
        };
      }
      if (roleClaim === 'anon' || roleClaim === 'authenticated' || typeof payload.iss === 'string') {
        return {
          valid: true,
          kind: 'anon_jwt',
          roleClaim: roleClaim || undefined,
        };
      }
    } catch {
      return {
        valid: false,
        kind: 'invalid',
        message:
          'O token JWT informado está corrompido. Copie novamente a chave pública "anon" no painel do Supabase.',
      };
    }
  }

  return {
    valid: false,
    kind: 'invalid',
    message:
      'Formato de chave não reconhecido. Use a chave pública "anon" (JWT eyJ...) ou "sb_publishable_..." do Supabase.',
  };
}

export function validateSupabaseCredentials(
  rawUrl: string,
  rawKey: string
): SupabaseCredentialsValidation {
  const url = normalizeSupabaseUrl(rawUrl);
  const anonKey = (rawKey || '').trim();

  if (!url) {
    return {
      valid: false,
      url: '',
      anonKey,
      error: 'Informe a URL do projeto Supabase (ex.: https://seuprojeto.supabase.co).',
    };
  }

  if (!isValidSupabaseUrl(url)) {
    return {
      valid: false,
      url,
      anonKey,
      error:
        'URL inválida. Use o endereço HTTPS do projeto Supabase (ex.: https://seuprojeto.supabase.co).',
    };
  }

  const keyInfo = inspectSupabaseKey(anonKey);
  if (!keyInfo.valid) {
    return {
      valid: false,
      url,
      anonKey,
      keyKind: keyInfo.kind,
      error: keyInfo.message,
    };
  }

  return {
    valid: true,
    url,
    anonKey,
    keyKind: keyInfo.kind,
  };
}

export function buildEnvFileSnippet(
  rawUrl: string,
  rawKey: string,
  creatorHash = ''
): string {
  const url = normalizeSupabaseUrl(rawUrl) || 'https://SEU-PROJETO.supabase.co';
  const anonKey = (rawKey || '').trim() || 'SUA_CHAVE_PUBLICA_ANON_AQUI';
  const lines = [
    '# Configuração Supabase (Frontend Vite)',
    `VITE_SUPABASE_URL="${url}"`,
    `VITE_SUPABASE_ANON_KEY="${anonKey}"`,
  ];
  if (creatorHash.trim()) {
    lines.push(`VITE_CREATOR_ACCESS_HASH="${creatorHash.trim()}"`);
  }
  return lines.join('\n');
}

export function buildSupabaseDiagnostics(
  input: SupabaseDiagnosticInput
): SupabaseDiagnosticStep[] {
  const credDone = input.configured;
  const authDone = credDone && input.authReachable;
  const schemaDone = authDone && input.tablesReady === true && input.multiUserReady === true;
  const schemaPartial = authDone && input.tablesReady === true && !input.multiUserReady;
  const schemaMissing = credDone && input.tablesReady === false;

  const syncDone =
    schemaDone && (input.isAuthenticated || input.portalCloudConnected || input.workspaceInitialized);

  return [
    {
      id: 'credentials',
      stepNumber: 1,
      title: 'URL & Chave Pública (Anon)',
      description: credDone
        ? input.source === 'env'
          ? 'Carregadas via arquivo .env / Secrets.'
          : 'Configuradas e validadas neste navegador.'
        : 'Informe a Project URL e a chave anon/publishable do seu projeto Supabase.',
      status: credDone ? 'done' : 'pending',
    },
    {
      id: 'network',
      stepNumber: 2,
      title: 'Comunicação API & Auth',
      description: !credDone
        ? 'Aguardando credenciais.'
        : authDone
          ? 'Servidor Supabase acessível e respondendo.'
          : input.error || 'Sem resposta do servidor Supabase. Verifique URL, chave e internet.',
      status: !credDone ? 'pending' : authDone ? 'done' : 'error',
    },
    {
      id: 'schema',
      stepNumber: 3,
      title: 'Schema SQL v2 (19 Tabelas + RPCs)',
      description: !credDone
        ? 'Aguardando conexão.'
        : schemaDone
          ? `Estrutura completa ativa (${input.obrasCount} obra(s) na nuvem).`
          : schemaPartial
            ? 'Tabelas básicas encontradas, mas falta atualizar o SQL para Multi-Usuário & Tempo Real.'
            : schemaMissing
              ? `Tabelas pendentes (${(input.missingTables || []).join(', ') || 'execute schema.sql'}).`
              : 'Execute o script supabase/schema.sql no SQL Editor do Supabase.',
      status: !credDone
        ? 'pending'
        : schemaDone
          ? 'done'
          : schemaPartial
            ? 'warn'
            : 'error',
    },
    {
      id: 'session',
      stepNumber: 4,
      title: 'Workspace & Sessão Autenticada',
      description: !schemaDone
        ? 'Disponível após aplicar o script SQL completo.'
        : syncDone
          ? input.isAuthenticated
            ? 'Conta Supabase Auth vinculada ao workspace.'
            : 'Workspace inicializado e sessão de portal sincronizada.'
          : 'Entre com e-mail/senha ou clique em "Sincronizar Agora" para inicializar o workspace.',
      status: !schemaDone ? 'pending' : syncDone ? 'done' : 'warn',
    },
    {
      id: 'realtime',
      stepNumber: 5,
      title: 'Sincronização em Tempo Real',
      description: !schemaDone
        ? 'Aguardando Schema SQL v2.'
        : input.realtimeConnected
          ? 'Canal sync_events conectado via WebSocket.'
          : 'Conecte como Gestor ou Portal para ativar atualizações ao vivo.',
      status: !schemaDone ? 'pending' : input.realtimeConnected ? 'done' : 'warn',
    },
  ];
}
