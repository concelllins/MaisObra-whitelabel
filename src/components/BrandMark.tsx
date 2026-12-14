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
  brandName = 'Marca',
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
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7"
        fill={inverted ? 'rgba(255,255,255,0.1)' : 'var(--accent-primary, #1d4ed8)'}
        stroke={inverted ? 'rgba(255,255,255,0.32)' : 'var(--accent-primary, #1d4ed8)'}
        strokeWidth="1.5"
      />
      {logoMarkStyle === 'compass' && (
        <>
          <circle cx="16" cy="11" r="2.3" stroke="white" strokeWidth="1.8" />
          <path
            d="M14.8 13.1L9.5 23.5M17.2 13.1L22.5 23.5M10.5 19.5H21.5"
            stroke="white"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {logoMarkStyle === 'blueprint' && (
        <>
          <rect x="8.5" y="9" width="15" height="14" rx="1.8" stroke="white" strokeWidth="1.8" />
          <path
            d="M8.5 15H17.5M17.5 9V23M13 15V23"
            stroke="white"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </>
      )}
      {logoMarkStyle === 'hexagon' && (
        <>
          <path
            d="M16 7.5L23.5 11.8V20.2L16 24.5L8.5 20.2V11.8L16 7.5Z"
            stroke="white"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M16 15.8V24.5M16 15.8L23.5 11.8M16 15.8L8.5 11.8"
            stroke="white"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {logoMarkStyle === 'building' && (
        <>
          <path
            d="M8.5 23V12.5L16 8.5L23.5 12.5V23"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13 23V16.5H19V23"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 23H24.5"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};
