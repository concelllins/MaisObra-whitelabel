import React from 'react';
import { WhiteLabelLogoStyle } from '../types';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
  logoDataUrl?: string;
  logoMarkStyle?: WhiteLabelLogoStyle;
  brandName?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'h-7 w-7',
  inverted = false,
  logoDataUrl,
  logoMarkStyle = 'building',
  brandName = 'MaisObra',
}) => {
  if (logoDataUrl && logoDataUrl.trim()) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg ${
          inverted ? 'bg-white/10 ring-1 ring-white/25' : 'bg-white ring-1 ring-slate-200'
        } ${className}`}
      >
        <img
          src={logoDataUrl}
          alt={brandName}
          className="h-full w-full object-contain p-0.5"
        />
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8.5"
        fill={inverted ? 'rgba(255,255,255,0.1)' : 'var(--accent-primary, #1d4ed8)'}
        stroke={inverted ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.22)'}
        strokeWidth="1.4"
      />

      {logoMarkStyle === 'compass' && (
        <>
          <circle cx="18" cy="12.5" r="2.5" stroke="white" strokeWidth="2" />
          <path
            d="M16.6 14.8L10.8 26.5M19.4 14.8L25.2 26.5M12 22H24"
            stroke="white"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {logoMarkStyle === 'blueprint' && (
        <>
          <rect x="9.5" y="10" width="17" height="16" rx="2" stroke="white" strokeWidth="2" />
          <path
            d="M9.5 17H19.5M19.5 10V26M14.5 17V26"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {logoMarkStyle === 'hexagon' && (
        <>
          <path
            d="M18 8.2L26.5 13.1V22.9L18 27.8L9.5 22.9V13.1L18 8.2Z"
            stroke="white"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M18 17.8V27.8M18 17.8L26.5 13.1M18 17.8L9.5 13.1"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {logoMarkStyle === 'building' && (
        <>
          {/* Pentagonal House-O emblem matching the "O" of MaisObra */}
          <path
            d="M9.5 27V16.2L18 9.2L26.5 16.2V27H9.5Z"
            stroke="white"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Warm arched doorway silhouette */}
          <path
            d="M15.4 27V21C15.4 19.6 16.5 18.5 18 18.5C19.5 18.5 20.6 19.6 20.6 21V27"
            stroke="#fbbf24"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};

interface BrandWordmarkProps {
  brandName?: string;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Custom MaisObra logotype using only the name with the "O" crafted as a clean house
 * silhouette and arched doorway (and clean unadorned "Mais" lettering).
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  brandName = 'MaisObra',
  tone = 'light',
  size = 'md',
  className = '',
}) => {
  const trimmed = brandName.trim() || 'MaisObra';
  const isMaisObra = trimmed.toLowerCase() === 'maisobra';

  const sizeClass =
    size === 'sm'
      ? 'text-[15px]'
      : size === 'lg'
        ? 'text-xl'
        : 'text-[17px]';

  if (!isMaisObra) {
    return (
      <span
        className={`font-display font-extrabold tracking-tight whitespace-nowrap ${sizeClass} ${
          tone === 'light' ? 'text-white' : 'text-slate-900'
        } ${className}`}
      >
        {trimmed}
      </span>
    );
  }

  const heightClass =
    size === 'sm'
      ? 'h-[32px]'
      : size === 'lg'
        ? 'h-[42px]'
        : 'h-[36px]';

  const maisText = tone === 'light' ? '#f1f5f9' : '#1e293b';
  const obraAccent = tone === 'light' ? '#60a5fa' : 'var(--accent-primary, #1d4ed8)';
  const obraText = tone === 'light' ? '#ffffff' : '#0f172a';
  const windowWarm = tone === 'light' ? '#fbbf24' : '#f59e0b';
  const baseLine = tone === 'light' ? 'rgba(148, 163, 184, 0.45)' : 'rgba(15, 23, 42, 0.18)';

  return (
    <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
      <span className="sr-only">MaisObra</span>
      <svg
        viewBox="0 0 162 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="MaisObra"
        className={`${heightClass} w-auto select-none block`}
      >
        {/* Clean "Mais" lettering with no drawing above the M */}
        <text
          x="3"
          y="36"
          fill={maisText}
          fontFamily="'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif"
          fontSize="28"
          fontWeight="700"
          letterSpacing="-0.5"
        >
          Mais
        </text>

        {/* Letter "O" crafted as a pentagonal house outline with pitched roof & doorway */}
        <path
          d="M72 36V19L85.5 8L99 19V36H72Z"
          stroke={obraAccent}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Warm arched doorway silhouette inside the base of House-O */}
        <path
          d="M82.3 36V27.5C82.3 25.7 83.7 24.3 85.5 24.3C87.3 24.3 88.7 25.7 88.7 27.5V36"
          stroke={windowWarm}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Letters "bra" anchored seamlessly after House-O */}
        <text
          x="103.5"
          y="36"
          fill={obraText}
          fontFamily="'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif"
          fontSize="28"
          fontWeight="800"
          letterSpacing="-0.4"
        >
          bra
        </text>

        {/* Continuous architectural foundation line uniting the name */}
        <path
          d="M3 41H151"
          stroke={baseLine}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M72 41H99"
          stroke={obraAccent}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
};

interface BrandLockupProps {
  brandName?: string;
  brandTagline?: string;
  logoDataUrl?: string;
  logoMarkStyle?: WhiteLabelLogoStyle;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showTagline?: boolean;
  className?: string;
}

/**
 * Renders the pure name+house-O logo when brandName is "MaisObra" (without a separate side box),
 * or falls back to [BrandMark] + [Custom Brand Name] when customized via White-Label.
 */
export const BrandLockup: React.FC<BrandLockupProps> = ({
  brandName = 'MaisObra',
  brandTagline,
  logoDataUrl,
  logoMarkStyle = 'building',
  tone = 'light',
  size = 'md',
  inverted = false,
  showTagline = false,
  className = '',
}) => {
  const trimmed = brandName.trim() || 'MaisObra';
  const usePureNameHouseLogo =
    trimmed.toLowerCase() === 'maisobra' && !(logoDataUrl && logoDataUrl.trim());

  if (usePureNameHouseLogo) {
    return (
      <div className={`min-w-0 leading-none ${className}`}>
        <BrandWordmark brandName={trimmed} tone={tone} size={size} />
        {showTagline && brandTagline && (
          <span
            className={`text-[10px] font-medium tracking-wide truncate block mt-0.5 ${
              tone === 'light' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {brandTagline}
          </span>
        )}
      </div>
    );
  }

  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7';

  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      <BrandMark
        className={`${iconSize} shrink-0`}
        logoDataUrl={logoDataUrl}
        logoMarkStyle={logoMarkStyle}
        brandName={trimmed}
        inverted={inverted}
      />
      <div className="min-w-0 leading-none">
        <BrandWordmark brandName={trimmed} tone={tone} size={size} className="block truncate" />
        {showTagline && brandTagline && (
          <span
            className={`text-[10px] font-medium tracking-wide truncate block mt-0.5 ${
              tone === 'light' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {brandTagline}
          </span>
        )}
      </div>
    </div>
  );
};
