"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Sparkles, UserPlus, Users } from "lucide-react";
import { createClient } from "@/supabase/client";
import { ConnectionCard } from "@/components/friends/ConnectionCard";
import { FriendsToolbar } from "@/components/friends/FriendsToolbar";
import type {
  Connection,
  ConnectionAction,
  ConnectionKind,
  FriendsTab,
  Friendship,
  MiniProfile,
} from "@/components/friends/types";

export default function FriendsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const isMountedRef = useRef(true);

  const [incoming, setIncoming] = useState<Connection[]>([]);
  const [outgoing, setOutgoing] = useState<Connection[]>([]);
  const [friends, setFriends] = useState<Connection[]>([]);
  const [viewerId, setViewerId] = useState("");
  const [activeTab, setActiveTab] = useState<FriendsTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [discoveredPeople, setDiscoveredPeople] = useState<MiniProfile[]>([]);
  const [searchingPeople, setSearchingPeople] = useState(false);
  const [discoveryError, setDiscoveryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [isNavigating, setIsNavigating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const discoveryRequestId = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async (showLoading = true) => {
    if (!isMountedRef.current) return;
    if (showLoading) setLoading(true);
    setErrorMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;

      if (!user) {
        if (isMountedRef.current) {
          setIsNavigating(true);
          router.replace("/login");
        }
        return;
      }
      if (isMountedRef.current) setViewerId(user.id);

      const { data: rows, error } = await supabase
        .from("friendships")
        .select("id, requester_id, addressee_id, status, created_at")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .in("status", ["pending", "accepted"])
        .order("created_at", { ascending: false });
      if (error) throw error;

      const relations = (rows ?? []) as Friendship[];
      const peerIds = Array.from(
        new Set(
          relations.map((row) =>
            row.requester_id === user.id ? row.addressee_id : row.requester_id,
          ),
        ),
      );

      const { data: profiles, error: profilesError } =
        peerIds.length > 0
          ? await supabase
              .from("profiles")
              .select("id, username, full_name, avatar_url")
              .in("id", peerIds)
          : { data: [], error: null };
      if (profilesError) throw profilesError;

      const byId = new Map(
        (profiles ?? []).map((profile) => [profile.id, profile as MiniProfile]),
      );

      const mapped = relations.flatMap((friendship) => {
        const peerId =
          friendship.requester_id === user.id
            ? friendship.addressee_id
            : friendship.requester_id;
        const profile = byId.get(peerId);
        return profile ? [{ friendship, profile }] : [];
      });

      if (!isMountedRef.current) return;

      setIncoming(
        mapped.filter(
          ({ friendship }) =>
            friendship.status === "pending" &&
            friendship.addressee_id === user.id,
        ),
      );
      setOutgoing(
        mapped.filter(
          ({ friendship }) =>
            friendship.status === "pending" &&
            friendship.requester_id === user.id,
        ),
      );
      setFriends(
        mapped.filter(({ friendship }) => friendship.status === "accepted"),
      );
    } catch (error) {
      if (!isMountedRef.current) return;
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to load your friends.",
      );
    } finally {
      if (isMountedRef.current && showLoading) setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void reload();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [reload]);

  const searchPeople = useCallback(
    async (query: string, requestId: number) => {
      setSearchingPeople(true);
      setDiscoveryError("");

      try {
        const pattern = `%${query}%`;
        const [usernameResult, nameResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, username, full_name, avatar_url")
            .neq("id", viewerId)
            .ilike("username", pattern)
            .limit(15),
          supabase
            .from("profiles")
            .select("id, username, full_name, avatar_url")
            .neq("id", viewerId)
            .ilike("full_name", pattern)
            .limit(15),
        ]);
        if (usernameResult.error) throw usernameResult.error;
        if (nameResult.error) throw nameResult.error;
        if (requestId !== discoveryRequestId.current) return;

        const uniqueProfiles = new Map<string, MiniProfile>();
        for (const profile of [
          ...(usernameResult.data ?? []),
          ...(nameResult.data ?? []),
        ]) {
          uniqueProfiles.set(profile.id, profile as MiniProfile);
        }
        setDiscoveredPeople(Array.from(uniqueProfiles.values()).slice(0, 20));
      } catch (error) {
        if (requestId === discoveryRequestId.current) {
          setDiscoveryError(
            error instanceof Error
              ? error.message
              : "Unable to search for people.",
          );
        }
      } finally {
        if (requestId === discoveryRequestId.current) {
          setSearchingPeople(false);
        }
      }
    },
    [supabase, viewerId],
  );

  useEffect(() => {
    const requestId = ++discoveryRequestId.current;
    const query = searchQuery.trim().replace(/[%_\\]/g, "");
    let searchTimeoutId: number | undefined;
    const startTimeoutId = window.setTimeout(() => {
      setDiscoveredPeople([]);
      setDiscoveryError("");
      if (activeTab !== "discover" || query.length < 2 || !viewerId) {
        setSearchingPeople(false);
        return;
      }

      setSearchingPeople(true);
      searchTimeoutId = window.setTimeout(() => {
        void searchPeople(query, requestId);
      }, 300);
    }, 0);

    return () => {
      window.clearTimeout(startTimeoutId);
      if (searchTimeoutId !== undefined) {
        window.clearTimeout(searchTimeoutId);
      }
      if (discoveryRequestId.current === requestId) {
        discoveryRequestId.current += 1;
      }
    };
  }, [activeTab, searchPeople, searchQuery, viewerId]);

  const handleAction = useCallback(
    async (connection: Connection, action: ConnectionAction) => {
      setBusyId(connection.friendship.id);
      setErrorMessage("");

      try {
        if (action === "accept" || action === "decline") {
          const { error } = await supabase.rpc("respond_to_friend_request", {
            request_id: connection.friendship.id,
            accept_request: action === "accept",
          });
          if (error) throw error;
        } else if (action === "message") {
          const { data: conversationId, error } = await supabase.rpc(
            "start_friend_conversation",
            {
              target_user_id: connection.profile.id,
            },
          );
          if (error) throw error;
          if (!conversationId) {
            throw new Error("Could not start a conversation.");
          }
          if (isMountedRef.current) {
            setIsNavigating(true);
          }
          router.push(`/messages/${conversationId}`);
          return;
        } else {
          const { error } = await supabase
            .from("friendships")
            .delete()
            .eq("id", connection.friendship.id);
          if (error) throw error;
        }

        await reload(false);
      } catch (error) {
        if (!isMountedRef.current) return;
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Unable to update this connection.",
        );
      } finally {
        if (isMountedRef.current) {
          setBusyId("");
        }
      }
    },
    [reload, router, supabase],
  );

  async function sendFriendRequest(profile: MiniProfile) {
    if (!viewerId || profile.id === viewerId) return;
    setBusyId(profile.id);
    setDiscoveryError("");

    try {
      const { error } = await supabase.rpc("send_friend_request", {
        target_user_id: profile.id,
      });
      if (error) throw error;
      await reload(false);
    } catch (error) {
      if (!isMountedRef.current) return;
      setDiscoveryError(
        error instanceof Error
          ? error.message
          : "Unable to send a friend request.",
      );
    } finally {
      if (isMountedRef.current) setBusyId("");
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const normalizedDiscoveryQuery = searchQuery
    .trim()
    .replace(/[%_\\]/g, "")
    .toLowerCase();

  const filterList = useCallback(
    (list: Connection[]) => {
      if (!normalizedQuery) return list;
      return list.filter(({ profile }) => {
        const name = (profile.full_name || "").toLowerCase();
        const username = profile.username.toLowerCase();
        return (
          name.includes(normalizedQuery) || username.includes(normalizedQuery)
        );
      });
    },
    [normalizedQuery],
  );

  const filteredIncoming = useMemo(
    () => filterList(incoming),
    [filterList, incoming],
  );
  const filteredOutgoing = useMemo(
    () => filterList(outgoing),
    [filterList, outgoing],
  );
  const filteredFriends = useMemo(
    () => filterList(friends),
    [filterList, friends],
  );
  const connectionByProfileId = useMemo(() => {
    const connections = new Map<
      string,
      { kind: ConnectionKind; connection: Connection }
    >();
    incoming.forEach((connection) =>
      connections.set(connection.profile.id, { kind: "incoming", connection }),
    );
    outgoing.forEach((connection) =>
      connections.set(connection.profile.id, { kind: "outgoing", connection }),
    );
    friends.forEach((connection) =>
      connections.set(connection.profile.id, { kind: "friend", connection }),
    );
    return connections;
  }, [friends, incoming, outgoing]);

  const showIncoming = activeTab === "all" || activeTab === "incoming";
  const showOutgoing = activeTab === "all" || activeTab === "outgoing";
  const showFriends = activeTab === "all" || activeTab === "friends";
  const showDiscover = activeTab === "discover";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Sanctuary Hero Header */}
      <header className="relative overflow-hidden rounded-3xl border border-amber-400/20 bg-gradient-to-b from-[#171410] via-[#12100d] to-[#0e0c0a] p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300/20 to-amber-500/10 text-amber-300 ring-1 ring-amber-400/35">
              <Users size={24} />
            </span>
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-400">
                <Sparkles size={11} />
                Your Circle
              </p>
              <h1 className="mt-0.5 text-2xl font-bold text-white sm:text-3xl">
                Friends
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-black/30 px-4 py-2.5 text-xs">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                Friends
              </span>
              <span className="text-base font-bold text-white">
                {friends.length}
              </span>
            </div>
            <span className="h-6 w-px bg-white/10" aria-hidden="true" />
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-neutral-500">
                Requests
              </span>
              <span className="text-base font-bold text-amber-300">
                {incoming.length}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <FriendsToolbar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            counts={{
              incoming: incoming.length,
              outgoing: outgoing.length,
              friends: friends.length,
            }}
          />
        </div>
      </header>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200"
        >
          {errorMessage}
        </p>
      )}

      {loading ? (
        <div
          role="status"
          aria-label="Loading connections"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-36 animate-pulse rounded-3xl border border-white/[0.07] bg-white/[0.03]"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {showIncoming && (
            <SectionBlock
              title="Friend requests"
              count={filteredIncoming.length}
              emptyMessage={
                normalizedQuery
                  ? "No incoming requests match your search."
                  : "You’re all caught up—no pending friend requests."
              }
              connections={filteredIncoming}
              kind="incoming"
              busyId={busyId}
              isLocked={isNavigating}
              onAction={handleAction}
            />
          )}

          {showOutgoing && (
            <SectionBlock
              title="Sent requests"
              count={filteredOutgoing.length}
              emptyMessage={
                normalizedQuery
                  ? "No sent requests match your search."
                  : "No outgoing requests waiting for approval."
              }
              connections={filteredOutgoing}
              kind="outgoing"
              busyId={busyId}
              isLocked={isNavigating}
              onAction={handleAction}
            />
          )}

          {showFriends && (
            <SectionBlock
              title="Your friends"
              count={filteredFriends.length}
              emptyMessage={
                normalizedQuery
                  ? "No friends match your search."
                  : "You haven’t connected with anyone yet. Use Find People to discover members and send requests."
              }
              connections={filteredFriends}
              kind="friend"
              busyId={busyId}
              isLocked={isNavigating}
              onAction={handleAction}
            />
          )}

          {showDiscover && (
            <section className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white sm:text-lg">
                  Find people
                </h2>
                <p className="mt-1 text-sm text-neutral-400">
                  Search members, send requests, and manage existing connections.
                </p>
              </div>

              {discoveryError && (
                <p
                  role="alert"
                  className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200"
                >
                  {discoveryError}
                </p>
              )}

              {normalizedDiscoveryQuery.length < 2 ? (
                <p className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-neutral-500">
                  Enter at least two characters to search for members.
                </p>
              ) : searchingPeople ? (
                <p role="status" className="p-5 text-sm text-neutral-400">
                  Searching members...
                </p>
              ) : discoveredPeople.length === 0 ? (
                <p className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-neutral-500">
                  No members found for “{searchQuery.trim()}”.
                </p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {discoveredPeople.map((person) => {
                    const existing = connectionByProfileId.get(person.id);
                    const connectionBusyId =
                      existing?.kind === "outgoing"
                        ? existing.connection.friendship.id
                        : person.id;
                    const disabled =
                      isNavigating || busyId === connectionBusyId;

                    return (
                      <li
                        key={person.id}
                        className="flex min-w-0 items-center gap-3 rounded-3xl border border-white/[0.07] bg-white/[0.03] p-4"
                      >
                        <Link
                          href={`/profile/${encodeURIComponent(person.username)}`}
                          className="flex min-w-0 flex-1 items-center gap-3"
                        >
                          {person.avatar_url ? (
                            <Image
                              src={person.avatar_url}
                              alt=""
                              width={44}
                              height={44}
                              unoptimized
                              className="h-11 w-11 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400/15 font-semibold text-amber-200">
                              {(person.full_name || person.username)
                                .slice(0, 1)
                                .toUpperCase()}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-white">
                              {person.full_name || person.username}
                            </span>
                            <span className="block truncate text-xs text-neutral-500">
                              @{person.username}
                            </span>
                          </span>
                        </Link>

                        {existing?.kind === "friend" ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-2 text-xs font-medium text-emerald-300">
                            <Check size={14} />
                            Friends
                          </span>
                        ) : existing?.kind === "incoming" ? (
                          <button
                            type="button"
                            onClick={() => setActiveTab("incoming")}
                            className="shrink-0 rounded-full bg-amber-400 px-3 py-2 text-xs font-semibold text-neutral-950"
                          >
                            Review request
                          </button>
                        ) : existing?.kind === "outgoing" ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(existing.connection, "cancel")
                            }
                            disabled={disabled}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 px-3 py-2 text-xs text-neutral-300 disabled:opacity-50"
                          >
                            <Clock size={13} />
                            {busyId === connectionBusyId
                              ? "Canceling..."
                              : "Cancel"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void sendFriendRequest(person)}
                            disabled={disabled}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-3 py-2 text-xs font-semibold text-neutral-950 disabled:opacity-50"
                          >
                            <UserPlus size={14} />
                            {busyId === person.id ? "Sending..." : "Add friend"}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function SectionBlock({
  title,
  count,
  emptyMessage,
  connections,
  kind,
  busyId,
  isLocked,
  onAction,
}: {
  title: string;
  count: number;
  emptyMessage: string;
  connections: Connection[];
  kind: ConnectionKind;
  busyId: string;
  isLocked: boolean;
  onAction: (connection: Connection, action: ConnectionAction) => void;
}) {
  return (
    <section className="space-y-3.5">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-1.5 w-1.5 rotate-45 bg-amber-400"
        />
        <h2 className="text-base font-semibold text-white sm:text-lg">
          {title}
        </h2>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs font-medium text-neutral-400">
          {count}
        </span>
      </div>

      {connections.length === 0 ? (
        <p className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-neutral-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {connections.map((connection) => (
            <ConnectionCard
              key={connection.friendship.id}
              connection={connection}
              kind={kind}
              onAction={onAction}
              disabled={isLocked || busyId === connection.friendship.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}
