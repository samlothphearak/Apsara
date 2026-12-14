import { NextResponse } from "next/server";
import type {
  ApsaraVerifiedRequest,
  ApsaraVerifiedStatus,
} from "@/components/verified/types";
import { createCustomerAdminClient } from "@/lib/supabase/customer-admin";
import { requireTeamStaff } from "@/lib/server/team-staff";

const requestStatuses: ApsaraVerifiedStatus[] = [
  "pending",
  "approved",
  "declined",
  "cancelled",
];

export async function GET(request: Request) {
  const auth = await requireTeamStaff();
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const requestedStatus = url.searchParams.get("status") ?? "pending";
  if (
    requestedStatus !== "all" &&
    !requestStatuses.includes(requestedStatus as ApsaraVerifiedStatus)
  ) {
    return NextResponse.json(
      { error: "Invalid ApsaraVerified request filter." },
      { status: 400 },
    );
  }

  try {
    const customer = createCustomerAdminClient();
    let query = customer
      .from("apsara_verified_requests")
      .select("id, user_id, tier, status, message, created_at, reviewed_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (requestedStatus !== "all") {
      query = query.eq("status", requestedStatus);
    }

    const { data: rows, error } = await query;
    if (error) throw error;

    const requests = (rows ?? []) as Omit<ApsaraVerifiedRequest, "requester">[];
    const userIds = Array.from(new Set(requests.map((item) => item.user_id)));
    const { data: profiles, error: profilesError } =
      userIds.length > 0
        ? await customer
            .from("profiles")
            .select("id, username, full_name, avatar_url")
            .in("id", userIds)
        : { data: [], error: null };
    if (profilesError) throw profilesError;

    const profileById = new Map(
      (profiles ?? []).map((profile) => [profile.id, profile]),
    );
    const enrichedRequests: ApsaraVerifiedRequest[] = requests.map(
      (item) => ({
        ...item,
        requester: profileById.get(item.user_id) ?? null,
      }),
    );

    return NextResponse.json({ requests: enrichedRequests });
  } catch (error) {
    console.error("Unable to load ApsaraVerified requests.", error);
    return NextResponse.json(
      {
        error:
          "Unable to load ApsaraVerified requests. Check the customer project and migration 007.",
      },
      { status: 500 },
    );
  }
}
