"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Check,
  Clock3,
  Crown,
  RotateCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  apsaraVerifiedTierLabels,
  type ApsaraVerifiedRequest,
  type ApsaraVerifiedStatus,
  type ApsaraVerifiedTier,
} from "@/components/verified/types";

const filters = ["pending", "approved", "declined", "cancelled", "all"] as const;
type RequestFilter = (typeof filters)[number];

const filterLabels: Record<RequestFilter, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
  all: "All requests",
};

const tierStyles: Record<ApsaraVerifiedTier, string> = {
  standard:
    "border-sky-300/40 bg-gradient-to-r from-sky-500/15 to-cyan-400/10 text-sky-100",
  plus:
    "border-blue-300/45 bg-gradient-to-r from-blue-500/20 via-indigo-500/15 to-cyan-400/15 text-blue-100 shadow-[0_0_14px_rgba(59,130,246,0.12)]",
  premium:
    "border-violet-300/50 bg-gradient-to-r from-violet-500/20 via-fuchsia-500/15 to-indigo-500/20 text-violet-100 shadow-[0_0_18px_rgba(139,92,246,0.2)]",
  max: "border-amber-200/60 bg-[linear-gradient(110deg,rgba(251,191,36,0.23),rgba(217,70,239,0.2),rgba(34,211,238,0.18))] text-amber-50 shadow-[0_0_22px_rgba(251,191,36,0.22)]",
};

const tierIcons: Record<ApsaraVerifiedTier, typeof BadgeCheck> = {
  standard: BadgeCheck,
  plus: ShieldCheck,
  premium: Sparkles,
  max: Crown,
};

const statusStyles: Record<ApsaraVerifiedStatus, string> = {
  pending: "border-amber-300/20 bg-amber-300/10 text-amber-200",
  approved: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
  declined: "border-rose-300/20 bg-rose-300/10 text-rose-200",
  cancelled: "border-neutral-300/20 bg-neutral-300/10 text-neutral-300",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function VerifiedReviewDashboard() {
  const [filter, setFilter] = useState<RequestFilter>("pending");
  const [requests, setRequests] = useState<ApsaraVerifiedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadRequests = useCallback(
    async (showLoading = false) => {
      if (showLoading) setLoading(true);
      setErrorMessage("");

      try {
        const response = await fetch(
          `/api/verified/requests?status=${filter}`,
          { cache: "no-store" },
        );
        const result = (await response.json()) as {
          requests: ApsaraVerifiedRequest[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error || "Unable to load ApsaraVerified requests.");
        }
        if (!Array.isArray(result.requests)) {
          throw new Error("The review queue returned an invalid response.");
        }
        setRequests(result.requests);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load ApsaraVerified requests.",
        );
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [filter],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadRequests(true), 0);
    const interval = window.setInterval(() => void loadRequests(), 30000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [loadRequests]);

  async function reviewRequest(
    requestId: string,
    status: "approved" | "declined",
  ) {
    if (busyRequestId) return;
    setBusyRequestId(requestId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/verified/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Unable to save this review.");
      }

      setSuccessMessage(
        status === "approved"
          ? "Request approved. The badge is now active on the customer profile."
          : "Request declined. The customer may submit a new request.",
      );
      await loadRequests();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save this review.",
      );
    } finally {
      setBusyRequestId("");
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Manual review
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-white">
            ApsaraVerified requests
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">
            Review customer notes and requested tiers. Approving a request
            immediately enables its badge on the customer profile.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRequests(true)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm text-neutral-300 transition hover:bg-white/[0.05] disabled:opacity-50"
        >
          <RotateCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh queue
        </button>
      </header>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-200"
        >
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p
          role="status"
          className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-200"
        >
          {successMessage}
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-4 sm:px-5">
          <div className="flex items-center gap-2">
            <BadgeCheck size={18} className="text-amber-300" />
            <h2 className="font-semibold text-white">Review queue</h2>
            {!loading && (
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-neutral-400">
                {requests.length}
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Filter verification requests"
            className="flex gap-1.5 overflow-x-auto"
          >
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  filter === item
                    ? "bg-amber-300 text-neutral-950"
                    : "bg-white/[0.05] text-neutral-400 hover:text-white"
                }`}
              >
                {filterLabels[item]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p role="status" className="p-6 text-sm text-neutral-400">
            Loading verification requests...
          </p>
        ) : errorMessage && requests.length === 0 ? (
          <p className="p-6 text-sm text-neutral-400">
            The review queue could not be loaded.
          </p>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.06] text-emerald-200">
              <Check size={22} />
            </span>
            <h3 className="mt-4 font-semibold text-white">
              {filter === "pending"
                ? "You’re all caught up"
                : "No requests in this view"}
            </h3>
            <p className="mt-1 max-w-md text-sm leading-6 text-neutral-500">
              {filter === "pending"
                ? "There are no ApsaraVerified requests waiting for review."
                : "Requests matching this filter will appear here."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.07]">
            {requests.map((request) => {
              const TierIcon = tierIcons[request.tier];
              const name =
                request.requester?.full_name ||
                request.requester?.username ||
                "Apsara member";
              const isBusy = busyRequestId === request.id;

              return (
                <li key={request.id} className="p-5 sm:p-6">
                  <article className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-neutral-300">
                          {name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold text-white">
                            {name}
                          </h3>
                          {request.requester?.username && (
                            <p className="mt-0.5 truncate text-xs text-neutral-500">
                              @{request.requester.username}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${tierStyles[request.tier]}`}
                        >
                          <TierIcon size={14} />
                          {apsaraVerifiedTierLabels[request.tier]}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[request.status]}`}
                        >
                          {request.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                      <div className="rounded-2xl border border-white/[0.07] bg-black/15 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                          Customer note
                        </p>
                        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-300">
                          {request.message || "No additional note provided."}
                        </p>
                      </div>
                      <p className="flex items-center gap-1.5 whitespace-nowrap text-xs text-neutral-500">
                        <Clock3 size={14} />
                        Submitted {formatDate(request.created_at)}
                      </p>
                    </div>

                    {request.status === "pending" && (
                      <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.07] pt-4">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void reviewRequest(request.id, "declined")
                          }
                          className="inline-flex items-center gap-2 rounded-xl border border-rose-300/20 px-4 py-2.5 text-sm font-medium text-rose-200 transition hover:bg-rose-300/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <X size={15} />
                          {isBusy ? "Saving..." : "Decline"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void reviewRequest(request.id, "approved")
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Check size={15} />
                          {isBusy ? "Saving..." : "Approve request"}
                        </button>
                      </div>
                    )}
                    {request.reviewed_at && (
                      <p className="border-t border-white/[0.07] pt-3 text-xs text-neutral-500">
                        Reviewed {formatDate(request.reviewed_at)}
                      </p>
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
