# Apsara Team

The standalone staff workspace for handling Apsara customer-support tickets.
It uses a separate Supabase project for team accounts and connects to the
customer app's Supabase project through server-only API routes.

## Requirements

- Node.js and npm
- A Supabase project for Apsara Team authentication
- The customer app's Supabase project, with migrations 007, 009, and 010 applied:
  [`../client/supabase/migrations/007_apsara_verified.sql`](../client/supabase/migrations/007_apsara_verified.sql)
  [`../client/supabase/migrations/009_support_center.sql`](../client/supabase/migrations/009_support_center.sql)
  [`../client/supabase/migrations/010_support_staff_bridge.sql`](../client/supabase/migrations/010_support_staff_bridge.sql)

## Local setup

Set these values in `apsara_team/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-team-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-team-project-publishable-key
CUSTOMER_SUPABASE_URL=https://your-customer-project.supabase.co
CUSTOMER_SUPABASE_SERVICE_ROLE_KEY=your-customer-project-service-role-key
```

The first two settings belong to the Team project. The customer URL and service
role key belong to the customer project. The service role key is required for
the server-side ticket bridge; never prefix it with `NEXT_PUBLIC_` or expose it
in browser code. The bridge verifies the signed-in Team account and its trusted
staff role before every ticket operation.

Run the app on port 3001:

```powershell
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001). Team accounts are
registered in the Team Supabase project, separately from customer accounts.
Enable email/password sign-up there and allow
`http://localhost:3001/auth/callback` in its Auth redirect URL list.

After approval, `/dashboard` shows ticket activity and recent requests, while
`/dashboard/support` opens the full ticket inbox. Review customer badge
applications at `/dashboard/verified`; approvals update the request in the
customer project and activate the badge on the customer's profile. Ticket and
verification data refresh periodically because authentication and customer
records live in separate Supabase projects.

New registrations do not receive staff access automatically. An administrator
must approve each account in the Team Supabase project:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('apsara_role', 'support')
where email = 'support-agent@example.com';
```

Use `admin` instead of `support` for an administrator. This must be run in the
Team project's SQL Editor, not the customer project's. The staff member must
sign out and back in after approval. Never grant this role through
`user_metadata`, which users can edit themselves.

The customer database holds tickets and profiles; the Team API uses the
customer project's server-only service role key after verifying the Team
session and `app_metadata` role. Migration 010 stores cross-project staff
message identities and allows staff replies to trigger customer notifications.
The dashboard refreshes ticket data every 15 seconds because the two projects
cannot share a direct Realtime subscription.

Configure the same four environment variables in the Team app's production
deployment settings. Do not copy the service role key into the customer
browser app or commit it to source control.

## Run and validate

```powershell
npm run lint
npm run build
```
