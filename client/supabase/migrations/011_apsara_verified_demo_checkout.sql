alter table public.apsara_verified_requests
  drop constraint if exists apsara_verified_requests_status_check;

alter table public.apsara_verified_requests
  add constraint apsara_verified_requests_status_check
  check (status in ('pending', 'approved', 'declined', 'cancelled'));

alter table public.apsara_verified_requests
  add column if not exists billing_mode text not null default 'legacy',
  add column if not exists billing_status text not null default 'legacy',
  add column if not exists trial_started_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists cancelled_at timestamptz;

alter table public.apsara_verified_requests
  drop constraint if exists apsara_verified_requests_billing_mode_check,
  drop constraint if exists apsara_verified_requests_billing_status_check,
  drop constraint if exists apsara_verified_requests_trial_dates_check;

alter table public.apsara_verified_requests
  add constraint apsara_verified_requests_billing_mode_check
    check (billing_mode in ('legacy', 'demo')),
  add constraint apsara_verified_requests_billing_status_check
    check (billing_status in ('legacy', 'trialing', 'cancelled')),
  add constraint apsara_verified_requests_trial_dates_check
    check (
      (trial_started_at is null and trial_ends_at is null)
      or (
        trial_started_at is not null
        and trial_ends_at is not null
        and trial_ends_at > trial_started_at
      )
    );

create or replace function public.start_apsara_verified_demo_checkout(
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
  trial_start timestamptz := now();
begin
  if current_user_id is null then
    raise exception 'Sign in to start ApsaraVerified.';
  end if;

  if requested_tier is null
    or requested_tier not in ('standard', 'plus', 'premium', 'max') then
    raise exception 'Choose a valid ApsaraVerified tier.';
  end if;

  if request_message is not null and char_length(trim(request_message)) > 500 then
    raise exception 'The request note must be 500 characters or fewer.';
  end if;

  insert into public.apsara_verified_requests (
    user_id,
    tier,
    message,
    status,
    billing_mode,
    billing_status,
    trial_started_at,
    trial_ends_at
  )
  values (
    current_user_id,
    requested_tier,
    nullif(trim(request_message), ''),
    'pending',
    'demo',
    'trialing',
    trial_start,
    trial_start + interval '1 month'
  )
  returning id into request_id;

  return request_id;
exception
  when unique_violation then
    raise exception 'You already have an active ApsaraVerified request. Cancel it before starting another trial.';
end;
$$;

revoke all on function public.start_apsara_verified_demo_checkout(text, text)
  from public, anon;
grant execute on function public.start_apsara_verified_demo_checkout(text, text)
  to authenticated;

revoke all on function public.request_apsara_verified(text, text)
  from public, anon, authenticated;

create or replace function public.cancel_apsara_verified_request(
  target_request_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Sign in to cancel ApsaraVerified.';
  end if;

  update public.apsara_verified_requests
  set
    status = 'cancelled',
    billing_status = case
      when billing_status = 'trialing' then 'cancelled'
      else billing_status
    end,
    cancelled_at = now()
  where id = target_request_id
    and user_id = current_user_id
    and status in ('pending', 'approved');

  return found;
end;
$$;

revoke all on function public.cancel_apsara_verified_request(uuid)
  from public, anon;
grant execute on function public.cancel_apsara_verified_request(uuid)
  to authenticated;
