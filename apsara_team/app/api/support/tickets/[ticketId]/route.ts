import { NextResponse } from "next/server";
import type {
  SupportStatus,
  SupportTicket,
} from "@/components/support/types";
import { createCustomerAdminClient } from "@/lib/supabase/customer-admin";
import { requireTeamStaff } from "@/lib/server/team-staff";

const ticketStatuses: SupportStatus[] = [
  "open",
  "in_progress",
  "waiting_on_user",
  "resolved",
  "closed",
];
const ticketPriorities: SupportTicket["priority"][] = [
  "normal",
  "high",
  "urgent",
];
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  const auth = await requireTeamStaff();
  if (auth.response) return auth.response;

  const { ticketId } = await params;
  if (!uuidPattern.test(ticketId)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return NextResponse.json({ error: "Invalid ticket update." }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const changes: {
    status?: SupportStatus;
    priority?: SupportTicket["priority"];
    assigned_to?: string | null;
  } = {};

  if (Object.hasOwn(body, "status")) {
    if (
      typeof body.status !== "string" ||
      !ticketStatuses.includes(body.status as SupportStatus)
    ) {
      return NextResponse.json({ error: "Invalid ticket status." }, { status: 400 });
    }
    changes.status = body.status as SupportStatus;
  }

  if (Object.hasOwn(body, "priority")) {
    if (
      typeof body.priority !== "string" ||
      !ticketPriorities.includes(body.priority as SupportTicket["priority"])
    ) {
      return NextResponse.json({ error: "Invalid ticket priority." }, { status: 400 });
    }
    changes.priority = body.priority as SupportTicket["priority"];
  }

  if (Object.hasOwn(body, "assigned_to")) {
    if (body.assigned_to !== null && body.assigned_to !== auth.user.id) {
      return NextResponse.json(
        { error: "Tickets can only be assigned to you or left unassigned." },
        { status: 400 },
      );
    }
    changes.assigned_to = body.assigned_to;
  }

  if (Object.keys(changes).length === 0) {
    return NextResponse.json({ error: "No ticket changes provided." }, { status: 400 });
  }

  try {
    const customer = createCustomerAdminClient();
    const { data, error } = await customer
      .from("support_tickets")
      .update(changes)
      .eq("id", ticketId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { error: "This ticket is no longer available." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ticketId: data.id });
  } catch (error) {
    console.error("Unable to update Apsara support ticket.", error);
    return NextResponse.json(
      { error: "Unable to update this ticket." },
      { status: 500 },
    );
  }
}
