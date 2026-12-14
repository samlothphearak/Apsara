import { BadgeCheck, Crown, ShieldCheck, Sparkles } from "lucide-react";

export const apsaraVerifiedTiers = [
  "standard",
  "plus",
  "premium",
  "max",
] as const;

export type ApsaraVerifiedTier = (typeof apsaraVerifiedTiers)[number];

const tierStyles: Record<ApsaraVerifiedTier, string> = {
  standard:
    "border-sky-300/40 bg-gradient-to-r from-sky-500/15 to-cyan-400/10 text-sky-100",
  plus: "border-blue-300/45 bg-gradient-to-r from-blue-500/20 via-indigo-500/15 to-cyan-400/15 text-blue-100 shadow-[0_0_14px_rgba(59,130,246,0.12)]",
  premium:
    "border-violet-300/50 bg-gradient-to-r from-violet-500/20 via-fuchsia-500/15 to-indigo-500/20 text-violet-100 shadow-[0_0_18px_rgba(139,92,246,0.2)]",
  max: "border-amber-200/60 bg-[linear-gradient(110deg,rgba(251,191,36,0.23),rgba(217,70,239,0.2),rgba(34,211,238,0.18))] text-amber-50 shadow-[0_0_22px_rgba(251,191,36,0.22)]",
};

const tierIconColors: Record<ApsaraVerifiedTier, string> = {
  standard: "text-sky-400",
  plus: "text-blue-400",
  premium: "text-violet-400",
  max: "text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]",
};

const tierIcons = {
  standard: BadgeCheck,
  plus: ShieldCheck,
  premium: Sparkles,
  max: Crown,
};

const tierLabels: Record<ApsaraVerifiedTier, string> = {
  standard: "Standard Verified",
  plus: "Verified Plus",
  premium: "Verified Premium",
  max: "Verified Max",
};

export function isApsaraVerifiedTier(
  value: unknown,
): value is ApsaraVerifiedTier {
  return apsaraVerifiedTiers.some((tier) => tier === value);
}

export default function ApsaraVerifiedBadge({
  tier,
  iconOnly = false,
}: {
  tier: ApsaraVerifiedTier;
  iconOnly?: boolean;
}) {
  const TierIcon = tierIcons[tier];

  if (iconOnly) {
    return (
      <span
        title={`ApsaraVerified ${tierLabels[tier]}`}
        aria-label={`ApsaraVerified ${tierLabels[tier]}`}
        className={`inline-flex shrink-0 items-center justify-center ${tierIconColors[tier]}`}
      >
        <TierIcon size={18} strokeWidth={2.2} aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      title={`ApsaraVerified ${tierLabels[tier]}`}
      aria-label={`ApsaraVerified ${tierLabels[tier]}`}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${tierStyles[tier]}`}
    >
      <TierIcon size={14} aria-hidden="true" />
      {tierLabels[tier]}
    </span>
  );
}
