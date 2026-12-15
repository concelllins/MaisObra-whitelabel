import { ThemeMode, WhiteLabelConfig, WhiteLabelLogoStyle, WhiteLabelModules } from '../types';

function readEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    const val = metaEnv?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

export function normalizeHexColor(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHexColor(hex) || '#1d4ed8';
  const n = parseInt(norm.slice(1), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number },
  ratioB: number
): string {
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(
    a.r * (1 - t) + b.r * t,
    a.g * (1 - t) + b.g * t,
    a.b * (1 - t) + b.b * t
  );
}

function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export const DEFAULT_ENABLED_MODULES: WhiteLabelModules = {
  classificados: true,
  propaganda: true,
  visitantePortal: true,
  orcamentos: true,
};

export function buildDefaultWhiteLabelConfig(): WhiteLabelConfig {
  const brandName = readEnv('VITE_WL_BRAND_NAME') || 'MaisObra';
  const brandTagline = readEnv('VITE_WL_TAGLINE') || 'Gestão de Obra';
  const logoDataUrl = readEnv('VITE_WL_LOGO_URL');
  const customPrimaryColor = normalizeHexColor(readEnv('VITE_WL_PRIMARY_COLOR')) || '';
  const customRailColor = normalizeHexColor(readEnv('VITE_WL_RAIL_COLOR')) || '';
  const supportName = readEnv('VITE_WL_SUPPORT_NAME') || `Suporte Técnico`;
  const supportWhatsapp = readEnv('VITE_WL_SUPPORT_WHATSAPP');
  const supportEmail = readEnv('VITE_WL_SUPPORT_EMAIL');
  const footerText = readEnv('VITE_WL_FOOTER_TEXT');
  const domainLabel = readEnv('VITE_WL_DOMAIN');

  return {
    brandName,
    brandTagline,
    logoDataUrl,
    logoMarkStyle: 'building',
    customPrimaryColor,
    customRailColor,
    loginHeroImageUrl: '',
    loginEyebrow: '',
    loginHeadline: '',
    loginSubtext: '',
    showDemoHints: true,
    allowGestorSelfRegister: true,
    footerText,
    supportName,
    supportWhatsapp,
    supportEmail,
    signatureProviderLabel: 'Assinatura Eletrônica Nativa',
    domainLabel,
    hidePlatformAttribution: true,
    enabledModules: { ...DEFAULT_ENABLED_MODULES },
  };
}

export const DEFAULT_WHITE_LABEL_CONFIG: WhiteLabelConfig = buildDefaultWhiteLabelConfig();

export const WHITE_LABEL_PRESETS: {
  id: string;
  label: string;
  desc: string;
  primaryColor: string;
  railColor: string;
  logoMarkStyle: WhiteLabelLogoStyle;
  brandTagline: string;
}[] = [
  {
    id: 'engenharia_azul',
    label: 'Engenharia Azul',
    desc: 'Azul cobalto com rail obsídiana',
    primaryColor: '#1d4ed8',
    railColor: '#0b1220',
    logoMarkStyle: 'building',
    brandTagline: 'Engenharia & Obras',
  },
  {
    id: 'construtora_esmeralda',
    label: 'Construtora Esmeralda',
    desc: 'Verde técnico com grafite escuro',
    primaryColor: '#047857',
    railColor: '#0d1b18',
    logoMarkStyle: 'blueprint',
    brandTagline: 'Gestão de Canteiro',
  },
  {
    id: 'incorporadora_ouro',
    label: 'Incorporadora Ouro',
    desc: 'Âmbar metálico com carvão fosco',
    primaryColor: '#b45309',
    railColor: '#18181b',
    logoMarkStyle: 'hexagon',
    brandTagline: 'Alto Padrão & Incorporação',
  },
  {
    id: 'arquitetura_terracota',
    label: 'Estúdio Carmim',
    desc: 'Carmim arquitetônico com slate',
    primaryColor: '#be123c',
    railColor: '#1a1118',
    logoMarkStyle: 'compass',
    brandTagline: 'Arquitetura & Gerenciamento',
  },
];

export function mergeWhiteLabelConfig(
  base: WhiteLabelConfig = DEFAULT_WHITE_LABEL_CONFIG,
  override?: Partial<WhiteLabelConfig> | null
): WhiteLabelConfig {
  if (!override) {
    return {
      ...base,
      enabledModules: { ...DEFAULT_ENABLED_MODULES, ...base.enabledModules },
    };
  }
  const mergedModules: WhiteLabelModules = {
    ...DEFAULT_ENABLED_MODULES,
    ...(base.enabledModules || {}),
    ...(override.enabledModules || {}),
  };
  const validLogoStyle: WhiteLabelLogoStyle =
    override.logoMarkStyle === 'building' ||
    override.logoMarkStyle === 'compass' ||
    override.logoMarkStyle === 'blueprint' ||
    override.logoMarkStyle === 'hexagon'
      ? override.logoMarkStyle
      : base.logoMarkStyle;

  return {
    ...base,
    ...override,
    brandName:
      typeof override.brandName === 'string' && override.brandName.trim()
        ? override.brandName
        : base.brandName,
    brandTagline:
      typeof override.brandTagline === 'string' ? override.brandTagline : base.brandTagline,
    logoMarkStyle: validLogoStyle,
    customPrimaryColor:
      override.customPrimaryColor !== undefined
        ? normalizeHexColor(override.customPrimaryColor) || ''
        : base.customPrimaryColor || '',
    customRailColor:
      override.customRailColor !== undefined
        ? normalizeHexColor(override.customRailColor) || ''
        : base.customRailColor || '',
    enabledModules: mergedModules,
  };
}

