"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  LifeBuoy,
  RotateCw,
  TicketCheck,
} from "lucide-react";
import {
  supportCategoryLabels,
  supportStatusLabels,
  type SupportStatus,
  type SupportTicket,
} from "@/components/support/types";

function statusStyle(status: SupportStatus) {
  if (status === "resolved" || status === "closed") {
    return "border-emerald-300/20 bg-emerald-300/10 text-emerald-200";
  }
  if (status === "waiting_on_user") {
    return "border-sky-300/20 bg-sky-300/10 text-sky-200";
  }
  if (status === "in_progress") {
    return "border-violet-300/20 bg-violet-300/10 text-violet-200";
  }
  return "border-amber-300/20 bg-amber-300/10 text-amber-200";
}

export default function TeamOverview() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadTickets = useCallback(async (showLoading = false) => {
    if (showLoading) setRefreshing(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/support/tickets", {
        cache: "no-store",
      });
      const result = (await response.json()) as {
        tickets: SupportTicket[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error || "Unable to load dashboard data.");
      }
      if (!Array.isArray(result.tickets)) {
        throw new Error("The dashboard returned an invalid ticket list.");
      }
      setTickets(result.tickets);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadTickets(true), 0);
    const interval = window.setInterval(() => void loadTickets(), 30000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [loadTickets]);

  const openCount = tickets.filter(
    (ticket) => ticket.status === "open" || ticket.status === "in_progress",
  ).length;
  const waitingCount = tickets.filter(
    (ticket) => ticket.status === "waiting_on_user",
  ).length;
  const resolvedCount = tickets.filter(
    (ticket) => ticket.status === "resolved" || ticket.status === "closed",
  ).length;

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Team overview
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-white">
            Support operations
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Here’s what’s happening in Apsara Support.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTickets(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm text-neutral-300 transition hover:bg-white/[0.05] disabled:opacity-50"
        >
          <RotateCw size={15} className={refreshing ? "animate-spin" : ""} />
          Refresh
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

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="All tickets" value={tickets.length} icon="all" />
        <MetricCard label="Open / in progress" value={openCount} icon="open" />
        <MetricCard
          label="Waiting on customer"
          value={waitingCount}
          icon="waiting"
        />
        <MetricCard
          label="Resolved / closed"
          value={resolvedCount}
          icon="resolved"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(250px,0.7fr)]">
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
          <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
            <div className="flex items-center gap-2">
              <Clock3 size={17} className="text-amber-300" />
              <h2 className="font-semibold text-white">Recent requests</h2>
            </div>
            <Link
              href="/dashboard/support"
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:text-amber-100"
            >
              Open inbox <ArrowUpRight size={14} />
            </Link>
          </header>
          {loading ? (
            <p role="status" className="p-5 text-sm text-neutral-400">
              Loading recent requests...
            </p>
          ) : tickets.length === 0 ? (
            <p className="p-5 text-sm text-neutral-400">
              No support requests yet.
            </p>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {tickets.slice(0, 6).map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {ticket.subject}
                    </p>
                    <p className="mt-1 truncate text-xs text-neutral-500">
                      {ticket.requester?.full_name ||
                        ticket.requester?.username ||
                        "Apsara member"}{" "}
                      · {supportCategoryLabels[ticket.category]} ·{" "}
                      {new Date(ticket.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(ticket.status)}`}
                  >
                    {supportStatusLabels[ticket.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-3xl border border-amber-300/15 bg-[radial-gradient(ellipse_at_top_right,rgba(251,191,36,0.1),transparent_60%),rgba(255,255,255,0.025)] p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
            <LifeBuoy size={20} />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-white">
            Keep every request moving
          </h2>
          <p className="mt-2 text-sm leading-6 text-neutral-400">
            Review customer conversations, assign tickets to yourself, and
            follow up from the support inbox.
          </p>
          <Link
            href="/dashboard/support"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-200"
          >
            Go to support inbox
            <ArrowUpRight size={15} />
          </Link>
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <div className="flex items-center gap-2 text-amber-200">
              <BadgeCheck size={17} />
              <h3 className="text-sm font-semibold text-white">
                ApsaraVerified review
              </h3>
            </div>
            <p className="mt-2 text-sm leading-6 text-neutral-400">
              Review badge requests and approve eligible customer tiers.
            </p>
            <Link
              href="/dashboard/verified"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-amber-200 transition hover:text-amber-100"
            >
              Open review queue <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: "all" | "open" | "waiting" | "resolved";
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-neutral-500">{label}</p>
        {icon === "all" ? (
          <TicketCheck size={16} className="text-amber-300" />
        ) : (
          <span
            className={`h-2 w-2 rounded-full ${
              icon === "open"
                ? "bg-amber-300"
                : icon === "waiting"
                  ? "bg-sky-300"
                  : "bg-emerald-300"
            }`}
          />
        )}
      </div>
      <p className="mt-2 text-3xl font-semibold text-white">
        {value.toLocaleString()}
      </p>
    </article>
  );
}
