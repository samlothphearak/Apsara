alter table public.support_messages
  add column if not exists sender_type text not null default 'customer',
  add column if not exists sender_name text;

alter table public.support_messages
  drop constraint if exists support_messages_sender_id_fkey;

alter table public.support_tickets
  drop constraint if exists support_tickets_assigned_to_fkey;

alter table public.support_messages
  drop constraint if exists support_messages_sender_type_check;
alter table public.support_messages
  add constraint support_messages_sender_type_check
  check (sender_type in ('customer', 'staff'));

drop policy if exists "Ticket participants can reply"
  on public.support_messages;
create policy "Ticket participants can reply"
on public.support_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and sender_type = 'customer'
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
    or (actor_user_id is null and notification_type <> 'support_reply')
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

create or replace function public.update_support_ticket_after_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ticket_owner_id uuid;
  is_staff_reply boolean :=
    new.sender_type = 'staff' or public.is_apsara_support_staff();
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
      case when new.sender_type = 'staff' then null else new.sender_id end,
      'support_reply',
      new.ticket_id
    );
  end if;

  return new;
end;
$$;
