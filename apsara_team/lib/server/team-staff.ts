import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export function isTeamStaff(user: User) {
  const role = user.app_metadata?.apsara_role;
  return role === "support" || role === "admin";
}

export async function requireTeamStaff(): Promise<
  { user: User; response?: never } | { user?: never; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Could not verify the Apsara Team session.", error);
    return {
      response: NextResponse.json(
        { error: "Could not verify your staff session." },
        { status: 500 },
      ),
    };
  }

  if (!user) {
    return {
      response: NextResponse.json(
        { error: "Sign in to access the support workspace." },
        { status: 401 },
      ),
    };
  }

  if (!isTeamStaff(user)) {
    return {
      response: NextResponse.json(
        { error: "Your account is awaiting Apsara Team approval." },
        { status: 403 },
      ),
    };
  }

  return { user };
}
