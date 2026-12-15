import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeSupabaseUrl,
  SupabaseConfigSource,
  validateSupabaseCredentials,
} from '../utils/supabaseConnection';

const RUNTIME_CONFIG_STORAGE_KEY = 'maisobra_supabase_runtime_config_v1';

interface RuntimeSupabaseConfig {
  url: string;
  anonKey: string;
}

const rawEnvUrl = ((import.meta as ImportMeta & { env?: Record<string, unknown> }).env?.VITE_SUPABASE_URL as
  | string
  | undefined)?.trim() ?? '';
const rawEnvKey = ((import.meta as ImportMeta & { env?: Record<string, unknown> }).env
  ?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const envValidation = validateSupabaseCredentials(rawEnvUrl, rawEnvKey);

function readRuntimeConfig(): RuntimeSupabaseConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RuntimeSupabaseConfig>;
    if (!parsed.url || !parsed.anonKey) return null;
    const check = validateSupabaseCredentials(parsed.url, parsed.anonKey);
    if (!check.valid) return null;
    return { url: check.url, anonKey: check.anonKey };
  } catch {
    return null;
  }
}

let cachedClientKey = '';
let cachedClient: SupabaseClient | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore subscriber error
    }
  });
}

export interface ActiveSupabaseConfigInfo {
  configured: boolean;
  source: SupabaseConfigSource;
  url: string;
  anonKey: string;
  hasEnvConfig: boolean;
  hasRuntimeOverride: boolean;
}

export function getSupabaseConfigInfo(): ActiveSupabaseConfigInfo {
  const runtimeCfg = readRuntimeConfig();
  if (runtimeCfg) {
    return {
      configured: true,
      source: 'runtime',
      url: runtimeCfg.url,
      anonKey: runtimeCfg.anonKey,
      hasEnvConfig: envValidation.valid,
      hasRuntimeOverride: true,
    };
  }
  if (envValidation.valid) {
    return {
      configured: true,
      source: 'env',
      url: envValidation.url,
      anonKey: envValidation.anonKey,
      hasEnvConfig: true,
      hasRuntimeOverride: false,
    };
  }
  return {
    configured: false,
    source: 'none',
    url: normalizeSupabaseUrl(rawEnvUrl),
    anonKey: '',
    hasEnvConfig: false,
    hasRuntimeOverride: false,
  };
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfigInfo();
  if (!cfg.configured || !cfg.url || !cfg.anonKey) {
    cachedClientKey = '';
    cachedClient = null;
    return null;
  }
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedClientKey === key) {
    return cachedClient;
  }
  cachedClientKey = key;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return cachedClient;
}

export function setRuntimeSupabaseConfig(
  url: string,
  anonKey: string
): { ok: boolean; error?: string; url?: string } {
  const check = validateSupabaseCredentials(url, anonKey);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        RUNTIME_CONFIG_STORAGE_KEY,
        JSON.stringify({ url: check.url, anonKey: check.anonKey })
      );
    } catch {
      return { ok: false, error: 'O navegador bloqueou o salvamento local da configuração.' };
    }
  }
  cachedClientKey = '';
  cachedClient = null;
  notifyListeners();
  return { ok: true, url: check.url };
}

export function clearRuntimeSupabaseConfig(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RUNTIME_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }
  cachedClientKey = '';
  cachedClient = null;
  notifyListeners();
}

export function subscribeSupabaseConfigChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
