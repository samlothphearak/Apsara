import { connection } from "next/server";
import { redirect } from "next/navigation";
import TeamDashboard from "@/components/team-dashboard";
import { createClient } from "@/lib/supabase/server";

export default async function SupportInboxPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user) redirect("/login");

  return <TeamDashboard userId={user.id} />;
}
