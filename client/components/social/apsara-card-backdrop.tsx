"use client";

import type { CSSProperties } from "react";

export type ApsaraBackdropVariant =
  | "slate"
  | "sapphire"
  | "amethyst"
  | "gold";

type ApsaraCardBackdropProps = {
  variant?: ApsaraBackdropVariant;
  intensity?: "subtle" | "rich";
  active?: boolean;
};

const PALETTE: Record<
  ApsaraBackdropVariant,
  {
    orbPrimary: string;
    orbSecondary: string;
    spotlight: string;
    stroke: string;
    shimmer: string;
  }
> = {
  slate: {
    orbPrimary: "rgba(148, 163, 184, 0.16)",
    orbSecondary: "rgba(100, 116, 139, 0.10)",
    spotlight: "rgba(226, 232, 240, 0.16)",
    stroke: "#cbd5e1",
    shimmer: "via-slate-200/35",
  },
  sapphire: {
    orbPrimary: "rgba(56, 189, 248, 0.22)",
    orbSecondary: "rgba(37, 99, 235, 0.14)",
    spotlight: "rgba(125, 211, 252, 0.22)",
    stroke: "#7dd3fc",
    shimmer: "via-cyan-300/45",
  },
  amethyst: {
    orbPrimary: "rgba(167, 139, 250, 0.26)",
    orbSecondary: "rgba(217, 70, 239, 0.16)",
    spotlight: "rgba(216, 180, 254, 0.24)",
    stroke: "#d8b4fe",
    shimmer: "via-fuchsia-300/50",
  },
  gold: {
    orbPrimary: "rgba(251, 191, 36, 0.28)",
    orbSecondary: "rgba(234, 88, 12, 0.14)",
    spotlight: "rgba(253, 224, 71, 0.26)",
    stroke: "#fcd34d",
    shimmer: "via-amber-300/65",
  },
};

export function ApsaraCardBackdrop({
  variant = "gold",
  intensity = "rich",
  active = false,
}: ApsaraCardBackdropProps) {
  const colors = PALETTE[variant];
  const svgOpacity = intensity === "rich" ? 0.14 : 0.08;

  const orbOneStyle: CSSProperties = {
    background: `radial-gradient(circle, ${colors.orbPrimary} 0%, transparent 70%)`,
    animation: "apsaraOrbDriftA 9s ease-in-out infinite",
  };

  const orbTwoStyle: CSSProperties = {
    background: `radial-gradient(circle, ${colors.orbSecondary} 0%, transparent 72%)`,
    animation: "apsaraOrbDriftB 12s ease-in-out infinite",
  };

  const motifStyle: CSSProperties = {
    opacity: svgOpacity,
    animation: "apsaraMotifFloat 10s ease-in-out infinite",
  };

  const sweepStyle: CSSProperties = {
    animation: "apsaraLightSweep 7s ease-in-out infinite",
  };

  const spotlightStyle: CSSProperties = {
    background: `radial-gradient(340px circle at var(--glow-x, 50%) var(--glow-y, 20%), ${colors.spotlight}, transparent 72%)`,
    opacity: active ? 1 : 0.65,
    transition: "opacity 220ms ease",
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      <style>{`
        @keyframes apsaraOrbDriftA {
          0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
          50% { transform: translate3d(-8%, 8%, 0) scale(1.12); }
        }
        @keyframes apsaraOrbDriftB {
          0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
          50% { transform: translate3d(8%, -7%, 0) scale(1.15); }
        }
        @keyframes apsaraMotifFloat {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(0, -5px, 0) scale(1.025); }
        }
        @keyframes apsaraLightSweep {
          0% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
          35% { opacity: 0.55; }
          70% { opacity: 0.15; }
          100% { transform: translateX(220%) skewX(-18deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .apsara-anim-guard * { animation: none !important; transition: none !important; }
        }
      `}</style>

      <div className="apsara-anim-guard relative h-full w-full">
        {/* Pointer / Touch Glow Spotlight */}
        <div style={spotlightStyle} className="absolute inset-0" />

        {/* Top Filigree Rim */}
        <div
          className={`absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent ${colors.shimmer} to-transparent`}
        />

        {/* Ambient Drifting Glow Orbs */}
        <div
          style={orbOneStyle}
          className="absolute -right-16 -top-16 h-64 w-64 rounded-full blur-2xl"
        />
        <div
          style={orbTwoStyle}
          className="absolute -bottom-20 -left-16 h-72 w-72 rounded-full blur-2xl"
        />

        {/* Diagonal Shimmer Beam */}
        <div
          style={sweepStyle}
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent"
        />

        {/* Animated Khmer Apsara Crown, Lotus & Kbach Scrollwork SVG */}
        <svg
          viewBox="0 0 420 260"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={motifStyle}
          className="absolute inset-0 h-full w-full object-cover"
        >
          <path
            d="M210 18C272 52 332 108 352 178M210 18C148 52 88 108 68 178"
            stroke={colors.stroke}
            strokeWidth="1.2"
            strokeDasharray="4 5"
          />

          <path
            d="M312 42C322 66 320 92 308 114C299 130 296 146 305 162C289 152 281 134 285 114C289 94 302 74 312 42Z"
            fill={colors.stroke}
            fillOpacity="0.22"
            stroke={colors.stroke}
            strokeWidth="1.2"
          />
          <path
            d="M312 56C305 78 304 98 310 118C316 98 317 78 312 56Z"
            stroke={colors.stroke}
            strokeWidth="1"
          />

          <path
            d="M38 196C56 168 88 164 102 184C112 198 98 216 82 210C70 205 72 190 84 188"
            stroke={colors.stroke}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M382 196C364 168 332 164 318 184C308 198 322 216 338 210C350 205 348 190 336 188"
            stroke={colors.stroke}
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          <path
            d="M270 232C285 212 312 208 332 222C312 225 292 232 270 232Z"
            stroke={colors.stroke}
            strokeWidth="1.1"
          />
          <path
            d="M350 232C335 212 308 208 288 222C308 225 328 232 350 232Z"
            stroke={colors.stroke}
            strokeWidth="1.1"
          />
        </svg>
      </div>
    </div>
  );
}