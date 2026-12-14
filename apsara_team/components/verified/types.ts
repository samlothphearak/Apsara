export const apsaraVerifiedTiers = [
  "standard",
  "plus",
  "premium",
  "max",
] as const;

export type ApsaraVerifiedTier = (typeof apsaraVerifiedTiers)[number];
export type ApsaraVerifiedStatus =
  | "pending"
  | "approved"
  | "declined"
  | "cancelled";

export type ApsaraVerifiedRequest = {
  id: string;
  user_id: string;
  tier: ApsaraVerifiedTier;
  status: ApsaraVerifiedStatus;
  message: string | null;
  created_at: string;
  reviewed_at: string | null;
  requester: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
};

export const apsaraVerifiedTierLabels: Record<ApsaraVerifiedTier, string> = {
  standard: "Standard",
  plus: "Plus",
  premium: "Premium",
  max: "Max",
};
