"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, Headset } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function TeamRegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;

      if (data.session) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) throw signOutError;
      }

      setSuccessMessage(
        "Your team account was created. Verify your email if requested, then ask an Apsara administrator to approve your staff access before signing in.",
      );
      setPassword("");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create your Apsara Team account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <section className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-[#101116] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.55)] sm:p-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200">
          <Headset size={23} />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
          Apsara Team
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-white">
          Create a team account
        </h1>
        <p className="mt-2 text-sm leading-6 text-neutral-400">
          Registration creates an account only. An administrator must approve
          staff access separately.
        </p>

        {errorMessage && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-400/20 bg-red-400/5 p-3.5 text-sm text-red-200"
          >
            {errorMessage}
          </p>
        )}
        {successMessage && (
          <p
            role="status"
            className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3.5 text-sm leading-6 text-emerald-200"
          >
            {successMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block space-y-2 text-sm font-medium text-neutral-200">
            Full name
            <input
              type="text"
              required
              maxLength={100}
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-sm text-white outline-none transition focus:border-amber-300/50 focus:ring-4 focus:ring-amber-300/10"
              placeholder="Your name"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-neutral-200">
            Work email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-sm text-white outline-none transition focus:border-amber-300/50 focus:ring-4 focus:ring-amber-300/10"
              placeholder="name@apsara.example"
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-neutral-200">
            Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/25 px-4 py-3.5 text-sm text-white outline-none transition focus:border-amber-300/50 focus:ring-4 focus:ring-amber-300/10"
              placeholder="At least 8 characters"
            />
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 px-4 py-3.5 text-sm font-semibold text-neutral-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Register team account"}
            {!submitting && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-500">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-medium text-amber-300 hover:text-amber-200"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
