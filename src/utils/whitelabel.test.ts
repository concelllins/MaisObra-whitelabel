import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBrandFaviconDataUrl,
  computeWhiteLabelCssVars,
  DEFAULT_WHITE_LABEL_CONFIG,
  mergeWhiteLabelConfig,
  normalizeHexColor,
  parseWhiteLabelKit,
  serializeWhiteLabelKit,
} from './whitelabel';

test('normalizeHexColor normalizes 3-digit and 6-digit hex strings', () => {
  assert.equal(normalizeHexColor('#ABC'), '#aabbcc');
  assert.equal(normalizeHexColor('1d4ed8'), '#1d4ed8');
  assert.equal(normalizeHexColor('invalid'), null);
  assert.equal(normalizeHexColor(''), null);
});

test('mergeWhiteLabelConfig preserves defaults and safely overrides fields', () => {
  const merged = mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, {
    brandName: 'Construtora Horizonte',
    customPrimaryColor: '#0F766E',
    showDemoHints: false,
    enabledModules: {
      classificados: false,
      propaganda: false,
      visitantePortal: true,
      orcamentos: true,
    },
  });

  assert.equal(merged.brandName, 'Construtora Horizonte');
  assert.equal(merged.customPrimaryColor, '#0f766e');
  assert.equal(merged.showDemoHints, false);
  assert.equal(merged.enabledModules.classificados, false);
  assert.equal(merged.enabledModules.propaganda, false);
  assert.equal(merged.enabledModules.visitantePortal, true);
});

test('computeWhiteLabelCssVars produces accent and rail variables when custom colors are set', () => {
  const cfg = mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, {
    customPrimaryColor: '#ea580c',
    customRailColor: '#18181b',
  });
  const lightVars = computeWhiteLabelCssVars(cfg, 'light');
  assert.ok(lightVars['--accent-primary']?.startsWith('#'));
  assert.ok(lightVars['--accent-hover']?.startsWith('#'));
  assert.ok(lightVars['--accent-soft']?.startsWith('#'));
  assert.equal(lightVars['--rail-bg'], '#18181b');
  assert.ok(lightVars['--rail-surface']?.startsWith('#'));

  const darkVars = computeWhiteLabelCssVars(cfg, 'dark');
  assert.notEqual(darkVars['--accent-soft'], lightVars['--accent-soft']);
});

test('serializeWhiteLabelKit and parseWhiteLabelKit roundtrip valid kits and reject bad JSON', () => {
  const custom = mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, {
    brandName: 'Engenharia Alfa',
    brandTagline: 'Plataforma de Obras',
    customPrimaryColor: '#047857',
    footerText: '© Engenharia Alfa',
    enabledModules: {
      classificados: false,
      propaganda: false,
      visitantePortal: true,
      orcamentos: true,
    },
  });

  const json = serializeWhiteLabelKit(custom);
  const parsed = parseWhiteLabelKit(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.config.brandName, 'Engenharia Alfa');
    assert.equal(parsed.config.customPrimaryColor, '#047857');
    assert.equal(parsed.config.enabledModules.propaganda, false);
  }

  const bad = parseWhiteLabelKit('{broken');
  assert.equal(bad.ok, false);

  const missingBrand = parseWhiteLabelKit(JSON.stringify({ brandName: '' }));
  assert.equal(missingBrand.ok, false);
});

test('buildBrandFaviconDataUrl uses custom logoDataUrl or generates dynamic SVG data URI', () => {
  assert.equal(DEFAULT_WHITE_LABEL_CONFIG.brandName, 'MaisObra');
  assert.equal(DEFAULT_WHITE_LABEL_CONFIG.brandTagline, 'Gestão de Obra');

  const withLogo = mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, {
    logoDataUrl: 'data:image/png;base64,AAAA',
  });
  assert.equal(buildBrandFaviconDataUrl(withLogo), 'data:image/png;base64,AAAA');

  const withoutLogo = mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, {
    logoDataUrl: '',
    customPrimaryColor: '#047857',
  });
  const favicon = buildBrandFaviconDataUrl(withoutLogo);
  assert.ok(favicon.startsWith('data:image/svg+xml'));
  const decoded = decodeURIComponent(favicon);
  assert.ok(decoded.includes('#047857'));
  assert.ok(decoded.includes('#fbbf24'));
});
