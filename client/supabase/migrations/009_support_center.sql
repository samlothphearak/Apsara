create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (char_length(subject) between 5 and 120),
  category text not null
    check (category in ('account', 'friends', 'posts', 'privacy', 'billing', 'other')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'waiting_on_user', 'resolved', 'closed')),
  priority text not null default 'normal'
    check (priority in ('normal', 'high', 'urgent')),
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists support_tickets_requester_updated_idx
  on public.support_tickets(requester_id, updated_at desc);
create index if not exists support_tickets_status_updated_idx
  on public.support_tickets(status, updated_at desc);
create index if not exists support_messages_ticket_created_idx
  on public.support_messages(ticket_id, created_at);

create or replace function public.is_apsara_support_staff()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'apsara_role' in ('support', 'admin'),
    false
  );
$$;

revoke all on function public.is_apsara_support_staff() from public, anon;
grant execute on function public.is_apsara_support_staff() to authenticated;

create or replace function public.create_support_ticket(
  ticket_subject text,
  ticket_category text,
  initial_message text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  new_ticket_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in to contact Apsara Support.';
  end if;

  if ticket_subject is null
    or char_length(trim(ticket_subject)) not between 5 and 120 then
    raise exception 'The subject must be between 5 and 120 characters.';
  end if;

  if ticket_category is null
    or ticket_category not in ('account', 'friends', 'posts', 'privacy', 'billing', 'other') then
    raise exception 'Choose a valid support category.';
  end if;

  if initial_message is null
    or char_length(trim(initial_message)) not between 1 and 4000 then
    raise exception 'Describe your issue in 1 to 4,000 characters.';
  end if;

  insert into public.support_tickets (requester_id, subject, category)
  values (current_user_id, trim(ticket_subject), ticket_category)
  returning id into new_ticket_id;

  insert into public.support_messages (ticket_id, sender_id, body)
  values (new_ticket_id, current_user_id, trim(initial_message));

  return new_ticket_id;
end;
$$;

revoke all on function public.create_support_ticket(text, text, text)
  from public, anon;
grant execute on function public.create_support_ticket(text, text, text)
  to authenticated;

create or replace function public.update_support_ticket_after_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ticket_owner_id uuid;
  is_staff_reply boolean := public.is_apsara_support_staff();
begin
  update public.support_tickets
  set updated_at = now(),
      status = case
        when is_staff_reply then 'waiting_on_user'
        when status in ('waiting_on_user', 'resolved', 'closed') then 'open'
        else status
      end
  where id = new.ticket_id
  returning requester_id into ticket_owner_id;

  if is_staff_reply then
    perform public.create_social_notification(
      ticket_owner_id,
      new.sender_id,
      'support_reply',
      new.ticket_id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists support_messages_update_ticket
  on public.support_messages;
create trigger support_messages_update_ticket
after insert on public.support_messages
for each row execute function public.update_support_ticket_after_message();

drop trigger if exists support_tickets_set_updated_at
  on public.support_tickets;
create trigger support_tickets_set_updated_at
before update on public.support_tickets
for each row execute function public.set_updated_at();

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "Ticket owners and support staff can view tickets"
  on public.support_tickets;
create policy "Ticket owners and support staff can view tickets"
on public.support_tickets for select to authenticated
using (
  requester_id = (select auth.uid())
  or (select public.is_apsara_support_staff())
);

drop policy if exists "Support staff can update tickets"
  on public.support_tickets;
create policy "Support staff can update tickets"
on public.support_tickets for update to authenticated
using ((select public.is_apsara_support_staff()))
with check ((select public.is_apsara_support_staff()));

drop policy if exists "Ticket participants can view messages"
  on public.support_messages;
create policy "Ticket participants can view messages"
on public.support_messages for select to authenticated
using (
  exists (
    select 1
    from public.support_tickets as ticket
    where ticket.id = support_messages.ticket_id
      and (
        ticket.requester_id = (select auth.uid())
        or (select public.is_apsara_support_staff())
      )
  )
);

drop policy if exists "Ticket participants can reply"
  on public.support_messages;
create policy "Ticket participants can reply"
on public.support_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.support_tickets as ticket
    where ticket.id = support_messages.ticket_id
      and (
        ticket.requester_id = (select auth.uid())
        or (select public.is_apsara_support_staff())
      )
  )
);

revoke all on public.support_tickets from anon, authenticated;
revoke all on public.support_messages from anon, authenticated;
grant select, update on public.support_tickets to authenticated;
grant select, insert on public.support_messages to authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'support_tickets'
    ) then
      execute 'alter publication supabase_realtime add table public.support_tickets';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'support_messages'
    ) then
      execute 'alter publication supabase_realtime add table public.support_messages';
    end if;
  end if;
end;
$$;
