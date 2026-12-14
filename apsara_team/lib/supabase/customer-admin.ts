import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createCustomerAdminClient() {
  const url = process.env.CUSTOMER_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.CUSTOMER_SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Set CUSTOMER_SUPABASE_URL and CUSTOMER_SUPABASE_SERVICE_ROLE_KEY in apsara_team/.env.local.",
    );
  }

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
