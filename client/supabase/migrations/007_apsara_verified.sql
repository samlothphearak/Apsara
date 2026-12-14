create table if not exists public.apsara_verified_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier text not null check (tier in ('standard', 'plus', 'premium', 'max')),
  message text check (message is null or char_length(message) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create unique index if not exists apsara_verified_one_active_request_per_user
  on public.apsara_verified_requests(user_id)
  where status in ('pending', 'approved');

alter table public.apsara_verified_requests enable row level security;

drop policy if exists "Users can view their ApsaraVerified requests"
  on public.apsara_verified_requests;
create policy "Users can view their ApsaraVerified requests"
on public.apsara_verified_requests for select to authenticated
using (user_id = (select auth.uid()));

grant select on public.apsara_verified_requests to authenticated;
revoke insert, update, delete on public.apsara_verified_requests
  from anon, authenticated;

create or replace function public.request_apsara_verified(
  requested_tier text,
  request_message text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  request_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in to request ApsaraVerified.';
  end if;

  if requested_tier is null
    or requested_tier not in ('standard', 'plus', 'premium', 'max') then
    raise exception 'Choose a valid ApsaraVerified tier.';
  end if;

  if request_message is not null and char_length(request_message) > 500 then
    raise exception 'The request note must be 500 characters or fewer.';
  end if;

  insert into public.apsara_verified_requests (user_id, tier, message)
  values (current_user_id, requested_tier, nullif(trim(request_message), ''))
  returning id into request_id;

  return request_id;
exception
  when unique_violation then
    raise exception 'You already have a pending or approved ApsaraVerified tier.';
end;
$$;

revoke all on function public.request_apsara_verified(text, text)
  from public, anon;
grant execute on function public.request_apsara_verified(text, text)
  to authenticated;

create or replace function public.get_apsara_verified_tier(target_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select request.tier
  from public.apsara_verified_requests as request
  where auth.uid() is not null
    and request.user_id = target_user_id
    and request.status = 'approved'
  limit 1;
$$;

revoke all on function public.get_apsara_verified_tier(uuid)
  from public, anon;
grant execute on function public.get_apsara_verified_tier(uuid)
  to authenticated;
