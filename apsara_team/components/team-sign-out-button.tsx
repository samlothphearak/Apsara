"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function TeamSignOutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setErrorMessage("");

    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to sign out.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {errorMessage && (
        <p role="alert" className="max-w-56 text-xs text-red-300">
          {errorMessage}
        </p>
      )}
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={signingOut}
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-sm text-neutral-300 transition hover:bg-white/[0.05] disabled:opacity-50"
      >
        <LogOut size={15} />
        {signingOut ? "Signing out..." : "Sign out"}
      </button>
    </div>
  );
}
