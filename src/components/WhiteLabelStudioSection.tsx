import React, { useRef, useState } from 'react';
import {
  Building2,
  Check,
  Compass,
  Download,
  Eye,
  FileSignature,
  Globe,
  Headphones,
  Hexagon,
  ImagePlus,
  Layers,
  Palette,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { WhiteLabelConfig, WhiteLabelLogoStyle, WhiteLabelModules } from '../types';
import {
  normalizeHexColor,
  parseWhiteLabelKit,
  serializeWhiteLabelKit,
  WHITE_LABEL_PRESETS,
} from '../utils/whitelabel';
import { BrandMark } from './BrandMark';

interface WhiteLabelStudioSectionProps {
  whiteLabel: WhiteLabelConfig;
  onUpdateWhiteLabel: (patch: Partial<WhiteLabelConfig>) => void;
  onResetWhiteLabel: () => void;
}

const LOGO_STYLE_OPTIONS: {
  id: WhiteLabelLogoStyle;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'building', label: 'Edificação', icon: Building2 },
  { id: 'compass', label: 'Compasso', icon: Compass },
  { id: 'blueprint', label: 'Projeto', icon: Ruler },
  { id: 'hexagon', label: 'Módulo Hex', icon: Hexagon },
];

const MODULE_FLAGS: {
  key: keyof WhiteLabelModules;
  label: string;
  desc: string;
}[] = [
  {
    key: 'classificados',
    label: 'Classificados de Imóveis & Terrenos',
    desc: 'Exibe a aba Classificados para captação e publicação de oportunidades.',
  },
  {
    key: 'propaganda',
    label: 'Espaços Publicitários (Banners)',
    desc: 'Exibe banners de patrocinadores no Painel Geral e na barra lateral. Desative para licenças pagas sem anúncios.',
  },
  {
    key: 'orcamentos',
    label: 'Orçamentos & Propostas',
    desc: 'Habilita o módulo de recebimento e análise de propostas de fornecedores.',
  },
  {
    key: 'visitantePortal',
    label: 'Portal do Visitante',
    desc: 'Permite o acesso de visitantes externos vinculados à obra.',
  },
];

function resizeImageFileToDataUrl(
  file: File,
  maxDim: number,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw) {
        reject(new Error('Falha ao ler imagem'));
        return;
      }
      if (file.type === 'image/svg+xml' && raw.length < 48_000) {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, preserveTransparency ? undefined : 0.84));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}

