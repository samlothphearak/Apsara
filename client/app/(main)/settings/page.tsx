"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  ChevronRight,
  ExternalLink,
  Eye,
  Globe,
  KeyRound,
  LockKeyhole,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/supabase/client";

type SettingsSection = "account" | "privacy" | "security" | "notifications";

type ProfileData = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  is_private: boolean;
};

const NAV_ITEMS: {
  id: SettingsSection;
  label: string;
  description: string;
  keywords: string;
  Icon: typeof User;
}[] = [
  {
    id: "account",
    label: "Personal details",
    description: "Name, @username & profile info",
    keywords: "name username profile account details",
    Icon: User,
  },
  {
    id: "privacy",
    label: "Audience & visibility",
    description: "Private profile & who sees your posts",
    keywords: "privacy private public audience friends visibility posts",
    Icon: Eye,
  },
  {
    id: "security",
    label: "Password & security",
    description: "Change password & active sessions",
    keywords: "password security login sign out sessions",
    Icon: KeyRound,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Friend requests, comments & alerts",
    keywords: "notifications alerts email push messages",
    Icon: Bell,
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [activeSection, setActiveSection] =
    useState<SettingsSection>("account");
  const [searchQuery, setSearchQuery] = useState("");

  // User & Profile State
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  // Notification Preferences (local UI state)
  const [notifyFriendRequests, setNotifyFriendRequests] = useState(true);
  const [notifyComments, setNotifyComments] = useState(true);
  const [notifyMessages, setNotifyMessages] = useState(true);
  const [savingNotificationPreference, setSavingNotificationPreference] =
    useState(false);

  // Password Change State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Async Status State
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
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
          .from("profiles")
          .select("id, username, full_name, avatar_url, is_private")
          .eq("id", user.id)
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("Your profile could not be found.");

        const { data: preferences, error: preferencesError } = await supabase
          .from("notification_preferences")
          .select("friend_requests, post_activity, direct_messages")
          .eq("user_id", user.id)
          .maybeSingle();
        if (preferencesError) throw preferencesError;

        if (!active) return;
        const loaded = data as ProfileData;
        setProfile(loaded);
        setEmail(user.email ?? "");
        setFullName(loaded.full_name ?? "");
        setUsername(loaded.username ?? "");
        setIsPrivate(Boolean(loaded.is_private));
        setNotifyFriendRequests(preferences?.friend_requests ?? true);
        setNotifyComments(preferences?.post_activity ?? true);
        setNotifyMessages(preferences?.direct_messages ?? true);
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Unable to load settings.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSettings();
    return () => {
      active = false;
    };
  }, [router, supabase]);

  function clearFeedback() {
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || savingProfile) return;

    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim().toLowerCase();

    if (!trimmedName) {
      setErrorMessage("Display name cannot be empty.");
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/.test(trimmedUsername)) {
      setErrorMessage(
        "Username must be 3–24 characters using lowercase letters, numbers, or underscores.",
      );
      return;
    }

    setSavingProfile(true);
    clearFeedback();
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: trimmedName,
          username: trimmedUsername,
        })
        .eq("id", profile.id)
        .select("id, username, full_name, avatar_url, is_private")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Your profile could not be updated.");

      setProfile(data as ProfileData);
      setSuccessMessage("Personal details updated.");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update your personal details.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function updatePrivacy(nextValue: boolean) {
    if (!profile || savingPrivacy) return;
    setSavingPrivacy(true);
    clearFeedback();
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ is_private: nextValue })
        .eq("id", profile.id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Your profile could not be found.");

      setIsPrivate(nextValue);
      setProfile((prev) => (prev ? { ...prev, is_private: nextValue } : prev));
      setSuccessMessage(
        nextValue
          ? "Your profile is now private."
          : "Your profile is now public.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update privacy.",
      );
    } finally {
      setSavingPrivacy(false);
    }
  }

  async function updateNotificationPreference(
    preference: "friend_requests" | "post_activity" | "direct_messages",
    nextValue: boolean,
  ) {
    if (!profile || savingNotificationPreference) return;

    const currentValues = {
      friend_requests: notifyFriendRequests,
      post_activity: notifyComments,
      direct_messages: notifyMessages,
    };
    const setters = {
      friend_requests: setNotifyFriendRequests,
      post_activity: setNotifyComments,
      direct_messages: setNotifyMessages,
    };

    clearFeedback();
    setters[preference](nextValue);
    setSavingNotificationPreference(true);

    try {
      const { error } = await supabase.from("notification_preferences").upsert(
        {
          user_id: profile.id,
          ...currentValues,
          [preference]: nextValue,
        },
        { onConflict: "user_id" },
      );
      if (error) throw error;
      setSuccessMessage("Notification preference saved.");
    } catch (error) {
      setters[preference](currentValues[preference]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save notification preference.",
      );
    } finally {
      setSavingNotificationPreference(false);
    }
  }

  async function handleUpdatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;

    clearFeedback();
    if (newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      setNewPassword("");
      setConfirmPassword("");
      setSuccessMessage("Your password has been updated.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update password.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOutEverywhere() {
    if (signingOutAll) return;
    setSigningOutAll(true);
    clearFeedback();
    try {
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign out of all sessions.",
      );
      setSigningOutAll(false);
    }
  }

  const filteredNav = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.includes(q),
    );
  }, [searchQuery]);

  const displayName = profile?.full_name || profile?.username || "Member";
  const initials = displayName.slice(0, 1).toUpperCase();

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
          Account preferences
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">
          Manage your personal details, privacy, security, and notifications in
          one place.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)] xl:gap-8">
        <aside className="space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-4 sm:p-5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-400">
              <Sparkles size={11} />
              Account center
            </p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              Your account
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-400">
              Update your profile and account preferences.
            </p>

            {profile && (
              <Link
                href={`/profile/${encodeURIComponent(profile.username)}`}
                className="mt-4 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 transition hover:border-amber-400/30 hover:bg-white/[0.05]"
              >
                {profile.avatar_url ? (
                  <Image
                    src={profile.avatar_url}
                    alt={`${displayName}'s avatar`}
                    width={44}
                    height={44}
                    unoptimized
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-amber-400/40"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300/25 to-amber-500/10 font-semibold text-amber-200 ring-2 ring-amber-400/35"
                  >
                    {initials}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-amber-300/80">
                    @{profile.username}
                  </p>
                </div>
                <ExternalLink size={14} className="shrink-0 text-neutral-500" />
              </Link>
            )}

            <div className="relative mt-4">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings..."
                aria-label="Search settings"
                className="min-h-10 w-full rounded-xl border border-white/[0.08] bg-black/25 pl-10 pr-9 text-base text-white outline-none transition placeholder:text-neutral-500 focus:border-amber-400/45 sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear settings search"
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 hover:bg-white/10 hover:text-white"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <nav
              aria-label="Settings sections"
              className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {filteredNav.length === 0 ? (
                <p className="px-2 py-3 text-xs text-neutral-500">
                  No settings match &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                filteredNav.map(({ id, label, description, Icon }) => {
                  const active = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveSection(id);
                        clearFeedback();
                      }}
                      aria-current={active ? "page" : undefined}
                      className={`flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition lg:w-full ${
                        active
                          ? "bg-amber-400/10 text-amber-100 ring-1 ring-amber-300/20"
                          : "text-neutral-300 hover:bg-white/[0.04]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            active
                              ? "bg-amber-300/15 text-amber-200"
                              : "bg-white/[0.05] text-neutral-400"
                          }`}
                        >
                          <Icon size={16} />
                        </span>
                        <span>
                          <span className="block text-xs font-semibold sm:text-sm">
                            {label}
                          </span>
                          <span className="hidden text-[11px] text-neutral-500 lg:block">
                            {description}
                          </span>
                        </span>
                      </span>
                      <ChevronRight
                        size={15}
                        className={`hidden lg:block ${
                          active ? "text-amber-300" : "text-neutral-600"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          {errorMessage && (
            <p
              role="alert"
              className="rounded-2xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200"
            >
              {errorMessage}
            </p>
          )}
          {successMessage && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-200"
            >
              <Check size={16} className="shrink-0" />
              <span>{successMessage}</span>
            </p>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-44 animate-pulse rounded-2xl border border-white/[0.07] bg-white/[0.03]" />
              <div className="h-36 animate-pulse rounded-2xl border border-white/[0.07] bg-white/[0.03]" />
            </div>
          ) : (
            <>
              {/* 1. PERSONAL DETAILS */}
              {activeSection === "account" && (
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-5 sm:p-7"
                >
                  <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
                      <User size={19} />
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        Personal details
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Update how your name and handle appear across posts and
                        messages.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="settings-full-name"
                        className="block text-xs font-medium text-neutral-300"
                      >
                        Full name
                      </label>
                      <input
                        id="settings-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={80}
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-base text-white outline-none transition focus:border-amber-400/50 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-username"
                        className="block text-xs font-medium text-neutral-300"
                      >
                        Username
                      </label>
                      <div className="relative mt-1.5">
                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                          @
                        </span>
                        <input
                          id="settings-username"
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          maxLength={24}
                          className="min-h-11 w-full rounded-xl border border-white/10 bg-black/35 pl-8 pr-3.5 text-base text-white outline-none transition focus:border-amber-400/50 sm:text-sm"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="settings-email"
                        className="block text-xs font-medium text-neutral-300"
                      >
                        Email address
                      </label>
                      <input
                        id="settings-email"
                        type="email"
                        value={email}
                        disabled
                        className="mt-1.5 min-h-11 w-full cursor-not-allowed rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 text-sm text-neutral-500"
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                    {profile && (
                      <Link
                        href={`/profile/${encodeURIComponent(profile.username)}`}
                        className="text-xs font-medium text-amber-300 hover:underline"
                      >
                        Edit avatar & cover on your profile →
                      </Link>
                    )}

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex min-h-10 items-center justify-center rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-5 py-2 text-xs font-bold text-neutral-950 shadow-[0_6px_20px_-4px_rgba(251,191,36,0.4)] transition hover:brightness-105 disabled:opacity-50"
                    >
                      {savingProfile ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </form>
              )}

              {/* 2. AUDIENCE & VISIBILITY */}
              {activeSection === "privacy" && (
                <div className="space-y-4">
                  <section className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-5 sm:p-7">
                    <div className="flex items-start gap-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
                        {isPrivate ? (
                          <LockKeyhole size={20} />
                        ) : (
                          <ShieldCheck size={20} />
                        )}
                      </span>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h2 className="text-base font-semibold text-white">
                              Private profile
                            </h2>
                            <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-amber-300/90">
                              {isPrivate ? (
                                <>
                                  <LockKeyhole size={12} /> Friends-only
                                  sanctuary
                                </>
                              ) : (
                                <>
                                  <Globe size={12} /> Public community profile
                                </>
                              )}
                            </span>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={isPrivate}
                            aria-label="Private profile"
                            onClick={() => void updatePrivacy(!isPrivate)}
                            disabled={savingPrivacy || !profile}
                            className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isPrivate ? "bg-amber-400" : "bg-neutral-700"
                            }`}
                          >
                            <span
                              className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                                isPrivate ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>

                        <p className="mt-3 text-sm leading-6 text-neutral-400">
                          When enabled, only you and accepted friends can see
                          your posts. Public profiles can share public posts
                          with all signed-in members.
                        </p>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-amber-300">
                          <Users size={18} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Manage your friends list
                          </h3>
                          <p className="text-xs text-neutral-400">
                            Review incoming requests or remove existing
                            connections.
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/friends"
                        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-4 text-xs font-semibold text-neutral-200 transition hover:border-amber-400/35 hover:text-amber-200"
                      >
                        Open <ChevronRight size={14} />
                      </Link>
                    </div>
                  </section>
                </div>
              )}

              {/* 3. PASSWORD & SECURITY */}
              {activeSection === "security" && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleUpdatePassword}
                    className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-5 sm:p-7"
                  >
                    <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
                        <KeyRound size={19} />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          Change password
                        </h2>
                        <p className="text-xs text-neutral-400">
                          Choose a strong password with at least 8 characters.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="new-password"
                          className="block text-xs font-medium text-neutral-300"
                        >
                          New password
                        </label>
                        <input
                          id="new-password"
                          type="password"
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-base text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-400/50 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="confirm-password"
                          className="block text-xs font-medium text-neutral-300"
                        >
                          Confirm new password
                        </label>
                        <input
                          id="confirm-password"
                          type="password"
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-black/35 px-3.5 text-base text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-400/50 sm:text-sm"
                        />
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={
                          savingPassword || !newPassword || !confirmPassword
                        }
                        className="inline-flex min-h-10 items-center justify-center rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-5 py-2 text-xs font-bold text-neutral-950 shadow-[0_6px_20px_-4px_rgba(251,191,36,0.4)] transition hover:brightness-105 disabled:opacity-45"
                      >
                        {savingPassword ? "Updating..." : "Update password"}
                      </button>
                    </div>
                  </form>

                  <section className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-5 sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
                          <ShieldAlert size={19} />
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Where you&apos;re logged in
                          </h3>
                          <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">
                            Sign out of all active browsers and mobile devices
                            at once.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleSignOutEverywhere()}
                        disabled={signingOutAll}
                        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                      >
                        <LogOut size={14} />
                        {signingOutAll
                          ? "Signing out..."
                          : "Log out all devices"}
                      </button>
                    </div>
                  </section>
                </div>
              )}

              {/* 4. NOTIFICATIONS */}
              {activeSection === "notifications" && (
                <section className="rounded-2xl border border-white/[0.08] bg-[#0d0d10] p-5 sm:p-7">
                  <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
                      <Bell size={19} />
                    </span>
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        Notification preferences
                      </h2>
                      <p className="text-xs text-neutral-400">
                        Choose which sanctuary activity alerts you want to
                        receive.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 divide-y divide-white/[0.07]">
                    <PreferenceSwitchRow
                      title="Friend requests"
                      description="Friend requests, accepted requests, and new followers."
                      checked={notifyFriendRequests}
                      disabled={savingNotificationPreference || !profile}
                      onChange={(value) =>
                        void updateNotificationPreference(
                          "friend_requests",
                          value,
                        )
                      }
                    />
                    <PreferenceSwitchRow
                      title="Comments & reactions"
                      description="Notify me when people interact with my posts."
                      checked={notifyComments}
                      disabled={savingNotificationPreference || !profile}
                      onChange={(value) =>
                        void updateNotificationPreference(
                          "post_activity",
                          value,
                        )
                      }
                    />
                    <PreferenceSwitchRow
                      title="Direct messages"
                      description="Notify me when I receive a new message."
                      checked={notifyMessages}
                      disabled={savingNotificationPreference || !profile}
                      onChange={(value) =>
                        void updateNotificationPreference(
                          "direct_messages",
                          value,
                        )
                      }
                    />
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PreferenceSwitchRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-2 last:pb-1">
      <div>
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mt-0.5 text-xs text-neutral-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-amber-400" : "bg-neutral-700"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}
