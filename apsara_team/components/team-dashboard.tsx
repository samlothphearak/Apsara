"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LifeBuoy,
  RotateCw,
  UserRoundCheck,
} from "lucide-react";
import SupportThread from "@/components/support/SupportThread";
import {
  supportCategoryLabels,
  supportStatusLabels,
  type SupportMessage,
  type SupportStatus,
  type SupportTicket,
} from "@/components/support/types";

type TicketFilter = "all" | SupportStatus;

const filters: TicketFilter[] = [
  "all",
  "open",
  "in_progress",
  "waiting_on_user",
  "resolved",
  "closed",
];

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

export default function TeamDashboard({ userId }: { userId: string }) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [filter, setFilter] = useState<TicketFilter>("all");
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const selectedTicket =
    tickets.find((ticket) => ticket.id === selectedTicketId) ?? null;

  const reloadTickets = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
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
        throw new Error(result.error || "Unable to load support tickets.");
      }
      if (!Array.isArray(result.tickets)) {
        throw new Error("The support inbox returned an invalid response.");
      }

      const rows = result.tickets;
      setTickets(rows);
      setSelectedTicketId((current) =>
        current && rows.some((ticket) => ticket.id === current)
          ? current
          : (rows[0]?.id ?? ""),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load support tickets.",
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadTimeout = window.setTimeout(
      () => void reloadTickets(true),
      0,
    );
    const refreshInterval = window.setInterval(
      () => void reloadTickets(),
      15000,
    );
    return () => {
      window.clearTimeout(initialLoadTimeout);
      window.clearInterval(refreshInterval);
    };
  }, [reloadTickets]);

  const reloadMessages = useCallback(
    async (ticketId: string, showLoading = false) => {
      if (showLoading) setLoadingMessages(true);
      try {
        const response = await fetch(
          `/api/support/tickets/${ticketId}/messages`,
          { cache: "no-store" },
        );
        const result = (await response.json()) as {
          messages: SupportMessage[];
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error || "Unable to load this conversation.");
        }
        if (!Array.isArray(result.messages)) {
          throw new Error("The conversation returned an invalid response.");
        }
        setMessages(result.messages);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load the support conversation.",
        );
      } finally {
        if (showLoading) setLoadingMessages(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!selectedTicketId) return;

    const initialLoadTimeout = window.setTimeout(
      () => void reloadMessages(selectedTicketId, true),
      0,
    );
    const refreshInterval = window.setInterval(
      () => void reloadMessages(selectedTicketId),
      15000,
    );

    return () => {
      window.clearTimeout(initialLoadTimeout);
      window.clearInterval(refreshInterval);
    };
  }, [reloadMessages, selectedTicketId]);

  async function updateTicket(
    ticketId: string,
    changes: {
      status?: SupportStatus;
      priority?: SupportTicket["priority"];
      assigned_to?: string | null;
    },
  ) {
    setBusyAction(ticketId);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Unable to update this ticket.");
      }
      await reloadTickets();
      setSuccessMessage("Ticket updated.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update this ticket.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function sendReply(body: string) {
    if (!userId || !selectedTicket || sendingReply) return false;
    setSendingReply(true);
    setErrorMessage("");
    try {
      const response = await fetch(
        `/api/support/tickets/${selectedTicket.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body }),
        },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Unable to send your reply.");
      }
      await Promise.all([reloadMessages(selectedTicket.id), reloadTickets()]);
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to send your reply.",
      );
      return false;
    } finally {
      setSendingReply(false);
    }
  }

  const filteredTickets =
    filter === "all"
      ? tickets
      : tickets.filter((ticket) => ticket.status === filter);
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
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Customer operations
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-white">
            Support inbox
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Review, assign, and reply to customer requests.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void reloadTickets(true)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm text-neutral-300 transition hover:bg-white/[0.05] disabled:opacity-50"
          >
            <RotateCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh inbox
          </button>
        </div>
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

      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Open / in progress" value={openCount} tone="amber" />
        <MetricCard
          label="Waiting on customer"
          value={waitingCount}
          tone="sky"
        />
        <MetricCard
          label="Resolved / closed"
          value={resolvedCount}
          tone="emerald"
        />
      </section>

      <section className="grid min-h-[38rem] overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.18fr)]">
        <aside className="flex min-h-[22rem] flex-col border-b border-white/10 xl:border-b-0 xl:border-r">
          <div className="border-b border-white/[0.08] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-white">Support inbox</h2>
              <span className="text-xs text-neutral-500">
                {tickets.length} tickets
              </span>
            </div>
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {filters.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  aria-pressed={filter === item}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    filter === item
                      ? "bg-amber-300 text-neutral-950"
                      : "bg-white/[0.05] text-neutral-400 hover:text-white"
                  }`}
                >
                  {item === "all" ? "All" : supportStatusLabels[item]}
                </button>
              ))}
            </div>
          </div>
          {loading ? (
            <p role="status" className="p-5 text-sm text-neutral-400">
              Loading support inbox...
            </p>
          ) : filteredTickets.length === 0 ? (
            <p className="p-5 text-sm text-neutral-400">
              No tickets in this view.
            </p>
          ) : (
            <ul className="min-h-0 flex-1 divide-y divide-white/[0.07] overflow-y-auto">
              {filteredTickets.map((ticket) => (
                <li key={ticket.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedTicketId(ticket.id)}
                    aria-pressed={ticket.id === selectedTicketId}
                    className={`w-full px-4 py-4 text-left transition hover:bg-white/[0.04] ${
                      ticket.id === selectedTicketId
                        ? "bg-amber-400/[0.06]"
                        : ""
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-white">
                          {ticket.subject}
                        </span>
                        <span className="mt-1 block truncate text-xs text-neutral-400">
                          {ticket.requester?.full_name ||
                            ticket.requester?.username ||
                            "Apsara member"}
                          {" · "}
                          {supportCategoryLabels[ticket.category]}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold ${statusStyle(ticket.status)}`}
                      >
                        {supportStatusLabels[ticket.status]}
                      </span>
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-2 text-[11px] text-neutral-600">
                      <span>
                        {ticket.assignee
                          ? `Assigned: ${ticket.assignee.full_name || ticket.assignee.username}`
                          : "Unassigned"}
                      </span>
                      <time>
                        {new Date(ticket.updated_at).toLocaleString()}
                      </time>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="flex min-h-[34rem] min-w-0 flex-col">
          {selectedTicket ? (
            <>
              <header className="space-y-4 border-b border-white/[0.08] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-neutral-500">
                      {supportCategoryLabels[selectedTicket.category]} ·{" "}
                      {selectedTicket.priority} priority ·{" "}
                      {new Date(selectedTicket.created_at).toLocaleString()}
                    </p>
                    <h2 className="mt-1 break-words text-lg font-semibold text-white">
                      {selectedTicket.subject}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-400">
                      {selectedTicket.requester?.full_name ||
                        selectedTicket.requester?.username ||
                        "Apsara member"}
                      {selectedTicket.requester?.username
                        ? ` · @${selectedTicket.requester.username}`
                        : ""}
                    </p>
                  </div>
                  <label className="sr-only" htmlFor="support-ticket-status">
                    Ticket status
                  </label>
                  <select
                    id="support-ticket-status"
                    value={selectedTicket.status}
                    disabled={busyAction === selectedTicket.id}
                    onChange={(event) =>
                      void updateTicket(selectedTicket.id, {
                        status: event.target.value as SupportStatus,
                      })
                    }
                    className={`rounded-full border px-3 py-2 text-xs font-semibold outline-none ${statusStyle(selectedTicket.status)}`}
                  >
                    {(
                      [
                        "open",
                        "in_progress",
                        "waiting_on_user",
                        "resolved",
                        "closed",
                      ] as const
                    ).map((status) => (
                      <option
                        key={status}
                        value={status}
                        className="bg-[#111114]"
                      >
                        {supportStatusLabels[status]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      busyAction === selectedTicket.id ||
                      selectedTicket.assigned_to === userId
                    }
                    onClick={() =>
                      void updateTicket(selectedTicket.id, {
                        assigned_to: userId,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-neutral-300 hover:bg-white/[0.05] disabled:opacity-50"
                  >
                    <UserRoundCheck size={14} />
                    {selectedTicket.assigned_to === userId
                      ? "Assigned to you"
                      : "Assign to me"}
                  </button>
                  {selectedTicket.assigned_to && (
                    <button
                      type="button"
                      disabled={busyAction === selectedTicket.id}
                      onClick={() =>
                        void updateTicket(selectedTicket.id, {
                          assigned_to: null,
                        })
                      }
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-neutral-400 hover:bg-white/[0.05] disabled:opacity-50"
                    >
                      Unassign
                    </button>
                  )}
                  <label className="ml-auto flex items-center gap-2 text-xs text-neutral-500">
                    Priority
                    <select
                      value={selectedTicket.priority}
                      disabled={busyAction === selectedTicket.id}
                      onChange={(event) =>
                        void updateTicket(selectedTicket.id, {
                          priority: event.target
                            .value as SupportTicket["priority"],
                        })
                      }
                      className="rounded-lg border border-white/10 bg-[#111114] px-2 py-1.5 text-xs text-neutral-200 outline-none"
                    >
                      {(["normal", "high", "urgent"] as const).map(
                        (priority) => (
                          <option key={priority} value={priority}>
                            {priority}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                </div>
              </header>

              {errorMessage && (
                <p
                  role="alert"
                  className="mx-4 mt-4 rounded-lg bg-red-400/10 p-3 text-xs text-red-200"
                >
                  {errorMessage}
                </p>
              )}
              {loadingMessages ? (
                <p role="status" className="p-5 text-sm text-neutral-400">
                  Loading conversation...
                </p>
              ) : (
                <SupportThread
                  messages={messages}
                  currentUserId={userId}
                  submitting={sendingReply}
                  onSend={sendReply}
                />
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <LifeBuoy size={30} className="text-neutral-600" />
              <h2 className="mt-3 font-semibold text-white">
                Select a support ticket
              </h2>
              <p className="mt-1 max-w-sm text-sm leading-6 text-neutral-500">
                New customer requests appear here. Assign a ticket, reply, and
                update its status from the conversation.
              </p>
            </div>
          )}
        </section>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "amber" | "sky" | "emerald";
}) {
  const toneStyles = {
    amber: "text-amber-200 border-amber-300/15",
    sky: "text-sky-200 border-sky-300/15",
    emerald: "text-emerald-200 border-emerald-300/15",
  };

  return (
    <div
      className={`rounded-2xl border bg-white/[0.025] p-4 ${toneStyles[tone]}`}
    >
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
