import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEnvFileSnippet,
  buildSupabaseDiagnostics,
  inspectSupabaseKey,
  isValidSupabaseUrl,
  normalizeSupabaseUrl,
  validateSupabaseCredentials,
} from './supabaseConnection';

function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature_mock_1234567890`;
}

test('normalizeSupabaseUrl strips REST/Auth suffixes and trailing slashes', () => {
  assert.equal(
    normalizeSupabaseUrl('  https://abcxyz.supabase.co/rest/v1/  '),
    'https://abcxyz.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://abcxyz.supabase.co/auth/v1///'),
    'https://abcxyz.supabase.co'
  );
  assert.equal(normalizeSupabaseUrl('https://abcxyz.supabase.co/'), 'https://abcxyz.supabase.co');
});

test('isValidSupabaseUrl accepts HTTPS projects and localhost HTTP only', () => {
  assert.equal(isValidSupabaseUrl('https://proj123.supabase.co'), true);
  assert.equal(isValidSupabaseUrl('http://localhost:54321'), true);
  assert.equal(isValidSupabaseUrl('http://127.0.0.1:54321'), true);
  assert.equal(isValidSupabaseUrl('http://proj123.supabase.co'), false);
  assert.equal(isValidSupabaseUrl('not-a-url'), false);
});

test('inspectSupabaseKey accepts anon JWT and sb_publishable keys, and blocks service_role/sb_secret', () => {
  const anonJwt = makeJwt({ iss: 'supabase', role: 'anon', exp: 2000000000 });
  const serviceJwt = makeJwt({ iss: 'supabase', role: 'service_role', exp: 2000000000 });

  const anonRes = inspectSupabaseKey(anonJwt);
  assert.equal(anonRes.valid, true);
  assert.equal(anonRes.kind, 'anon_jwt');

  const pubRes = inspectSupabaseKey('sb_publishable_abcdefghijklmnopqrstuvwxyz123456');
  assert.equal(pubRes.valid, true);
  assert.equal(pubRes.kind, 'publishable');

  const srvRes = inspectSupabaseKey(serviceJwt);
  assert.equal(srvRes.valid, false);
  assert.equal(srvRes.kind, 'service_role_blocked');

  const secRes = inspectSupabaseKey('sb_secret_abcdefghijklmnopqrstuvwxyz123456');
  assert.equal(secRes.valid, false);
  assert.equal(secRes.kind, 'service_role_blocked');

  const badRes = inspectSupabaseKey('short');
  assert.equal(badRes.valid, false);
  assert.equal(badRes.kind, 'invalid');
});

test('validateSupabaseCredentials normalizes valid pair and returns descriptive errors', () => {
  const anonJwt = makeJwt({ iss: 'supabase', role: 'anon' });
  const ok = validateSupabaseCredentials('https://myproj.supabase.co/rest/v1/', ` ${anonJwt} `);
  assert.equal(ok.valid, true);
  assert.equal(ok.url, 'https://myproj.supabase.co');
  assert.equal(ok.anonKey, anonJwt);

  const missingUrl = validateSupabaseCredentials('', anonJwt);
  assert.equal(missingUrl.valid, false);
  assert.match(missingUrl.error || '', /URL/i);

  const blockedService = validateSupabaseCredentials(
    'https://myproj.supabase.co',
    makeJwt({ iss: 'supabase', role: 'service_role' })
  );
  assert.equal(blockedService.valid, false);
  assert.match(blockedService.error || '', /service_role/i);
});

test('buildEnvFileSnippet formats VITE_* variables cleanly', () => {
  const snippet = buildEnvFileSnippet('https://proj.supabase.co/', 'sb_publishable_1234567890abcdef');
  assert.match(snippet, /VITE_SUPABASE_URL="https:\/\/proj\.supabase\.co"/);
  assert.match(snippet, /VITE_SUPABASE_ANON_KEY="sb_publishable_1234567890abcdef"/);
});

test('buildSupabaseDiagnostics produces accurate 5-step diagnostics for each lifecycle state', () => {
  const unconfigured = buildSupabaseDiagnostics({
    configured: false,
    source: 'none',
    authReachable: false,
    tablesReady: false,
    multiUserReady: false,
    workspaceInitialized: false,
    obrasCount: 0,
    isAuthenticated: false,
    portalCloudConnected: false,
    realtimeConnected: false,
  });
  assert.equal(unconfigured.length, 5);
  assert.equal(unconfigured[0].status, 'pending');

  const missingTables = buildSupabaseDiagnostics({
    configured: true,
    source: 'runtime',
    authReachable: true,
    tablesReady: false,
    multiUserReady: false,
    workspaceInitialized: false,
    obrasCount: 0,
    isAuthenticated: false,
    portalCloudConnected: false,
    realtimeConnected: false,
    missingTables: ['workspace_state', 'obras'],
  });
  assert.equal(missingTables[0].status, 'done');
  assert.equal(missingTables[1].status, 'done');
  assert.equal(missingTables[2].status, 'error');

  const ready = buildSupabaseDiagnostics({
    configured: true,
    source: 'env',
    authReachable: true,
    tablesReady: true,
    multiUserReady: true,
    workspaceInitialized: true,
    obrasCount: 3,
    isAuthenticated: true,
    portalCloudConnected: true,
    realtimeConnected: true,
  });
  assert.ok(ready.every((step) => step.status === 'done'));
  assert.match(ready[2].description, /3 obra/);
});
