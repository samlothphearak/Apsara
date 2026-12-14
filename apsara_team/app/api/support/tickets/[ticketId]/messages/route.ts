import { NextResponse } from "next/server";
import type { SupportMessage } from "@/components/support/types";
import { createCustomerAdminClient } from "@/lib/supabase/customer-admin";
import { requireTeamStaff } from "@/lib/server/team-staff";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findTicket(
  customer: ReturnType<typeof createCustomerAdminClient>,
  ticketId: string,
) {
  const { data, error } = await customer
    .from("support_tickets")
    .select("id")
    .eq("id", ticketId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  const auth = await requireTeamStaff();
  if (auth.response) return auth.response;

  const { ticketId } = await params;
  if (!uuidPattern.test(ticketId)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  try {
    const customer = createCustomerAdminClient();
    const ticket = await findTicket(customer, ticketId);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const { data: rows, error } = await customer
      .from("support_messages")
      .select(
        "id, ticket_id, sender_id, sender_type, sender_name, body, created_at",
      )
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });
    if (error) throw error;

    const messages = (rows ?? []) as SupportMessage[];
    const customerSenderIds = Array.from(
      new Set(
        messages
          .filter((message) => message.sender_type === "customer")
          .map((message) => message.sender_id),
      ),
    );
    const { data: profiles, error: profilesError } =
      customerSenderIds.length > 0
        ? await customer
            .from("profiles")
            .select("id, username, full_name")
            .in("id", customerSenderIds)
        : { data: [], error: null };
    if (profilesError) throw profilesError;

    const profileById = new Map(
      (profiles ?? []).map((profile) => [profile.id, profile]),
    );
    return NextResponse.json({
      messages: messages.map((message) => ({
        ...message,
        sender:
          message.sender_type === "customer"
            ? (profileById.get(message.sender_id) ?? null)
            : null,
      })),
    });
  } catch (error) {
    console.error("Unable to load Apsara support conversation.", error);
    return NextResponse.json(
      { error: "Unable to load this conversation." },
      { status: 500 },
    );
  }
}

export async function POST(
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
    return NextResponse.json({ error: "Invalid reply." }, { status: 400 });
  }

  const body = (input as Record<string, unknown>).body;
  if (typeof body !== "string" || body.trim().length < 1 || body.trim().length > 4000) {
    return NextResponse.json(
      { error: "A reply must be between 1 and 4,000 characters." },
      { status: 400 },
    );
  }

  try {
    const customer = createCustomerAdminClient();
    const ticket = await findTicket(customer, ticketId);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const metadataName = auth.user.user_metadata?.full_name;
    const senderName =
      (typeof metadataName === "string" && metadataName.trim()) ||
      auth.user.email ||
      "Apsara Support";
    const { error } = await customer.from("support_messages").insert({
      ticket_id: ticketId,
      sender_id: auth.user.id,
      sender_type: "staff",
      sender_name: senderName,
      body: body.trim(),
    });
    if (error) throw error;

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Unable to send Apsara support reply.", error);
    return NextResponse.json(
      { error: "Unable to send your reply." },
      { status: 500 },
    );
  }
}
