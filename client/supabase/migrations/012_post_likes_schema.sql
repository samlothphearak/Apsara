create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "View likes" on public.post_likes;
drop policy if exists "View likes on visible posts" on public.post_likes;
create policy "View likes on visible posts"
on public.post_likes for select to authenticated
using (exists (select 1 from public.posts p where p.id = post_id));

drop policy if exists "Like as yourself" on public.post_likes;
drop policy if exists "Like visible posts as yourself" on public.post_likes;
create policy "Like visible posts as yourself"
on public.post_likes for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post_id)
);

drop policy if exists "Remove your own likes" on public.post_likes;
create policy "Remove your own likes"
on public.post_likes for delete to authenticated
using (user_id = (select auth.uid()));

grant select, insert, delete on public.post_likes to authenticated;

notify pgrst, 'reload schema';
