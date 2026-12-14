import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import {
  BadgeCheck,
  Bell,
  Headset,
  Home,
  MessageCircle,
  Settings,
  Users,
} from "lucide-react";
import AccountMenu from "@/components/layout/account-menu";
import BottomNav from "@/components/layout/bottom-nav";
import { ApsaraLogo } from "@/components/apsara-logo";
import ApsaraVerifiedBadge, {
  isApsaraVerifiedTier,
} from "@/components/social/apsara-verified-badge";
import { FeedLoadingSkeleton } from "@/components/social/feed-loading-skeleton";
import { createClient } from "@/supabase/server";

function MainLayoutFallback() {
  return (
    <main
      role="status"
      aria-label="Loading your workspace"
      aria-busy="true"
      className="min-h-screen bg-[#060608] text-white"
    >
      <span className="sr-only">Loading your workspace...</span>
      <header className="border-b border-amber-500/15">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-amber-400/10" />
            <div className="space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-white/10" />
              <div className="h-2 w-28 animate-pulse rounded bg-white/[0.06]" />
            </div>
          </div>
          <div className="h-9 w-24 animate-pulse rounded-full bg-white/[0.06]" />
        </div>
      </header>
      <div className="hidden border-b border-white/[0.06] md:block">
        <div className="mx-auto flex max-w-7xl gap-3 px-6 py-3">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-8 w-20 animate-pulse rounded-xl bg-white/[0.05]"
            />
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="space-y-3">
            <div className="h-3 w-28 animate-pulse rounded bg-amber-400/20" />
            <div className="h-8 w-48 animate-pulse rounded bg-white/10" />
            <div className="h-4 w-full max-w-md animate-pulse rounded bg-white/[0.06]" />
          </div>
          <FeedLoadingSkeleton />
        </div>
      </div>
    </main>
  );
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<MainLayoutFallback />}>
      <AuthenticatedMainLayout>{children}</AuthenticatedMainLayout>
    </Suspense>
  );
}

async function AuthenticatedMainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || typeof userId !== "string") {
    redirect("/login");
  }

  const [
    { data: profile, error: profileError },
    unreadResult,
    requestsResult,
    verifiedResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, full_name, avatar_url")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null),
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("addressee_id", userId)
      .eq("status", "pending"),
    supabase
      .from("apsara_verified_requests")
      .select("tier")
      .eq("user_id", userId)
      .eq("status", "approved")
      .order("reviewed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileError) throw profileError;
  if (unreadResult.error) throw unreadResult.error;
  if (requestsResult.error) throw requestsResult.error;
  if (verifiedResult.error) throw verifiedResult.error;

  const verifiedTier = isApsaraVerifiedTier(verifiedResult.data?.tier)
    ? verifiedResult.data.tier
    : null;

  const emailClaim = data?.claims?.email;
  const email = typeof emailClaim === "string" ? emailClaim : undefined;
  const username = profile?.username || "member";
  const user = {
    fullName: profile?.full_name?.trim() || "Apsara Member",
    username,
    email,
    avatarUrl: profile?.avatar_url ?? null,
    verifiedTier,
  };
  const navigation = [
    { href: "/feed", label: "Feed", Icon: Home },
    { href: "/friends", label: "Friends", Icon: Users },
    { href: "/messages", label: "Messages", Icon: MessageCircle },
    { href: "/notifications", label: "Notifications", Icon: Bell },
    { href: "/verified", label: "ApsaraVerified", Icon: BadgeCheck },
    { href: "/support", label: "Help & Support", Icon: Headset },
    { href: "/settings", label: "Settings", Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#060608] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.06),transparent_50%)]" />

      <header className="sticky top-0 z-40 border-b border-amber-500/15 bg-[#060608]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/feed">
            <ApsaraLogo />
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            {verifiedTier ? (
              <Link
                href="/verified"
                title="ApsaraVerified active"
                className="hidden items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/[0.06] px-3 py-1 text-xs font-medium text-amber-200 transition hover:border-amber-400/40 sm:inline-flex"
              >
                <ApsaraVerifiedBadge tier={verifiedTier} iconOnly />
                <span>Verified</span>
              </Link>
            ) : (
              <Link
                href="/verified"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:border-amber-400/50 hover:bg-amber-400/15"
              >
                <BadgeCheck size={14} className="text-amber-300" />
                <span>Get Verified</span>
              </Link>
            )}

            <div className="hidden h-4 w-px bg-white/10 md:block" />
            <AccountMenu
              user={user}
              unreadNotifications={unreadResult.count ?? 0}
              pendingRequests={requestsResult.count ?? 0}
            />
          </div>
        </div>
      </header>

      <nav
        aria-label="Main navigation"
        className="relative z-10 hidden border-b border-white/[0.06] bg-[#060608]/75 md:block"
      >
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-6 py-2">
          {navigation.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm text-neutral-400 transition hover:bg-white/[0.05] hover:text-amber-200"
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-10 md:pb-10">
        {children}
      </main>
      <BottomNav
        username={username}
        unreadNotifications={unreadResult.count ?? 0}
        pendingRequests={requestsResult.count ?? 0}
      />
    </div>
  );
}