export function computeWhiteLabelCssVars(
  config: WhiteLabelConfig,
  themeMode: ThemeMode
): Record<string, string> {
  const vars: Record<string, string> = {};
  const primaryHex = normalizeHexColor(config.customPrimaryColor);
  const railHex = normalizeHexColor(config.customRailColor);

  if (primaryHex) {
    const base = hexToRgb(primaryHex);
    const white = { r: 255, g: 255, b: 255 };
    const black = { r: 9, g: 13, b: 22 };
    const lum = relativeLuminance(base);

    // Ensure button text contrast and readable light-surface text
    const accentPrimary = lum > 0.45 ? mixRgb(base, black, 0.28) : primaryHex;
    const accentHover = mixRgb(hexToRgb(accentPrimary), black, 0.24);
    const accentSoft =
      themeMode === 'dark' ? mixRgb(base, black, 0.72) : mixRgb(base, white, 0.88);
    const accentSoftBorder =
      themeMode === 'dark' ? mixRgb(base, white, 0.15) : mixRgb(base, white, 0.45);
    const accentText =
      themeMode === 'dark' ? mixRgb(base, white, 0.58) : lum > 0.35 ? mixRgb(base, black, 0.32) : primaryHex;
    const accentTextDark =
      themeMode === 'dark' ? mixRgb(base, white, 0.72) : mixRgb(base, black, 0.45);
    const accentOnDark = mixRgb(base, white, 0.62);

    vars['--accent-primary'] = accentPrimary;
    vars['--accent-hover'] = accentHover;
    vars['--accent-soft'] = accentSoft;
    vars['--accent-soft-border'] = accentSoftBorder;
    vars['--accent-text'] = accentText;
    vars['--accent-text-dark'] = accentTextDark;
    vars['--accent-on-dark'] = accentOnDark;
  }

  if (railHex) {
    const railRgb = hexToRgb(railHex);
    const white = { r: 255, g: 255, b: 255 };
    const black = { r: 0, g: 0, b: 0 };
    // Keep rail reliably dark/architectural
    const safeRail =
      relativeLuminance(railRgb) > 0.16 ? mixRgb(railRgb, black, 0.55) : railHex;
    const safeRailRgb = hexToRgb(safeRail);
    vars['--rail-bg'] = safeRail;
    vars['--rail-surface'] = mixRgb(safeRailRgb, white, 0.08);
    vars['--rail-border'] = mixRgb(safeRailRgb, white, 0.16);
  }

  return vars;
}

export interface WhiteLabelKitFile {
  format: 'whitelabel-kit-v1';
  exportedAt: string;
  config: WhiteLabelConfig;
}

export function serializeWhiteLabelKit(config: WhiteLabelConfig): string {
  const payload: WhiteLabelKitFile = {
    format: 'whitelabel-kit-v1',
    exportedAt: new Date().toISOString(),
    config: mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, config),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseWhiteLabelKit(
  rawJson: string
): { ok: true; config: WhiteLabelConfig } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Arquivo JSON inválido.' };
    }
    const obj = parsed as Record<string, unknown>;
    const candidate =
      obj.format === 'whitelabel-kit-v1' && obj.config && typeof obj.config === 'object'
        ? (obj.config as Partial<WhiteLabelConfig>)
        : (obj as Partial<WhiteLabelConfig>);

    if (typeof candidate.brandName !== 'string' || !candidate.brandName.trim()) {
      return {
        ok: false,
        error: 'O arquivo não contém uma marca válida (campo "brandName" ausente).',
      };
    }

    return {
      ok: true,
      config: mergeWhiteLabelConfig(DEFAULT_WHITE_LABEL_CONFIG, candidate),
    };
  } catch {
    return { ok: false, error: 'Não foi possível ler o JSON do kit White-Label.' };
  }
}

export function buildBrandFaviconDataUrl(config: WhiteLabelConfig): string {
  if (config.logoDataUrl && /^data:image\//i.test(config.logoDataUrl)) {
    return config.logoDataUrl;
  }
  const fill = normalizeHexColor(config.customPrimaryColor) || '#1d4ed8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="8.5" fill="${fill}"/><path d="M9.5 27V16.2L18 9.2L26.5 16.2V27H9.5Z" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M15.4 27V21C15.4 19.6 16.5 18.5 18 18.5C19.5 18.5 20.6 19.6 20.6 21V27" stroke="#fbbf24" stroke-width="2.1" stroke-linecap="round" fill="none"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
