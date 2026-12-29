create table public.fc_engagement (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 profile jsonb not null check (jsonb_typeof(profile) = 'object' and octet_length(profile::text) <= 16384)
);
alter table public.fc_engagement enable row level security;
revoke all on public.fc_engagement from public, anon, authenticated;
grant select, insert, update, delete on public.fc_engagement to authenticated;
create policy own_engagement on public.fc_engagement for all to authenticated
using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
