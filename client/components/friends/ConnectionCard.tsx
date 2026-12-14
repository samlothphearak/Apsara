"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock, MessageCircle, UserRoundMinus, X } from "lucide-react";
import type { Connection, ConnectionAction, ConnectionKind } from "./types";

type ConnectionCardProps = {
  connection: Connection;
  kind: ConnectionKind;
  onAction: (connection: Connection, action: ConnectionAction) => void;
  disabled: boolean;
};

export function ConnectionCard({
  connection,
  kind,
  onAction,
  disabled,
}: ConnectionCardProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);

  const { profile } = connection;
  const displayName = profile.full_name || profile.username;
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <article className="group relative flex flex-col justify-between gap-4 overflow-hidden rounded-3xl border border-amber-400/15 bg-gradient-to-b from-[#171410] to-[#0f0d0b] p-4 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.9)] transition hover:border-amber-400/35">
      {/* Subtle Khmer gold top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400/60 to-transparent opacity-60 transition group-hover:opacity-100"
      />

      {/* Profile Info Row */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/profile/${encodeURIComponent(profile.username)}`}
          className="flex min-w-0 flex-1 items-center gap-3.5"
        >
          {profile.avatar_url ? (
            <Image
              src={profile.avatar_url}
              alt={`${displayName}'s avatar`}
              width={52}
              height={52}
              unoptimized
              className="h-13 w-13 shrink-0 rounded-full object-cover ring-2 ring-amber-400/35 transition group-hover:ring-amber-400/70"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300/25 to-amber-500/10 text-base font-semibold text-amber-200 ring-2 ring-amber-400/35 transition group-hover:ring-amber-400/70"
            >
              {initials}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white transition group-hover:text-amber-200">
              {displayName}
            </p>
            <p className="truncate text-xs text-neutral-400">
              @{profile.username}
            </p>
            <StatusBadge kind={kind} />
          </div>
        </Link>
      </div>

      {/* Action Buttons Row */}
      <div className="flex items-center gap-2 pt-0.5">
        {kind === "incoming" && (
          <>
            <button
              type="button"
              onClick={() => onAction(connection, "accept")}
              disabled={disabled}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 shadow-[0_6px_18px_-4px_rgba(251,191,36,0.4)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              <Check size={14} />
              <span>Confirm</span>
            </button>
            <button
              type="button"
              onClick={() => onAction(connection, "decline")}
              disabled={disabled}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-neutral-300 transition hover:bg-white/[0.09] active:scale-[0.98] disabled:opacity-50"
            >
              <X size={14} />
              <span>Decline</span>
            </button>
          </>
        )}

        {kind === "outgoing" && (
          <button
            type="button"
            onClick={() => onAction(connection, "cancel")}
            disabled={disabled}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-rose-400/35 hover:bg-rose-500/10 hover:text-rose-200 active:scale-[0.98] disabled:opacity-50"
          >
            <X size={14} />
            <span>Cancel request</span>
          </button>
        )}

        {kind === "friend" && (
          <>
            <button
              type="button"
              onClick={() => onAction(connection, "message")}
              disabled={disabled}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 shadow-[0_6px_18px_-4px_rgba(251,191,36,0.35)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              <MessageCircle size={14} />
              <span>Message</span>
            </button>

            {confirmRemove ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmRemove(false);
                    onAction(connection, "remove");
                  }}
                  disabled={disabled}
                  className="inline-flex min-h-10 items-center justify-center rounded-full bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 disabled:opacity-50"
                >
                  Unfriend
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(false)}
                  disabled={disabled}
                  aria-label="Cancel unfriend"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                disabled={disabled}
                aria-label={`Remove ${profile.username} as a friend`}
                title="Unfriend"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-neutral-400 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
              >
                <UserRoundMinus size={15} />
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}

function StatusBadge({ kind }: { kind: ConnectionKind }) {
  if (kind === "incoming") {
    return (
      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-400/12 px-2 py-0.5 text-[10px] font-medium text-amber-300">
        <span className="h-1.5 w-1.5 rotate-45 bg-amber-400" />
        Wants to connect
      </span>
    );
  }

  if (kind === "outgoing") {
    return (
      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-neutral-400">
        <Clock size={10} />
        Request sent
      </span>
    );
  }

  return (
    <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-400/85">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      Connected
    </span>
  );
}
