import React, { useId } from "react";

/**
 * Bespoke ChemChamp Geometric Brand Mark (SVG)
 * Fusion of a Hexagonal Benzene Shield + Precision Erlenmeyer Flask + Champion Spark
 */
export function BrandMark({ size = 36, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const bgGradId = `cc-bg-${uid}`;
  const liquidGradId = `cc-liq-${uid}`;
  const sparkGradId = `cc-spk-${uid}`;
  const shineGradId = `cc-shn-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgGradId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id={shineGradId} x1="12" y1="4" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={liquidGradId} x1="20" y1="36" x2="44" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id={sparkGradId} x1="32" y1="8" x2="46" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Rounded Squircle Base */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgGradId})`} />
      {/* Subtle Top Glass Highlight */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${shineGradId})`} />
      {/* Crisp Inner Rim */}
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Subtle Benzene Hexagon Watermark Behind Flask */}
      <path
        d="M32 10L50 20.4V41.6L32 52L14 41.6V20.4L32 10Z"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Conical Erlenmeyer Flask Body */}
      <path
        d="M26 17H38M28 17V26.2L18.4 43.2C17.1 45.5 18.8 48.5 21.5 48.5H42.5C45.2 48.5 46.9 45.5 45.6 43.2L36 26.2V17"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Glowing Liquid Wave Inside Flask */}
      <path
        d="M23.2 37.8C26.5 35.8 29.8 39.2 33.2 37.6C36.1 36.2 38.8 36.8 40.9 37.9L43.6 42.9C44.3 44.2 43.3 45.8 41.8 45.8H22.2C20.7 45.8 19.7 44.2 20.4 42.9L23.2 37.8Z"
        fill={`url(#${liquidGradId})`}
      />

      {/* Rising Reaction Bubbles */}
      <circle cx="29.5" cy="41.2" r="1.6" fill="#059669" fillOpacity="0.7" />
      <circle cx="35.2" cy="42.4" r="1.2" fill="#059669" fillOpacity="0.55" />
      <circle cx="31.8" cy="31.5" r="1.7" fill="#FFFFFF" fillOpacity="0.92" />

      {/* Champion 4-Point Sparkle Star Above Flask */}
      <path
        d="M44.5 10.5L46 14.3L49.8 15.8L46 17.3L44.5 21.1L43 17.3L39.2 15.8L43 14.3L44.5 10.5Z"
        fill={`url(#${sparkGradId})`}
      />
    </svg>
  );
}

/**
 * Full ChemChamp Brand Lockup (Emblem + Two-Tone Wordmark + Badge)
 */
export default function BrandLogo({
  size = "md", // sm | md | lg
  badge = "PRO",
  subtitle = "",
  hideSubtitleOnMobile = true,
  showWordmark = true,
  className = "",
}) {
  const iconSize = size === "sm" ? 32 : size === "lg" ? 44 : 36;
  const textClass =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-2xl"
      : "text-lg";

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-2.5 group select-none ${className}`}>
      <BrandMark
        size={iconSize}
        className="drop-shadow-[0_4px_12px_rgba(16,185,129,0.28)] group-hover:scale-105 transition-transform duration-200"
      />

      {showWordmark && (
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`${textClass} font-normal text-white tracking-wide`}
              style={{ fontFamily: "'Righteous', 'Outfit', sans-serif" }}
            >
              Chem
              <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
                Champ
              </span>
            </span>
            {badge && (
              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 leading-none shrink-0">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p
              className={`text-[10.5px] text-slate-400 font-medium truncate mt-0.5 ${
                hideSubtitleOnMobile ? "hidden sm:block" : "block"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
