"use client";

import { type FormEvent, useState } from "react";
import { Send } from "lucide-react";
import type { SupportMessage } from "@/components/support/types";

type SupportThreadProps = {
  messages: SupportMessage[];
  currentUserId: string;
  currentUserType?: "customer" | "staff";
  disabled?: boolean;
  submitting?: boolean;
  onSend: (body: string) => Promise<boolean>;
};

export default function SupportThread({
  messages,
  currentUserId,
  currentUserType = "customer",
  disabled = false,
  submitting = false,
  onSend,
}: SupportThreadProps) {
  const [draft, setDraft] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || disabled || submitting) return;
    if (await onSend(body)) setDraft("");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-48 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-neutral-500">
            Replies will appear here.
          </p>
        ) : (
          messages.map((message) => {
            const isCurrentUser =
              message.sender_type === currentUserType &&
              message.sender_id === currentUserId;
            const name =
              message.sender_name ||
              message.sender?.full_name ||
              message.sender?.username ||
              (message.sender_type === "staff"
                ? "Apsara Support"
                : "Apsara member");

            return (
              <article
                key={message.id}
                className={`max-w-[90%] rounded-2xl border p-3.5 ${
                  isCurrentUser
                    ? "ml-auto border-amber-300/20 bg-amber-300/[0.07]"
                    : "border-white/10 bg-white/[0.035]"
                }`}
              >
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-neutral-200">
                    {isCurrentUser ? "You" : name}
                  </p>
                  <time className="text-[11px] text-neutral-500">
                    {new Date(message.created_at).toLocaleString()}
                  </time>
                </header>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-300">
                  {message.body}
                </p>
              </article>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-white/[0.08] p-3 sm:p-4"
      >
        <label className="sr-only" htmlFor="support-reply">
          Write a reply
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="support-reply"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={4000}
            rows={2}
            disabled={disabled || submitting}
            placeholder={
              disabled
                ? "This ticket is closed."
                : "Write a message to Apsara Support..."
            }
            className="min-h-12 flex-1 resize-y rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-400/50 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={disabled || submitting || !draft.trim()}
            aria-label="Send reply"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={16} />
            <span className="hidden sm:inline">
              {submitting ? "Sending..." : "Send"}
            </span>
          </button>
        </div>
        <p className="mt-2 text-right text-[11px] text-neutral-600">
          {draft.length}/4000
        </p>
      </form>
    </div>
  );
}
