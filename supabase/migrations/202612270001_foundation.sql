-- Fresh target only. Reconcile existing deployments before applying.
create table public.fc_simulations(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 snapshot jsonb not null check (
 (jsonb_typeof(snapshot)='object' and snapshot ?& array['start','baseScore','scenarios']
 and snapshot->>'start' ~ '^20[0-9]{2}-(0[1-9]|1[012])$'
 and jsonb_typeof(snapshot->'baseScore')='number'
 and (snapshot->>'baseScore')::integer between 300 and 850
 and jsonb_typeof(snapshot->'scenarios')='array'
 and jsonb_array_length(snapshot->'scenarios')<=32 and octet_length(snapshot::text)<=65536) is true),
 updated_at timestamptz not null default now(),
 unique(owner_id,id)
);
create index fc_history on public.fc_simulations(owner_id,updated_at desc);
create table public.fc_insights(
 owner_id uuid not null default auth.uid(),
 simulation_id uuid not null,
 kind text not null check(kind in ('generate-analysis','generate-risk-analysis','generate-action-plan')),
 content text not null check(length(content) between 1 and 4000),
 primary key(owner_id,simulation_id,kind),
 foreign key(owner_id,simulation_id) references public.fc_simulations(owner_id,id) on delete cascade
);
alter table public.fc_simulations enable row level security;
revoke all on public.fc_simulations from anon,public;
grant select,insert,update,delete on public.fc_simulations to authenticated;
create policy own_read on public.fc_simulations for select to authenticated using(owner_id=(select auth.uid()));
create policy own_add on public.fc_simulations for insert to authenticated with check(owner_id=(select auth.uid()));
create policy own_change on public.fc_simulations for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy own_remove on public.fc_simulations for delete to authenticated using(owner_id=(select auth.uid()));
alter table public.fc_insights enable row level security;
revoke all on public.fc_insights from anon,public;
grant select,insert,update,delete on public.fc_insights to authenticated;
create policy own_read on public.fc_insights for select to authenticated using(owner_id=(select auth.uid()));
create policy own_add on public.fc_insights for insert to authenticated with check(owner_id=(select auth.uid()));
create policy own_change on public.fc_insights for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy own_remove on public.fc_insights for delete to authenticated using(owner_id=(select auth.uid()));
create function public.fc_refresh() returns trigger language plpgsql set search_path='' as $$
begin
 new.updated_at=now();
 delete from public.fc_insights where owner_id=old.owner_id and simulation_id=old.id;
 return new;
end $$;
create trigger refresh_snapshot before update on public.fc_simulations for each row execute function public.fc_refresh();

-- Only the guarded function can write counters.
create table public.fc_limits(owner_id uuid primary key references auth.users(id) on delete cascade, bucket bigint not null, hits integer not null check(hits>0));
alter table public.fc_limits enable row level security;
revoke all on public.fc_limits from anon,authenticated,public;
create function public.fc_hit() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 insert into public.fc_limits as l values(auth.uid(),floor(extract(epoch from now())/60),1)
 on conflict(owner_id) do update set bucket=excluded.bucket,hits=case when l.bucket=excluded.bucket then l.hits+1 else 1 end
 returning hits into n;
 return n;
end $$;
revoke all on function public.fc_hit() from public,anon;
grant execute on function public.fc_hit() to authenticated;

-- Lock the parent while comparing the snapshot to prevent stale AI writes.
create function public.fc_record(target uuid, expected jsonb, category text, answer text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.fc_simulations where id=target and owner_id=auth.uid() and snapshot=expected for update;
 if not found then return false; end if;
 insert into public.fc_insights(simulation_id,kind,content) values(target,category,answer)
 on conflict(owner_id,simulation_id,kind) do update set content=excluded.content;
 return true;
end $$;
revoke all on function public.fc_record(uuid,jsonb,text,text) from public,anon;
grant execute on function public.fc_record(uuid,jsonb,text,text) to authenticated;
