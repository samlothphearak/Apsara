"use client";

import { Search, X } from "lucide-react";
import type { FriendsTab } from "./types";

type FriendsToolbarProps = {
  activeTab: FriendsTab;
  onTabChange: (tab: FriendsTab) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  counts: {
    incoming: number;
    outgoing: number;
    friends: number;
  };
};

export function FriendsToolbar({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  counts,
}: FriendsToolbarProps) {
  const totalCount = counts.incoming + counts.outgoing + counts.friends;

  const tabs: {
    id: FriendsTab;
    label: string;
    count?: number;
    highlight?: boolean;
  }[] = [
    { id: "all", label: "All", count: totalCount },
    {
      id: "incoming",
      label: "Requests",
      count: counts.incoming,
      highlight: counts.incoming > 0,
    },
    { id: "outgoing", label: "Sent", count: counts.outgoing },
    { id: "friends", label: "Your Friends", count: counts.friends },
    { id: "discover", label: "Find People" },
  ];

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={
            activeTab === "discover"
              ? "Search people by name or @username..."
              : "Search friends or requests by name or @username..."
          }
          aria-label="Search connections"
          className="min-h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pl-11 pr-10 text-base text-white outline-none transition placeholder:text-neutral-500 focus:border-amber-400/45 focus:bg-white/[0.06] sm:text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Facebook-style Pill Tabs */}
      <div
        role="tablist"
        aria-label="Filter connections"
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-amber-400 text-neutral-950 shadow-[0_4px_16px_rgba(251,191,36,0.3)]"
                  : "border border-white/10 bg-white/[0.04] text-neutral-300 hover:bg-white/[0.08]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active
                      ? "bg-neutral-950/15 text-neutral-950"
                      : tab.highlight
                        ? "bg-amber-400/20 text-amber-300"
                        : "bg-white/10 text-neutral-400"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
