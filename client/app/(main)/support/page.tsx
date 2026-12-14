"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy, Plus, Send, TicketCheck } from "lucide-react";
import SupportThread from "@/components/support/SupportThread";
import {
  supportCategories,
  supportCategoryLabels,
  supportStatusLabels,
  type SupportCategory,
  type SupportMessage,
  type SupportTicket,
} from "@/components/support/types";
import { createClient } from "@/supabase/client";

function statusStyle(status: SupportTicket["status"]) {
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

export default function SupportPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState("");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [creating, setCreating] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportCategory>("account");
  const [initialMessage, setInitialMessage] = useState("");

  const selectedTicket =
    tickets.find((ticket) => ticket.id === selectedTicketId) ?? null;

  const reloadTickets = useCallback(
    async (requesterId: string, showLoading = false) => {
      if (showLoading) setLoading(true);
      setErrorMessage("");
      try {
        const { data, error } = await supabase
          .from("support_tickets")
          .select(
            "id, requester_id, subject, category, status, priority, assigned_to, created_at, updated_at",
          )
          .eq("requester_id", requesterId)
          .order("updated_at", { ascending: false });
        if (error) throw error;

        const rows = (data ?? []) as SupportTicket[];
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
            : "Unable to load your tickets.",
        );
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    let active = true;

    async function loadSupport() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error) throw error;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (!active) return;
        setUserId(user.id);
        await reloadTickets(user.id, true);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to open Apsara Support.",
          );
          setLoading(false);
        }
      }
    }

    void loadSupport();
    return () => {
      active = false;
    };
  }, [reloadTickets, router, supabase]);

  useEffect(() => {
    if (!userId) return;
    let refreshTimeout: number | undefined;
    const channel = supabase
      .channel(`support-tickets-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "support_tickets",
          filter: `requester_id=eq.${userId}`,
        },
        () => {
          window.clearTimeout(refreshTimeout);
          refreshTimeout = window.setTimeout(
            () => void reloadTickets(userId),
            150,
          );
        },
      )
      .subscribe();

    return () => {
      window.clearTimeout(refreshTimeout);
      void supabase.removeChannel(channel);
    };
  }, [reloadTickets, supabase, userId]);

  const reloadMessages = useCallback(
    async (ticketId: string) => {
      setLoadingMessages(true);
      try {
        const { data, error } = await supabase
          .from("support_messages")
          .select(
            "id, ticket_id, sender_id, sender_type, sender_name, body, created_at",
          )
          .eq("ticket_id", ticketId)
          .order("created_at", { ascending: true });
        if (error) throw error;

        const senderIds = Array.from(
          new Set(
            (data ?? [])
              .filter((message) => message.sender_type === "customer")
              .map((message) => message.sender_id),
          ),
        );
        const { data: profiles, error: profilesError } =
          senderIds.length > 0
            ? await supabase
                .from("profiles")
                .select("id, username, full_name")
                .in("id", senderIds)
            : { data: [], error: null };
        if (profilesError) throw profilesError;
        const profileById = new Map(
          (profiles ?? []).map((profile) => [profile.id, profile]),
        );

        setMessages(
          (data ?? []).map((message) => ({
            ...message,
            sender: profileById.get(message.sender_id) ?? null,
          })),
        );
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to load this conversation.",
        );
      } finally {
        setLoadingMessages(false);
      }
    },
    [supabase],
  );

  useEffect(() => {
    if (!selectedTicketId) return;

    let refreshTimeout: number | undefined;
    const initialLoadTimeout = window.setTimeout(
      () => void reloadMessages(selectedTicketId),
      0,
    );
    const channel = supabase
      .channel(`support-messages-${selectedTicketId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `ticket_id=eq.${selectedTicketId}`,
        },
        () => {
          window.clearTimeout(refreshTimeout);
          refreshTimeout = window.setTimeout(
            () => void reloadMessages(selectedTicketId),
            120,
          );
        },
      )
      .subscribe();

    return () => {
      window.clearTimeout(initialLoadTimeout);
      window.clearTimeout(refreshTimeout);
      void supabase.removeChannel(channel);
    };
  }, [reloadMessages, selectedTicketId, supabase]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating || !userId) return;
    setCreating(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { data: ticketId, error } = await supabase.rpc(
        "create_support_ticket",
        {
          ticket_subject: subject.trim(),
          ticket_category: category,
          initial_message: initialMessage.trim(),
        },
      );
      if (error) throw error;
      if (typeof ticketId !== "string") {
        throw new Error("The support ticket was not created.");
      }

      setSubject("");
      setInitialMessage("");
      setSelectedTicketId(ticketId);
      setSuccessMessage("Your request has been sent to Apsara Support.");
      await reloadTickets(userId);
      setSelectedTicketId(ticketId);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create your support request.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function sendReply(body: string) {
    if (!userId || !selectedTicket || sendingReply) return false;
    setSendingReply(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.from("support_messages").insert({
        ticket_id: selectedTicket.id,
        sender_id: userId,
        body,
      });
      if (error) throw error;
      await reloadMessages(selectedTicket.id);
      await reloadTickets(userId);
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

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-300/10 text-sky-200">
            <LifeBuoy size={23} />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">
              Apsara Care
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-white">
              Help & support
            </h1>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-3 py-2 text-xs text-emerald-200">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          Support requests are monitored
        </div>
      </header>

      <p className="max-w-3xl text-sm leading-6 text-neutral-400">
        Contact the Apsara team about your account, connections, posts, privacy,
        or ApsaraVerified. Replies stay in your private support inbox.
      </p>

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

      <div className="grid gap-6 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
        <div className="space-y-5">
          <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-4 flex items-center gap-2">
              <Plus size={17} className="text-amber-300" />
              <h2 className="font-semibold text-white">
                Create a support ticket
              </h2>
            </div>
            <form onSubmit={createTicket} className="space-y-3">
              <label className="block space-y-1.5 text-xs font-medium text-neutral-300">
                Subject
                <input
                  required
                  minLength={5}
                  maxLength={120}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="What can we help with?"
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none placeholder:text-neutral-600 focus:border-amber-400/50"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-neutral-300">
                Category
                <select
                  value={category}
                  onChange={(event) =>
                    setCategory(event.target.value as SupportCategory)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#111114] px-3.5 py-3 text-sm text-white outline-none focus:border-amber-400/50"
                >
                  {supportCategories.map((item) => (
                    <option key={item} value={item}>
                      {supportCategoryLabels[item]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-neutral-300">
                How can we help?
                <textarea
                  required
                  minLength={1}
                  maxLength={4000}
                  rows={4}
                  value={initialMessage}
                  onChange={(event) => setInitialMessage(event.target.value)}
                  placeholder="Include details that will help us understand the issue."
                  className="w-full resize-y rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none placeholder:text-neutral-600 focus:border-amber-400/50"
                />
              </label>
              <button
                type="submit"
                disabled={creating || !userId}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} />
                {creating ? "Sending request..." : "Send to Apsara Support"}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
            <header className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2">
                <TicketCheck size={17} className="text-amber-300" />
                <h2 className="font-semibold text-white">Your tickets</h2>
              </div>
              {!loading && (
                <span className="text-xs text-neutral-500">
                  {tickets.length} total
                </span>
              )}
            </header>
            {loading ? (
              <p role="status" className="p-5 text-sm text-neutral-400">
                Loading your support history...
              </p>
            ) : tickets.length === 0 ? (
              <p className="p-5 text-sm leading-6 text-neutral-400">
                No tickets yet. Submit a request and the conversation will be
                saved here.
              </p>
            ) : (
              <ul className="max-h-[34rem] divide-y divide-white/[0.07] overflow-y-auto">
                {tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(ticket.id)}
                      aria-pressed={ticket.id === selectedTicketId}
                      className={`w-full px-5 py-4 text-left transition hover:bg-white/[0.04] ${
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
                          <span className="mt-1 block text-xs text-neutral-500">
                            {supportCategoryLabels[ticket.category]} · Updated{" "}
                            {new Date(ticket.updated_at).toLocaleDateString()}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold ${statusStyle(ticket.status)}`}
                        >
                          {supportStatusLabels[ticket.status]}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="flex min-h-[34rem] flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
          {selectedTicket ? (
            <>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] p-5">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-500">
                    {supportCategoryLabels[selectedTicket.category]} · Opened{" "}
                    {new Date(selectedTicket.created_at).toLocaleDateString()}
                  </p>
                  <h2 className="mt-1 break-words text-lg font-semibold text-white">
                    {selectedTicket.subject}
                  </h2>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(selectedTicket.status)}`}
                >
                  {supportStatusLabels[selectedTicket.status]}
                </span>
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
                Your support inbox
              </h2>
              <p className="mt-1 max-w-sm text-sm leading-6 text-neutral-500">
                Select a ticket to read the conversation, or create a new
                request to get help from the Apsara team.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
