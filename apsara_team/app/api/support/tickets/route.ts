import { NextResponse } from "next/server";
import type { SupportTicket } from "@/components/support/types";
import { createCustomerAdminClient } from "@/lib/supabase/customer-admin";
import { requireTeamStaff } from "@/lib/server/team-staff";

export async function GET() {
  const auth = await requireTeamStaff();
  if (auth.response) return auth.response;

  try {
    const customer = createCustomerAdminClient();
    const { data: ticketRows, error: ticketError } = await customer
      .from("support_tickets")
      .select(
        "id, requester_id, subject, category, status, priority, assigned_to, created_at, updated_at",
      )
      .order("updated_at", { ascending: false });

    if (ticketError) throw ticketError;

    const rows = (ticketRows ?? []) as Omit<
      SupportTicket,
      "requester" | "assignee"
    >[];
    const profileIds = Array.from(
      new Set(
        rows.flatMap((ticket) =>
          ticket.assigned_to
            ? [ticket.requester_id, ticket.assigned_to]
            : [ticket.requester_id],
        ),
      ),
    );
    const { data: profiles, error: profilesError } =
      profileIds.length > 0
        ? await customer
            .from("profiles")
            .select("id, username, full_name, avatar_url")
            .in("id", profileIds)
        : { data: [], error: null };
    if (profilesError) throw profilesError;

    const profileById = new Map(
      (profiles ?? []).map((profile) => [profile.id, profile]),
    );
    const tickets: SupportTicket[] = rows.map((ticket) => ({
      ...ticket,
      requester: profileById.get(ticket.requester_id) ?? null,
      assignee: ticket.assigned_to
        ? (profileById.get(ticket.assigned_to) ?? {
            username: "",
            full_name: "Apsara Team member",
            avatar_url: null,
          })
        : null,
    }));

    return NextResponse.json({ tickets });
  } catch (error) {
    console.error("Unable to load Apsara support tickets.", error);
    return NextResponse.json(
      { error: "Unable to load support tickets. Check the customer-project bridge configuration." },
      { status: 500 },
    );
  }
}
