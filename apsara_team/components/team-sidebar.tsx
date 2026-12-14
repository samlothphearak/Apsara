"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeCheck,
  Headset,
  LayoutDashboard,
  LifeBuoy,
} from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/support", label: "Support inbox", icon: LifeBuoy },
  { href: "/dashboard/verified", label: "ApsaraVerified", icon: BadgeCheck },
];

export default function TeamSidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-white/[0.08] bg-[#0c0d12] px-4 py-4 xl:sticky xl:top-0 xl:h-screen xl:w-64 xl:shrink-0 xl:border-b-0 xl:border-r xl:px-5 xl:py-7">
      <Link href="/dashboard" className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
          <Headset size={21} />
        </span>
        <span>
          <span className="block text-sm font-bold tracking-wide text-white">
            APSARA
          </span>
          <span className="mt-0.5 block text-[10px] uppercase tracking-[0.2em] text-neutral-500">
            Team workspace
          </span>
        </span>
      </Link>

      <nav
        aria-label="Team navigation"
        className="mt-5 flex gap-2 overflow-x-auto pb-1 xl:mt-10 xl:flex-col xl:overflow-visible"
      >
        {navigation.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                active
                  ? "bg-amber-300/10 text-amber-200"
                  : "text-neutral-400 hover:bg-white/[0.045] hover:text-white"
              }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-7 hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 xl:block">
        <p className="text-xs font-semibold text-neutral-300">
          Customer support
        </p>
        <p className="mt-1.5 text-xs leading-5 text-neutral-500">
          Handle customer conversations securely from one inbox.
        </p>
      </div>

      <p className="mt-auto hidden pt-8 text-[11px] leading-5 text-neutral-600 xl:block">
        Private workspace for authorized Apsara team members.
      </p>
    </aside>
  );
}
