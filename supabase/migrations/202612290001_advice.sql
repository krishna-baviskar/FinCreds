create table public.advice_settings (
 user_id uuid primary key references auth.users on delete cascade,
 weekly boolean not null default false
);
create table public.advice_devices (
 endpoint text primary key check(length(endpoint)<=2048),
 user_id uuid not null references public.advice_settings on delete cascade,
 keys jsonb not null
);
create index advice_owner on public.advice_devices(user_id);
create table public.advice_messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.advice_settings on delete cascade,
 message text not null check(length(message) between 1 and 4000),
 created_at timestamptz not null default now(),
 seen boolean not null default false,
 event text,
 unique(user_id,event)
);
create index advice_recent on public.advice_messages(user_id,created_at desc);
alter table public.advice_settings enable row level security;
alter table public.advice_devices enable row level security;
alter table public.advice_messages enable row level security;
revoke all on public.advice_settings,public.advice_devices,public.advice_messages from public,anon,authenticated;
do $$ begin if exists(select from pg_roles where rolname='service_role') then
grant select,insert,update,delete on public.advice_settings,public.advice_devices,public.advice_messages to service_role;
end if; end $$;
