import type { ReactNode } from "react";
import TeamHeader from "@/components/team-header";
import TeamSidebar from "@/components/team-sidebar";

export default function TeamWorkspaceShell({
  children,
  staffEmail,
  staffRole,
}: {
  children: ReactNode;
  staffEmail: string;
  staffRole: string;
}) {
  return (
    <div className="min-h-screen xl:flex">
      <TeamSidebar />
      <div className="min-w-0 flex-1">
        <TeamHeader staffEmail={staffEmail} staffRole={staffRole} />
        <main className="px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
