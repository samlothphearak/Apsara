"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  LoaderCircle,
  UserPlus,
  UserRoundMinus,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/supabase/client";

type ConnectionProfile = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
};

type FriendshipRow = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "rejected";
};

type ProfileConnectionsProps = {
  profileId: string;
  username: string;
  viewerId: string;
  isOwner: boolean;
  isPrivate: boolean;
};

type ListTab = "followers" | "following" | "friends";

export default function ProfileConnections({
  profileId,
  username,
  viewerId,
  isOwner,
  isPrivate,
}: ProfileConnectionsProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [counts, setCounts] = useState({
    followers: 0,
    following: 0,
    friends: 0,
  });
  const [isFollowing, setIsFollowing] = useState(false);
  const [friendship, setFriendship] = useState<FriendshipRow | null>(null);
  const [activeList, setActiveList] = useState<ListTab | null>(null);
  const [people, setPeople] = useState<ConnectionProfile[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const peopleRequestId = useRef(0);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const loadConnections = useCallback(async () => {
    const [
      followersResult,
      followingResult,
      friendsResult,
      followResult,
      friendshipResult,
    ] = await Promise.all([
      supabase
        .from("follows")
        .select("follower_id", { count: "exact", head: true })
        .eq("following_id", profileId),
      supabase
        .from("follows")
        .select("following_id", { count: "exact", head: true })
        .eq("follower_id", profileId),
      supabase
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .eq("status", "accepted")
        .or(`requester_id.eq.${profileId},addressee_id.eq.${profileId}`),
      supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", viewerId)
        .eq("following_id", profileId)
        .maybeSingle(),
      supabase
        .from("friendships")
        .select("id, requester_id, addressee_id, status")
        .or(
          `and(requester_id.eq.${viewerId},addressee_id.eq.${profileId}),and(requester_id.eq.${profileId},addressee_id.eq.${viewerId})`,
        )
        .in("status", ["pending", "accepted"])
        .limit(1),
    ]);

    const resultError =
      followersResult.error ||
      followingResult.error ||
      friendsResult.error ||
      followResult.error ||
      friendshipResult.error;
    if (resultError) throw resultError;

    setCounts({
      followers: followersResult.count ?? 0,
      following: followingResult.count ?? 0,
      friends: friendsResult.count ?? 0,
    });
    setIsFollowing(Boolean(followResult.data));
    setFriendship(friendshipResult.data?.[0] ?? null);
  }, [profileId, supabase, viewerId]);

  useEffect(() => {
    let active = true;
    const timeoutId = window.setTimeout(() => {
      void loadConnections().catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load connections.",
          );
        }
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [loadConnections]);

  useEffect(() => {
    if (!activeList) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(
      () => closeButtonRef.current?.focus(),
      0,
    );
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closePeopleList();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeList]);

  async function loadPeople(tab: ListTab) {
    const requestId = ++peopleRequestId.current;
    setActiveList(tab);
    setPeople([]);
    setLoadingPeople(true);
    setErrorMessage("");

    try {
      let ids: string[] = [];
      if (tab === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select("follower_id")
          .eq("following_id", profileId);
        if (error) throw error;
        ids = (data ?? []).map((row) => row.follower_id);
      } else if (tab === "following") {
        const { data, error } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", profileId);
        if (error) throw error;
        ids = (data ?? []).map((row) => row.following_id);
      } else {
        const { data, error } = await supabase
          .from("friendships")
          .select("requester_id, addressee_id")
          .eq("status", "accepted")
          .or(`requester_id.eq.${profileId},addressee_id.eq.${profileId}`);
        if (error) throw error;
        ids = (data ?? []).map((row) =>
          row.requester_id === profileId ? row.addressee_id : row.requester_id,
        );
      }

      const uniqueIds = Array.from(new Set(ids));
      if (uniqueIds.length === 0) {
        if (requestId === peopleRequestId.current) setPeople([]);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url")
        .in("id", uniqueIds);
      if (error) throw error;
      if (requestId === peopleRequestId.current) {
        setPeople((data ?? []) as ConnectionProfile[]);
      }
    } catch (error) {
      if (requestId === peopleRequestId.current) {
        setErrorMessage(
          error instanceof Error ? error.message : "Unable to load this list.",
        );
      }
    } finally {
      if (requestId === peopleRequestId.current) setLoadingPeople(false);
    }
  }

  function closePeopleList() {
    peopleRequestId.current += 1;
    setActiveList(null);
    setLoadingPeople(false);
  }

  async function toggleFollow() {
    setBusy(true);
    setErrorMessage("");
    try {
      const result = isFollowing
        ? await supabase
            .from("follows")
            .delete()
            .eq("follower_id", viewerId)
            .eq("following_id", profileId)
        : await supabase
            .from("follows")
            .insert({ follower_id: viewerId, following_id: profileId });
      if (result.error) throw result.error;
      await loadConnections();
      if (activeList) await loadPeople(activeList);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update your follow.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendFriendRequest() {
    setBusy(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.rpc("send_friend_request", {
        target_user_id: profileId,
      });
      if (error) throw error;
      await loadConnections();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to send friend request.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function respondToFriendRequest(accept: boolean) {
    if (!friendship) return;
    setBusy(true);
    setErrorMessage("");
    try {
      const { error } = await supabase.rpc("respond_to_friend_request", {
        request_id: friendship.id,
        accept_request: accept,
      });
      if (error) throw error;
      await loadConnections();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to respond to request.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeFriend() {
    if (!friendship) return;
    setBusy(true);
    setErrorMessage("");
    try {
      const { error } = await supabase
        .from("friendships")
        .delete()
        .eq("id", friendship.id);
      if (error) throw error;
      await loadConnections();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to remove friend.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function startConversation() {
    setBusy(true);
    setErrorMessage("");
    try {
      const { data, error } = await supabase.rpc("start_friend_conversation", {
        target_user_id: profileId,
      });
      if (error) throw error;
      router.push(`/messages/${data}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to start a conversation.",
      );
    } finally {
      setBusy(false);
    }
  }

  const incomingRequest =
    friendship?.status === "pending" && friendship.addressee_id === viewerId;
  const outgoingRequest =
    friendship?.status === "pending" && friendship.requester_id === viewerId;
  const isFriend = friendship?.status === "accepted";

  return (
    <section className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Profile connections"
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          {(["followers", "following", "friends"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => void loadPeople(tab)}
              aria-haspopup="dialog"
              aria-label={`View ${counts[tab]} ${tab}`}
              className="text-left text-sm text-neutral-400 transition hover:text-amber-300"
            >
              <span className="font-semibold text-white">{counts[tab]}</span>{" "}
              {tab}
            </button>
          ))}
        </div>

        {!isOwner && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void toggleFollow()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 px-3.5 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-400/10 disabled:opacity-50"
            >
              {isFollowing ? <Check size={16} /> : <UserPlus size={16} />}
              {isFollowing ? "Following" : "Follow"}
            </button>

            {isFriend ? (
              <>
                <button
                  type="button"
                  onClick={() => void startConversation()}
                  disabled={busy}
                  className="rounded-xl bg-amber-400 px-3.5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
                >
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => void removeFriend()}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-neutral-300 hover:bg-white/[0.05] disabled:opacity-50"
                >
                  <UserRoundMinus size={16} />
                  Unfriend
                </button>
              </>
            ) : incomingRequest ? (
              <>
                <button
                  type="button"
                  onClick={() => void respondToFriendRequest(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2 text-sm font-semibold text-neutral-950 disabled:opacity-50"
                >
                  <Check size={16} />
                  Accept request
                </button>
                <button
                  type="button"
                  onClick={() => void respondToFriendRequest(false)}
                  disabled={busy}
                  className="rounded-xl border border-white/10 px-3 py-2 text-sm text-neutral-300 disabled:opacity-50"
                >
                  Decline
                </button>
              </>
            ) : outgoingRequest ? (
              <button
                type="button"
                onClick={async () => {
                  if (!friendship) return;
                  setBusy(true);
                  setErrorMessage("");
                  try {
                    const { error } = await supabase
                      .from("friendships")
                      .delete()
                      .eq("id", friendship.id);
                    if (error) throw error;
                    await loadConnections();
                  } catch (error) {
                    setErrorMessage(
                      error instanceof Error
                        ? error.message
                        : "Unable to cancel the friend request.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="rounded-xl border border-white/10 px-3.5 py-2 text-sm text-neutral-300 disabled:opacity-50"
              >
                Cancel request
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void sendFriendRequest()}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Users size={16} />
                Add friend
              </button>
            )}
          </div>
        )}
      </div>

      {isPrivate && !isOwner && !isFriend && (
        <p className="mt-4 text-sm text-neutral-400">
          This member has a private profile. Become friends to see friends-only
          posts.
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="text-sm text-red-300">
          {errorMessage}
        </p>
      )}

      {activeList && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label={`Close ${activeList} list`}
            onClick={closePeopleList}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-connections-title"
            className="relative z-10 flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#111114] shadow-2xl sm:rounded-3xl"
          >
            <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-5">
              <h3
                id="profile-connections-title"
                className="text-base font-semibold capitalize text-white"
              >
                {activeList}
              </h3>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closePeopleList}
                aria-label="Close list"
                className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-400 transition hover:bg-white/[0.08] hover:text-white"
              >
                <X size={18} />
              </button>
            </header>

            <div
              role="tablist"
              aria-label="Connection lists"
              className="flex gap-2 overflow-x-auto border-b border-white/10 px-4 py-3 sm:px-5"
            >
              {(["followers", "following", "friends"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeList === tab}
                  onClick={() => void loadPeople(tab)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-sm capitalize transition ${
                    activeList === tab
                      ? "bg-amber-400 text-neutral-950"
                      : "bg-white/[0.05] text-neutral-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {tab} {counts[tab]}
                </button>
              ))}
            </div>

            <div className="min-h-36 overflow-y-auto p-4 sm:p-5">
              {loadingPeople ? (
                <div
                  role="status"
                  className="flex min-h-28 items-center justify-center gap-2 text-sm text-neutral-400"
                >
                  <LoaderCircle size={17} className="animate-spin" />
                  Loading {activeList}...
                </div>
              ) : errorMessage ? (
                <p role="alert" className="py-8 text-center text-sm text-red-300">
                  {errorMessage}
                </p>
              ) : people.length === 0 ? (
                <p className="py-8 text-center text-sm text-neutral-500">
                  No {activeList} yet.
                </p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {people.map((person) => (
                    <li key={person.id}>
                      <Link
                        href={`/profile/${encodeURIComponent(person.username)}`}
                        onClick={closePeopleList}
                        className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3 transition hover:bg-white/[0.08]"
                      >
                        {person.avatar_url ? (
                          <Image
                            src={person.avatar_url}
                            alt=""
                            width={36}
                            height={36}
                            unoptimized
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/15 text-xs font-semibold text-amber-200">
                            {(person.full_name || person.username)
                              .slice(0, 1)
                              .toUpperCase()}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-white">
                            {person.full_name || person.username}
                          </span>
                          <span className="block truncate text-xs text-neutral-500">
                            @{person.username}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}

      <span className="sr-only">Profile for @{username}</span>
    </section>
  );
}
