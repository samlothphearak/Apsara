import { NextResponse } from "next/server";
import { createCustomerAdminClient } from "@/lib/supabase/customer-admin";
import { requireTeamStaff } from "@/lib/server/team-staff";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reviewDecisions = ["approved", "declined"] as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ requestId: string }> },
) {
  const auth = await requireTeamStaff();
  if (auth.response) return auth.response;

  const { requestId } = await params;
  if (!uuidPattern.test(requestId)) {
    return NextResponse.json(
      { error: "Invalid ApsaraVerified request ID." },
      { status: 400 },
    );
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json(
      { error: "Invalid review decision." },
      { status: 400 },
    );
  }

  const status = (input as Record<string, unknown>).status;
  if (
    typeof status !== "string" ||
    !reviewDecisions.includes(status as (typeof reviewDecisions)[number])
  ) {
    return NextResponse.json(
      { error: "Choose approve or decline." },
      { status: 400 },
    );
  }

  try {
    const customer = createCustomerAdminClient();
    const { data, error } = await customer
      .from("apsara_verified_requests")
      .update({
        status,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", requestId)
      .eq("status", "pending")
      .select("id, status, reviewed_at")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { error: "This request was already reviewed or no longer exists." },
        { status: 409 },
      );
    }

    return NextResponse.json({ request: data });
  } catch (error) {
    console.error("Unable to review ApsaraVerified request.", error);
    return NextResponse.json(
      { error: "Unable to save the ApsaraVerified review." },
      { status: 500 },
    );
  }
}
