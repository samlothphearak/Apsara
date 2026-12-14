"use client";

import {
  type FormEvent,
  type TouchEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  Clock3,
  Crown,
  CreditCard,
  Gift,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/supabase/client";
import {
  ApsaraTiltCard,
} from "@/components/social/apsara-tilt-card";
import type { ApsaraBackdropVariant } from "@/components/social/apsara-card-backdrop";
import ApsaraVerifiedBadge, {
  type ApsaraVerifiedTier,
  apsaraVerifiedTiers,
} from "@/components/social/apsara-verified-badge";

type RequestStatus = "pending" | "approved" | "declined" | "cancelled";
type BillingMode = "legacy" | "demo";
type BillingStatus = "legacy" | "trialing" | "cancelled";

type VerificationRequest = {
  id: string;
  tier: ApsaraVerifiedTier;
  status: RequestStatus;
  message: string | null;
  created_at: string;
  reviewed_at: string | null;
  billing_mode: BillingMode;
  billing_status: BillingStatus;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  cancelled_at: string | null;
};

type TierConfig = {
  title: string;
  subtitle: string;
  price: string;
  trialLabel: string;
  description: string;
  benefits: string[];
  Icon: typeof ShieldCheck;
  cardClass: string;
  accentText: string;
  buttonClass: string;
};

const TIER_CONFIG: Record<ApsaraVerifiedTier, TierConfig> = {
  standard: {
    title: "Standard",
    subtitle: "Essential Identity",
    price: "$4.99 / mo",
    trialLabel: "1-month free trial",
    description:
      "Authentic account verification with the signature ApsaraVerified emblem.",
    benefits: [
      "Verified badge displayed beside your profile name",
      "Core identity review by the Apsara team",
      "Standard member profile recognition",
    ],
    Icon: BadgeCheck,
    cardClass:
      "border-slate-300/25 bg-[radial-gradient(ellipse_at_top_right,rgba(148,163,184,0.14),transparent_60%),linear-gradient(155deg,#13151a,#090a0d)] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]",
    accentText: "text-slate-300",
    buttonClass:
      "bg-slate-200 text-neutral-950 hover:bg-white shadow-[0_8px_24px_-6px_rgba(226,232,240,0.3)]",
  },
  plus: {
    title: "Plus",
    subtitle: "Sapphire Edition",
    price: "$12.99 / mo",
    trialLabel: "1-month free trial",
    description:
      "Elevated sapphire identity styling with faster review and added profile presence.",
    benefits: [
      "Everything in Standard verification",
      "Distinctive blue badge & priority review queue",
      "Enhanced visibility across community threads",
    ],
    Icon: ShieldCheck,
    cardClass:
      "border-sky-400/35 bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.2),transparent_58%),linear-gradient(155deg,#101724,#080b12)] shadow-[0_24px_60px_-18px_rgba(14,165,233,0.18)]",
    accentText: "text-sky-300",
    buttonClass:
      "bg-gradient-to-r from-sky-300 via-cyan-300 to-blue-400 text-neutral-950 hover:brightness-105 shadow-[0_10px_28px_-6px_rgba(56,189,248,0.45)]",
  },
  premium: {
    title: "Premium",
    subtitle: "Amethyst Tier",
    price: "$29.99 / mo",
    trialLabel: "1-month free trial",
    description:
      "Bold violet tier presentation designed for creators and active community voices.",
    benefits: [
      "Everything in Plus verification",
      "Refined violet badge & Premium tier mark",
      "Fast-track verification & profile spotlight",
    ],
    Icon: Sparkles,
    cardClass:
      "border-violet-400/45 bg-[radial-gradient(ellipse_at_top_right,rgba(167,139,250,0.24),transparent_56%),radial-gradient(ellipse_at_bottom_left,rgba(217,70,239,0.12),transparent_60%),linear-gradient(155deg,#181124,#0b0811)] shadow-[0_28px_68px_-16px_rgba(139,92,246,0.26)]",
    accentText: "text-violet-300",
    buttonClass:
      "bg-gradient-to-r from-violet-300 via-purple-300 to-fuchsia-400 text-neutral-950 hover:brightness-105 shadow-[0_12px_32px_-6px_rgba(167,139,250,0.5)]",
  },
  max: {
    title: "Max",
    subtitle: "Sovereign Gold",
    price: "$59.99 / mo",
    trialLabel: "1-month free trial",
    description:
      "Our highest tier with gilded sovereign styling, full perks, and top-priority handling.",
    benefits: [
      "Everything in Premium verification",
      "Sovereign gradient badge & Max tier prestige",
      "Top-priority review & early access to new drops",
    ],
    Icon: Crown,
    cardClass:
      "border-amber-300/60 bg-[radial-gradient(ellipse_at_top_right,rgba(251,191,36,0.28),transparent_54%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.14),transparent_62%),linear-gradient(155deg,#1e160c,#0b0805)] shadow-[0_32px_80px_-14px_rgba(251,191,36,0.34)]",
    accentText: "text-amber-300",
    buttonClass:
      "bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 text-neutral-950 hover:brightness-105 shadow-[0_12px_34px_-4px_rgba(251,191,36,0.55)]",
  },
};

const BACKDROP_BY_TIER: Record<ApsaraVerifiedTier, ApsaraBackdropVariant> = {
  standard: "slate",
  plus: "sapphire",
  premium: "amethyst",
  max: "gold",
};

function displayDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ApsaraVerifiedPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkoutTier, setCheckoutTier] =
    useState<ApsaraVerifiedTier | null>(null);
  const [submittingTier, setSubmittingTier] =
    useState<ApsaraVerifiedTier | null>(null);
  const [cancellingRequestId, setCancellingRequestId] = useState<string | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const selectedTier = apsaraVerifiedTiers[activeIndex] ?? "standard";
  const currentConfig = TIER_CONFIG[selectedTier];

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setLoading(true);
      setErrorMessage("");

      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          router.replace("/login");
          return;
        }

        const { data, error } = await supabase
          .from("apsara_verified_requests")
          .select(
            "id, tier, status, message, created_at, reviewed_at, billing_mode, billing_status, trial_started_at, trial_ends_at, cancelled_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (active) {
          setUserId(user.id);
          setRequests((data ?? []) as VerificationRequest[]);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load ApsaraVerified requests.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRequests();
    return () => {
      active = false;
    };
  }, [router]);

  const activeRequest = useMemo(
    () =>
      requests.find(
        (request) =>
          request.status === "pending" || request.status === "approved",
      ),
    [requests],
  );
  const latestRequest = requests[0];

  function goToIndex(nextIndex: number) {
    const wrapped =
      (nextIndex + apsaraVerifiedTiers.length) % apsaraVerifiedTiers.length;
    setActiveIndex(wrapped);
    setDragOffset(0);
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartX.current = touch.clientX;
    touchStartY.current = touch.clientY;
  }

  function handleTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const touch = event.touches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartX.current;
    const dy = touch.clientY - touchStartY.current;

    if (Math.abs(dx) > Math.abs(dy)) {
      setDragOffset(Math.max(-96, Math.min(96, dx * 0.55)));
    }
  }

  function handleTouchEnd() {
    if (touchStartX.current === null) return;
    if (dragOffset > 32) {
      goToIndex(activeIndex - 1);
    } else if (dragOffset < -32) {
      goToIndex(activeIndex + 1);
    } else {
      setDragOffset(0);
    }
    touchStartX.current = null;
    touchStartY.current = null;
  }

  async function completeDemoCheckout(tier: ApsaraVerifiedTier) {
    if (!userId || activeRequest || submittingTier) return;

    const tierInfo = TIER_CONFIG[tier];
    setSubmittingTier(tier);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();
      const { data: requestId, error } = await supabase.rpc(
        "start_apsara_verified_demo_checkout",
        {
          requested_tier: tier,
          request_message: message.trim() || null,
        },
      );

      if (error) throw error;
      if (typeof requestId !== "string") {
        throw new Error("The ApsaraVerified request was not created.");
      }

      setRequests((current) => [
        {
          id: requestId,
          tier,
          status: "pending",
          message: message.trim() || null,
          created_at: new Date().toISOString(),
          reviewed_at: null,
          billing_mode: "demo",
          billing_status: "trialing",
          trial_started_at: new Date().toISOString(),
          trial_ends_at: null,
          cancelled_at: null,
        },
        ...current,
      ]);
      setMessage("");
      setCheckoutTier(null);
      setSuccessMessage(
        `${tierInfo.title} demo trial started. No payment was taken; this demo will not charge you after the trial.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit your ApsaraVerified request.",
      );
    } finally {
      setSubmittingTier(null);
    }
  }

  async function cancelRequest(request: VerificationRequest) {
    if (cancellingRequestId || submittingTier) return;

    setCancellingRequestId(request.id);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc(
        "cancel_apsara_verified_request",
        { target_request_id: request.id },
      );

      if (error) throw error;
      if (data !== true) {
        throw new Error(
          "This request is no longer active. Refresh the page and try again.",
        );
      }

      const cancelledAt = new Date().toISOString();
      setRequests((current) =>
        current.map((item) =>
          item.id === request.id
            ? {
                ...item,
                status: "cancelled",
                billing_status:
                  item.billing_status === "trialing"
                    ? "cancelled"
                    : item.billing_status,
                cancelled_at: cancelledAt,
              }
            : item,
        ),
      );
      setSuccessMessage(
        "Your ApsaraVerified request and demo trial are cancelled. You can start a new request at any time.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to cancel your ApsaraVerified request.",
      );
    } finally {
      setCancellingRequestId(null);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutTier(selectedTier);
  }

  const ActiveIcon = currentConfig.Icon;
  const isSubmittingCurrent = submittingTier === selectedTier;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-[radial-gradient(ellipse_at_top_right,rgba(251,191,36,0.16),transparent_55%),linear-gradient(145deg,#181410,#0c0b09)] p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.95)] sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-300/10 text-amber-300">
              <BadgeCheck size={24} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-400">
                ApsaraVerified
              </p>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                Your identity, recognized.
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            <Gift size={13} />
            1-Month Free Trial
          </span>
        </div>

        <p className="mt-4 text-sm leading-6 text-neutral-300">
          Swipe left or right to compare tiers. The demo checkout simulates a
          1-month free trial; it never collects card details or charges money.
        </p>
      </header>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-2xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200"
        >
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p
          role="status"
          className="rounded-2xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-200"
        >
          {successMessage}
        </p>
      )}

      {loading ? (
        <div
          role="status"
          className="h-80 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
        />
      ) : (
        <>
          {activeRequest?.status === "pending" && (
            <section className="flex items-start gap-4 rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-5">
              <Clock3 className="mt-0.5 shrink-0 text-amber-300" size={20} />
              <div>
                <h2 className="font-semibold text-white">Request in review</h2>
                <p className="mt-1 text-sm text-neutral-300">
                  Your {TIER_CONFIG[activeRequest.tier].title} request was sent
                  on {displayDate(activeRequest.created_at)}. You can cancel
                  this request if you want to choose another tier.
                </p>
                {activeRequest.billing_status === "trialing" && (
                  <p className="mt-2 text-xs text-neutral-400">
                    Demo trial active. No payment method was collected and no
                    charge will be made.
                  </p>
                )}
                <button
                  type="button"
                  disabled={cancellingRequestId === activeRequest.id}
                  onClick={() => void cancelRequest(activeRequest)}
                  className="mt-3 rounded-xl border border-amber-300/20 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancellingRequestId === activeRequest.id
                    ? "Cancelling..."
                    : "Cancel request and trial"}
                </button>
              </div>
            </section>
          )}

          {activeRequest?.status === "approved" && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.06] p-5">
              <div>
                <h2 className="font-semibold text-white">
                  ApsaraVerified is active
                </h2>
                <p className="mt-1 text-sm text-neutral-300">
                  Your approved badge is now displayed on your profile.
                </p>
                {activeRequest.billing_status === "trialing" && (
                  <p className="mt-2 text-xs text-neutral-400">
                    Demo trial active. No payment method was collected and no
                    charge will be made.
                  </p>
                )}
              </div>
              <ApsaraVerifiedBadge tier={activeRequest.tier} />
              <button
                type="button"
                disabled={cancellingRequestId === activeRequest.id}
                onClick={() => void cancelRequest(activeRequest)}
                className="rounded-xl border border-amber-300/20 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancellingRequestId === activeRequest.id
                  ? "Cancelling..."
                  : "Cancel subscription"}
              </button>
            </section>
          )}

          {!activeRequest && latestRequest?.status === "declined" && (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="font-semibold text-white">Previous request</h2>
              <p className="mt-1 text-sm text-neutral-400">
                Your {TIER_CONFIG[latestRequest.tier].title} request from{" "}
                {displayDate(latestRequest.created_at)} was not approved. You
                may submit a new request.
              </p>
            </section>
          )}

          {!activeRequest && (
            <form onSubmit={handleFormSubmit} className="space-y-5">
              {/* Swipeable Tier Card with Dedicated Action Button on Card */}
              <ApsaraTiltCard
                variant={BACKDROP_BY_TIER[selectedTier]}
                swipeOffsetX={dragOffset}
                maxTiltDeg={4}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className={`rounded-3xl border p-6 sm:p-7 ${currentConfig.cardClass}`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/40 to-transparent"
                />

                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/40 text-white">
                      <ActiveIcon
                        size={22}
                        className={currentConfig.accentText}
                      />
                    </span>
                    <div>
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${currentConfig.accentText}`}
                      >
                        {currentConfig.subtitle}
                      </p>
                      <h2 className="text-2xl font-bold text-white">
                        {currentConfig.title}
                      </h2>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-extrabold tracking-tight text-white">
                      {currentConfig.price}
                    </div>
                    <div className="mt-0.5 inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                      {currentConfig.trialLabel}
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <ApsaraVerifiedBadge tier={selectedTier} />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-neutral-300">
                  {currentConfig.description}
                </p>

                <div className="mt-5 rounded-2xl border border-white/10 bg-black/35 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">
                    Verification Benefits
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {currentConfig.benefits.map((benefit) => (
                      <li
                        key={benefit}
                        className="flex items-start gap-2.5 text-sm text-neutral-100"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
                          <Check size={12} />
                        </span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Single Dedicated Purchase / Trial Button Inside the Card */}
                <div className="mt-6">
                  <button
                    type="button"
                    disabled={Boolean(submittingTier) || !userId}
                    onClick={() => setCheckoutTier(selectedTier)}
                    className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${currentConfig.buttonClass}`}
                  >
                    {isSubmittingCurrent
                      ? "Starting 1-month free trial..."
                      : `Start 1-Month Free Trial · ${currentConfig.price}`}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-neutral-400">
                    1-month demo trial. Live billing would be{" "}
                    {currentConfig.price}; this demo never charges.
                  </p>
                </div>
              </ApsaraTiltCard>

              {/* Optional Note Box (no textarea) */}
              <label className="block space-y-2 text-xs font-medium text-neutral-300">
                <span>
                  Note for the Apsara team{" "}
                  <span className="font-normal text-neutral-500">
                    (optional)
                  </span>
                </span>
                <div
                  role="textbox"
                  aria-multiline="true"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) =>
                    setMessage((e.currentTarget.innerText ?? "").slice(0, 500))
                  }
                  className="min-h-16 w-full rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white outline-none transition focus:border-amber-400/50"
                />
                <span className="block text-right text-[11px] text-neutral-500">
                  {message.length}/500
                </span>
              </label>
            </form>
          )}
        </>
      )}
      {checkoutTier && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-checkout-title"
            className="w-full max-w-md space-y-5 rounded-3xl border border-amber-300/20 bg-[#111113] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
                <CreditCard size={20} />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                  Demo checkout · no real payment
                </p>
                <h2
                  id="demo-checkout-title"
                  className="mt-1 text-xl font-bold text-white"
                >
                  Start {TIER_CONFIG[checkoutTier].title} trial
                </h2>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-neutral-300">
                  {TIER_CONFIG[checkoutTier].title} · 1-month free trial
                </span>
                <span className="font-semibold text-white">
                  {TIER_CONFIG[checkoutTier].price}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-neutral-400">
                This demo does not collect card details, make a charge, or
                automatically renew. The listed monthly price is for a future
                live billing integration.
              </p>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-200"
              >
                {errorMessage}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={Boolean(submittingTier)}
                onClick={() => setCheckoutTier(null)}
                className="rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-neutral-300 transition hover:bg-white/[0.05] disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={Boolean(submittingTier)}
                onClick={() => void completeDemoCheckout(checkoutTier)}
                className={`rounded-xl px-4 py-3 text-sm font-bold text-neutral-950 transition disabled:cursor-not-allowed disabled:opacity-50 ${TIER_CONFIG[checkoutTier].buttonClass}`}
              >
                {submittingTier === checkoutTier
                  ? "Completing demo checkout..."
                  : "Complete demo checkout"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
