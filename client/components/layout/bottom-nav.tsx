"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Home,
  MessageCircle,
  UserRound,
  Users,
} from "lucide-react";

type BottomNavProps = {
  username: string;
  avatarUrl?: string | null;
  pendingRequests?: number;
  unreadMessages?: number;
  unreadNotifications?: number;
};

export default function BottomNav({
  username,
  avatarUrl,
  pendingRequests = 0,
  unreadMessages = 0,
  unreadNotifications = 0,
}: BottomNavProps) {
  const pathname = usePathname();
  const profileHref = `/profile/${encodeURIComponent(username)}`;

  const items = [
    {
      href: "/feed",
      label: "Home",
      Icon: Home,
      badge: 0,
      isActive: pathname === "/feed",
    },
    {
      href: "/friends",
      label: "Friends",
      Icon: Users,
      badge: pendingRequests,
      isActive: pathname === "/friends" || pathname.startsWith("/friends/"),
    },
    {
      href: "/messages",
      label: "Messages",
      Icon: MessageCircle,
      badge: unreadMessages,
      isActive: pathname === "/messages" || pathname.startsWith("/messages/"),
    },
    {
      href: "/notifications",
      label: "Alerts",
      Icon: Bell,
      badge: unreadNotifications,
      isActive: pathname === "/notifications",
    },
    {
      href: profileHref,
      label: "Profile",
      Icon: UserRound,
      badge: 0,
      isActive:
        pathname === profileHref ||
        pathname.toLowerCase() === profileHref.toLowerCase(),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-500/15 bg-[#09090c]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_32px_rgba(0,0,0,0.55)] backdrop-blur-xl md:hidden"
    >
      {/* Subtle Khmer gold top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/55 to-transparent"
      />

      <div className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {items.map(({ href, label, Icon, badge, isActive }) => (
          <Link
            key={label}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex min-w-0 flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
              isActive
                ? "text-amber-300"
                : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {/* Active top pill bar (Facebook mobile tab indicator) */}
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 shadow-[0_2px_10px_rgba(251,191,36,0.65)]"
              />
            )}

            <span className="relative flex h-7 w-7 items-center justify-center">
              {label === "Profile" && avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt=""
                  width={22}
                  height={22}
                  unoptimized
                  className={`h-[22px] w-[22px] rounded-full object-cover transition ${
                    isActive
                      ? "ring-2 ring-amber-300"
                      : "ring-1 ring-white/25 group-hover:ring-white/50"
                  }`}
                />
              ) : (
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.4 : 1.8}
                  aria-hidden="true"
                />
              )}

              {badge > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-none text-neutral-950 ring-2 ring-[#09090c]">
                  {badge > 9 ? "9+" : badge}
                </span>
              )}
            </span>

            <span
              className={`max-w-full truncate px-1 text-[10px] leading-none ${
                isActive ? "font-semibold text-amber-300" : "font-medium"
              }`}
            >
              {label}
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}