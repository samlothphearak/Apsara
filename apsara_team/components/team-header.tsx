import { ShieldCheck } from "lucide-react";
import TeamSignOutButton from "@/components/team-sign-out-button";

export default function TeamHeader({
  staffEmail,
  staffRole,
}: {
  staffEmail: string;
  staffRole: string;
}) {
  return (
    <header className="sticky top-0 z-10 flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#08090d]/90 px-4 py-3 backdrop-blur-xl sm:px-7 lg:px-10">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">
          Internal workspace
        </p>
        <p className="mt-1 truncate text-sm font-medium text-neutral-200">
          {staffEmail}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-300/[0.06] px-2.5 py-1.5 text-[11px] font-medium capitalize text-emerald-200 sm:inline-flex">
          <ShieldCheck size={13} />
          {staffRole}
        </span>
        <TeamSignOutButton />
      </div>
    </header>
  );
}
