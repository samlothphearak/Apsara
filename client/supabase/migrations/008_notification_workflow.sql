create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  friend_requests boolean not null default true,
  post_activity boolean not null default true,
  direct_messages boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

drop policy if exists "Users can view their notification preferences"
  on public.notification_preferences;
create policy "Users can view their notification preferences"
on public.notification_preferences for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can create their notification preferences"
  on public.notification_preferences;
create policy "Users can create their notification preferences"
on public.notification_preferences for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their notification preferences"
  on public.notification_preferences;
create policy "Users can update their notification preferences"
on public.notification_preferences for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

revoke all on public.notification_preferences from anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;

create or replace function public.set_notification_preferences_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notification_preferences_set_updated_at
  on public.notification_preferences;
create trigger notification_preferences_set_updated_at
before update on public.notification_preferences
for each row execute function public.set_notification_preferences_updated_at();

create or replace function public.create_social_notification(
  recipient_user_id uuid,
  actor_user_id uuid,
  notification_type text,
  related_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  should_notify boolean := true;
begin
  if recipient_user_id is null
    or actor_user_id is null
    or recipient_user_id = actor_user_id then
    return;
  end if;

  if notification_type in ('friend_request', 'friend_accepted', 'follow') then
    select coalesce(
      (select preference.friend_requests
       from public.notification_preferences as preference
       where preference.user_id = recipient_user_id),
      true
    ) into should_notify;
  elsif notification_type in ('post_like', 'post_comment') then
    select coalesce(
      (select preference.post_activity
       from public.notification_preferences as preference
       where preference.user_id = recipient_user_id),
      true
    ) into should_notify;
  elsif notification_type = 'message' then
    select coalesce(
      (select preference.direct_messages
       from public.notification_preferences as preference
       where preference.user_id = recipient_user_id),
      true
    ) into should_notify;
  end if;

  if should_notify then
    insert into public.notifications (recipient_id, actor_id, type, entity_id)
    values (recipient_user_id, actor_user_id, notification_type, related_entity_id);
  end if;
end;
$$;

revoke all on function public.create_social_notification(uuid, uuid, text, uuid)
  from public, authenticated;

revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;

notify pgrst, 'reload schema';
