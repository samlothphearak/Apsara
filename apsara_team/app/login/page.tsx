"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Headset, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function TeamLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      router.replace("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to sign in to the Apsara Team workspace.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#101116] shadow-[0_30px_100px_rgba(0,0,0,0.55)] md:grid-cols-[1fr_0.9fr]">
        <section className="relative hidden min-h-[34rem] flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(251,191,36,0.18),transparent_52%),linear-gradient(145deg,#191714,#0c0d12)] p-10 md:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,transparent_45%,rgba(255,255,255,0.025)_45%,transparent_46%)]"
          />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
              <Headset size={22} />
            </span>
            <div>
              <p className="text-sm font-bold tracking-wide text-white">
                APSARA
              </p>
              <p className="text-[10px] uppercase tracking-[0.22em] text-neutral-500">
                Team workspace
              </p>
            </div>
          </div>

          <div className="relative max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Customer care
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight text-white">
              Great support starts with listening.
            </h1>
            <p className="mt-4 text-sm leading-6 text-neutral-400">
              Review requests, collaborate with the team, and keep every
              customer conversation in one secure workspace.
            </p>
          </div>

          <p className="relative text-xs text-neutral-600">
            Private access for authorized Apsara team members.
          </p>
        </section>

        <section className="flex min-h-[34rem] flex-col justify-center p-6 sm:p-10">
          <div className="mb-8 md:hidden">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
              <Headset size={23} />
            </span>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Apsara Team
            </p>
          </div>

          <div className="flex items-center gap-2 text-emerald-300">
            <ShieldCheck size={17} />
            <span className="text-xs font-medium">
              Secure staff sign-in
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-semibold text-white">
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-neutral-400">
            Sign in with your Apsara staff account.
          </p>

          {errorMessage && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-3.5 text-sm text-red-200"
            >
              {errorMessage}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block space-y-2 text-sm font-medium text-neutral-200">
              Work email
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-300/50 focus:ring-4 focus:ring-amber-300/10"
                placeholder="name@apsara.example"
              />
            </label>
            <label className="block space-y-2 text-sm font-medium text-neutral-200">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-neutral-600 focus:border-amber-300/50 focus:ring-4 focus:ring-amber-300/10"
                placeholder="Enter your password"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-4 py-3.5 text-sm font-semibold text-neutral-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in to Apsara Team"}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-neutral-500">
            Need a team account?{" "}
            <Link
              href="/register"
              className="font-medium text-amber-300 hover:text-amber-200"
            >
              Register here
            </Link>
            . An administrator must approve your access before you can use the
            workspace.
          </p>
        </section>
      </div>
    </main>
  );
}
