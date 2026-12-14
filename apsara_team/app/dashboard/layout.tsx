import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import TeamSignOutButton from "@/components/team-sign-out-button";
import TeamWorkspaceShell from "@/components/team-workspace-shell";
import { isTeamStaff } from "@/lib/server/team-staff";
import { createClient } from "@/lib/supabase/server";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center px-4 py-12">
          <p className="text-sm text-neutral-400">
            Loading the secure Apsara Team workspace...
          </p>
        </main>
      }
    >
      <AuthorizedDashboard>{children}</AuthorizedDashboard>
    </Suspense>
  );
}

async function AuthorizedDashboard({ children }: { children: ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user) redirect("/login");

  if (!isTeamStaff(user)) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.035] p-8 text-center shadow-2xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
            <ShieldCheck size={26} />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
            Approval pending
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            Apsara Team access only
          </h1>
          <p className="mt-3 text-sm leading-6 text-neutral-400">
            This account is signed in, but it has not been approved for Apsara
            Team access yet. Ask an Apsara administrator to grant access.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <TeamSignOutButton />
            <Link
              href="/login"
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:bg-white/[0.06]"
            >
              Return to sign-in
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const role =
    user.app_metadata?.apsara_role === "admin" ? "admin" : "support";
  return (
    <TeamWorkspaceShell
      staffEmail={user.email ?? "Apsara staff"}
      staffRole={role}
    >
      {children}
    </TeamWorkspaceShell>
  );
}