export const WhiteLabelStudioSection: React.FC<WhiteLabelStudioSectionProps> = ({
  whiteLabel,
  onUpdateWhiteLabel,
  onResetWhiteLabel,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const kitImportRef = useRef<HTMLInputElement | null>(null);

  const [kitFeedback, setKitFeedback] = useState<{
    type: 'ok' | 'err';
    message: string;
  } | null>(null);
  const [savedPing, setSavedPing] = useState(false);

  const showSavedFeedback = () => {
    setSavedPing(true);
    window.setTimeout(() => setSavedPing(false), 1800);
  };

  const handlePatch = (patch: Partial<WhiteLabelConfig>) => {
    onUpdateWhiteLabel(patch);
    showSavedFeedback();
  };

  const handleToggleModule = (key: keyof WhiteLabelModules, enabled: boolean) => {
    onUpdateWhiteLabel({
      enabledModules: {
        ...whiteLabel.enabledModules,
        [key]: enabled,
      },
    });
    showSavedFeedback();
  };

  const handlePickLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 256, true);
      handlePatch({ logoDataUrl: dataUrl });
    } catch {
      setKitFeedback({ type: 'err', message: 'Não foi possível processar a imagem do logotipo.' });
    }
  };

  const handlePickHero = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 1280, false);
      handlePatch({ loginHeroImageUrl: dataUrl });
    } catch {
      setKitFeedback({ type: 'err', message: 'Não foi possível processar a imagem de capa.' });
    }
  };

  const handleExportKit = () => {
    const json = serializeWhiteLabelKit(whiteLabel);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug = (whiteLabel.brandName || 'whitelabel')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const a = document.createElement('a');
    a.href = url;
    a.download = `kit-whitelabel-${slug || 'marca'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setKitFeedback({
      type: 'ok',
      message: 'Kit White-Label (.json) exportado! Você pode importar este arquivo em qualquer cliente.',
    });
  };

  const handleImportKit = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseWhiteLabelKit(text);
      if (!parsed.ok) {
        setKitFeedback({ type: 'err', message: parsed.error });
        return;
      }
      onUpdateWhiteLabel(parsed.config);
      setKitFeedback({
        type: 'ok',
        message: `Marca "${parsed.config.brandName}" aplicada com sucesso!`,
      });
    };
    reader.readAsText(file);
  };

  const previewPrimary = normalizeHexColor(whiteLabel.customPrimaryColor) || '#1d4ed8';
  const previewRail = normalizeHexColor(whiteLabel.customRailColor) || '#0b1220';

  return (
    <section
      id="sec-cfg-whitelabel"
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 scroll-mt-20"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Identidade White-Label &amp; Comercialização
              </h2>
              {savedPing && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Check className="h-3.5 w-3.5" /> Aplicado ao vivo
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalize marca, logotipo, paleta HEX, tela de login, módulos comerciais e exporte kits completos para revenda.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportKit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Kit (.json)
          </button>

          <input
            ref={kitImportRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportKit}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => kitImportRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar Kit
          </button>

          <button
            type="button"
            onClick={() => {
              onResetWhiteLabel();
              setKitFeedback({
                type: 'ok',
                message: 'Configuração White-Label restaurada para os padrões.',
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar
          </button>
        </div>
      </div>

      {kitFeedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            kitFeedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {kitFeedback.message}
        </div>
      )}

      {/* Live Brand Mini Preview */}
      <div
        className="rounded-2xl border border-slate-800 p-4 sm:p-5 text-white flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shadow-sm"
        style={{ backgroundColor: previewRail }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandMark
            className="h-11 w-11 shrink-0"
            logoDataUrl={whiteLabel.logoDataUrl}
            logoMarkStyle={whiteLabel.logoMarkStyle}
            brandName={whiteLabel.brandName}
          />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
              Pré-visualização em tempo real
            </p>
            <p className="font-display text-lg font-extrabold tracking-tight text-white truncate">
              {whiteLabel.brandName || 'Sua Marca'}
            </p>
            <p className="text-xs text-slate-300 truncate">
              {whiteLabel.brandTagline || 'Gestão Executiva'}
              {whiteLabel.domainLabel?.trim() ? ` · ${whiteLabel.domainLabel.trim()}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
            style={{ backgroundColor: previewPrimary }}
          >
            <Eye className="h-3.5 w-3.5" />
            Cor Primária ({previewPrimary.toUpperCase()})
          </span>
        </div>
      </div>

      {/* Commercial Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Palette className="h-4 w-4 text-blue-700" />
          <span>Temas Prontos para Comercialização</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {WHITE_LABEL_PRESETS.map((preset) => {
            const isSelected =
              normalizeHexColor(whiteLabel.customPrimaryColor) === preset.primaryColor &&
              normalizeHexColor(whiteLabel.customRailColor) === preset.railColor;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  handlePatch({
                    customPrimaryColor: preset.primaryColor,
                    customRailColor: preset.railColor,
                    logoMarkStyle: preset.logoMarkStyle,
                    brandTagline: preset.brandTagline,
                  })
                }
                className={`rounded-xl border p-3 text-left transition-all ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/50 ring-1 ring-blue-700'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 rounded border border-black/10"
                      style={{ backgroundColor: preset.primaryColor }}
                    />
                    <span
                      className="h-4 w-4 rounded border border-black/10"
                      style={{ backgroundColor: preset.railColor }}
                    />
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-blue-700" />}
                </div>
                <p className="mt-2 text-xs font-bold text-slate-900">{preset.label}</p>
                <p className="text-[11px] text-slate-500">{preset.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Brand Identity & Colors */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 border-t border-slate-100 pt-5">
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" />
            Marca, Domínio &amp; Logotipo
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wl-brand-name"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Nome Comercial da Marca *
              </label>
              <input
                id="wl-brand-name"
                type="text"
                value={whiteLabel.brandName}
                onChange={(e) => handlePatch({ brandName: e.target.value })}
                placeholder="Ex: Construtora Horizonte"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wl-brand-tagline"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Subtítulo / Tagline
              </label>
              <input
                id="wl-brand-tagline"
                type="text"
                value={whiteLabel.brandTagline}
                onChange={(e) => handlePatch({ brandTagline: e.target.value })}
                placeholder="Ex: Engenharia & Obras"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wl-domain-label"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Domínio / Subdomínio do Cliente
              </label>
              <input
                id="wl-domain-label"
                type="text"
                value={whiteLabel.domainLabel || ''}
                onChange={(e) => handlePatch({ domainLabel: e.target.value })}
                placeholder="Ex: portal.construtorahorizonte.com.br"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="wl-footer-text"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Rodapé Legal (Tela Inicial)
              </label>
              <input
                id="wl-footer-text"
                type="text"
                value={whiteLabel.footerText}
                onChange={(e) => handlePatch({ footerText: e.target.value })}
                placeholder={`${whiteLabel.brandName || 'Sua Marca'} · Controle Isolado por Empreendimento`}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Custom Colors */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="wl-primary-hex"
                  className="text-xs font-semibold text-slate-700 truncate"
                >
                  Cor Primária
                </label>
                {whiteLabel.customPrimaryColor && (
                  <button
                    type="button"
                    onClick={() => handlePatch({ customPrimaryColor: '' })}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                  >
                    Padrão
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="color"
                  aria-label="Seletor de cor primária"
                  value={previewPrimary}
                  onChange={(e) => handlePatch({ customPrimaryColor: e.target.value })}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                />
                <input
                  id="wl-primary-hex"
                  type="text"
                  value={whiteLabel.customPrimaryColor || ''}
                  onChange={(e) => handlePatch({ customPrimaryColor: e.target.value })}
                  placeholder="#1d4ed8"
                  className="min-w-0 w-full flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="wl-rail-hex"
                  className="text-xs font-semibold text-slate-700 truncate"
                >
                  Cor do Menu Lateral
                </label>
                {whiteLabel.customRailColor && (
                  <button
                    type="button"
                    onClick={() => handlePatch({ customRailColor: '' })}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                  >
                    Padrão
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <input
                  type="color"
                  aria-label="Seletor de cor do menu"
                  value={previewRail}
                  onChange={(e) => handlePatch({ customRailColor: e.target.value })}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                />
                <input
                  id="wl-rail-hex"
                  type="text"
                  value={whiteLabel.customRailColor || ''}
                  onChange={(e) => handlePatch({ customRailColor: e.target.value })}
                  placeholder="#0b1220"
                  className="min-w-0 w-full flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Logo Upload & Vector Style */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Logotipo &amp; Ícone Vetorial
          </h3>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5">
                <BrandMark
                  className="h-9 w-9"
                  logoDataUrl={whiteLabel.logoDataUrl}
                  logoMarkStyle={whiteLabel.logoMarkStyle}
                  brandName={whiteLabel.brandName}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handlePickLogo}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-blue-700" />
                    Enviar Logo (PNG/SVG)
                  </button>
                  {whiteLabel.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => handlePatch({ logoDataUrl: '' })}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Ou escolha um ícone geométrico exclusivo abaixo caso não utilize imagem própria.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {LOGO_STYLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = whiteLabel.logoMarkStyle === opt.id && !whiteLabel.logoDataUrl;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePatch({ logoMarkStyle: opt.id, logoDataUrl: '' })}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Support & Signature Provider */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Headphones className="h-3.5 w-3.5 text-blue-700" />
              Suporte da Revenda &amp; Assinatura Digital
            </h4>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  Nome do Suporte
                </label>
                <input
                  type="text"
                  value={whiteLabel.supportName}
                  onChange={(e) => handlePatch({ supportName: e.target.value })}
                  placeholder="Suporte Técnico"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  WhatsApp Suporte
                </label>
                <input
                  type="tel"
                  value={whiteLabel.supportWhatsapp}
                  onChange={(e) => handlePatch({ supportWhatsapp: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                  E-mail Suporte
                </label>
                <input
                  type="email"
                  value={whiteLabel.supportEmail}
                  onChange={(e) => handlePatch({ supportEmail: e.target.value })}
                  placeholder="suporte@suaempresa.com.br"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-600">
                  <FileSignature className="h-3 w-3" />
                  Rótulo Assinatura Nativa
                </label>
                <input
                  type="text"
                  value={whiteLabel.signatureProviderLabel}
                  onChange={(e) => handlePatch({ signatureProviderLabel: e.target.value })}
                  placeholder="Assinatura Eletrônica Nativa"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Login Customization & Commercial Modules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 border-t border-slate-100 pt-5">
        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tela de Login &amp; Onboarding Comercial
          </h3>

          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Imagem de Capa do Login (Upload ou URL opcional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={whiteLabel.loginHeroImageUrl || ''}
                  onChange={(e) => handlePatch({ loginHeroImageUrl: e.target.value })}
                  placeholder="Padrão arquitetônico do sistema"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                />
                <input
                  ref={heroInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePickHero}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => heroInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Enviar Foto
                </button>
                {whiteLabel.loginHeroImageUrl && (
                  <button
                    type="button"
                    onClick={() => handlePatch({ loginHeroImageUrl: '' })}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-500 hover:text-red-600"
                    title="Restaurar imagem padrão"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Sobretítulo (Eyebrow) do Login
                </label>
                <input
                  type="text"
                  value={whiteLabel.loginEyebrow || ''}
                  onChange={(e) => handlePatch({ loginEyebrow: e.target.value })}
                  placeholder="Automático no idioma"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Título Principal do Login
                </label>
                <input
                  type="text"
                  value={whiteLabel.loginHeadline || ''}
                  onChange={(e) => handlePatch({ loginHeadline: e.target.value })}
                  placeholder="Automático no idioma"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Subtítulo de Apresentação no Login
              </label>
              <input
                type="text"
                value={whiteLabel.loginSubtext || ''}
                onChange={(e) => handlePatch({ loginSubtext: e.target.value })}
                placeholder="Automático no idioma"
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whiteLabel.showDemoHints !== false}
                  onChange={(e) => handlePatch({ showDemoHints: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-800 block">
                    Exibir dicas de credenciais iniciais no Login
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Recomendado desativar em ambientes de produção para clientes finais.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whiteLabel.allowGestorSelfRegister !== false}
                  onChange={(e) => handlePatch({ allowGestorSelfRegister: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-800 block">
                    Permitir auto-cadastro de Gestor na tela inicial
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Desative caso você crie os acessos manualmente para cada cliente comprador.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            Módulos Habilitados na Licença
          </h3>

          <div className="space-y-2.5">
            {MODULE_FLAGS.map((flag) => {
              const checked = whiteLabel.enabledModules[flag.key] !== false;
              return (
                <label
                  key={flag.key}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer hover:bg-white transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => handleToggleModule(flag.key, e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {flag.label}
                    </span>
                    <span className="text-[11px] text-slate-500">{flag.desc}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
