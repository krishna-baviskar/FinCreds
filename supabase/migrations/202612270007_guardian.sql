-- Owner reads. Only a trusted server can commit a validated aggregate.
create table public.guardian_books(
 user_id uuid not null references auth.users on delete cascade,
 report_id uuid not null, revision integer not null check(revision between 1 and 500),
 state jsonb not null check(octet_length(state::text)<=8388608),
 primary key(user_id,report_id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade
);
create table public.guardian_events(
 user_id uuid not null,report_id uuid not null,request_id uuid not null,revision int not null,
 entries jsonb not null,created_at timestamptz not null default now(),
 primary key(user_id,request_id),unique(user_id,report_id,revision),
 foreign key(user_id,report_id) references public.guardian_books on delete cascade
);
create table public.guardian_jobs(
 user_id uuid not null,report_id uuid not null,job_key text not null,
 scheduled timestamptz not null,available timestamptz not null,expires timestamptz not null,
 history jsonb not null default '[]',status text not null default 'scheduled' check(status in ('scheduled','processing','delivered','failed','expired','cancelled')),
 attempts int not null default 0 check(attempts between 0 and 4),lease uuid,delivered timestamptz,
 primary key(user_id,job_key),foreign key(user_id,report_id) references public.guardian_books on delete cascade
);
create index guardian_queue on public.guardian_jobs(available) where status in ('scheduled','processing');
create index guardian_owner_jobs on public.guardian_jobs(user_id,report_id);
alter table public.guardian_books enable row level security;
alter table public.guardian_events enable row level security;
alter table public.guardian_jobs enable row level security;
revoke all on public.guardian_books,public.guardian_events,public.guardian_jobs from public,anon,authenticated;
grant select on public.guardian_books,public.guardian_events,public.guardian_jobs to authenticated;
create policy owner_read on public.guardian_books for select to authenticated using(user_id=(select auth.uid()));
create policy owner_read on public.guardian_events for select to authenticated using(user_id=(select auth.uid()));
create policy owner_read on public.guardian_jobs for select to authenticated using(user_id=(select auth.uid()));

create function public.fc_guardian_commit(u uuid,r uuid,k uuid,expected integer,b jsonb,events jsonb,jobs jsonb)
returns int language plpgsql security definer set search_path='' as $$
declare prior public.guardian_books; p jsonb; o jsonb; seq int; target uuid;
begin
perform pg_advisory_xact_lock(hashtextextended(u::text,6));
perform pg_advisory_xact_lock(hashtextextended(u::text,7));
select * into prior from public.guardian_books where user_id=u and report_id=r for update;
select report_id,revision into target,seq from public.guardian_events where user_id=u and request_id=k;
if found then
 if target<>r or prior.state->'receipts'->>k::text is distinct from b->'receipts'->>k::text then raise exception 'Conflict';end if;
 return seq;
end if;
if expected is distinct from coalesce(prior.revision,0) or (b->>'revision')::int is distinct from expected+1
or b->>'userId' is distinct from u::text or b->>'report' is distinct from r::text
or jsonb_array_length(jobs)>2202 or jsonb_array_length(b->'obligations')>200 or jsonb_array_length(b->'payments')>300 then raise exception 'Invalid version';end if;
for o in select value from jsonb_array_elements(b->'obligations') loop
 if o->>'action' is not null and o->>'state'<>'cancelled' and not exists(
 select from public.improvement_plan_versions v cross join lateral jsonb_array_elements(v.state#>'{plan,actions}') a
 where v.user_id=u and v.report_id=r and a->>'id'=o->>'action' and a->>'account'=o->>'account' and a->>'amount'=o->>'mandatory' and a->>'paid'='0'
 ) then raise exception 'Plan allocation conflict';end if;
 if o->>'userId' is distinct from u::text or (o->>'account' is not null and not exists(select from public.credit_accounts where user_id=u and report_id=r and id=(o->>'account')::uuid)) then raise exception 'Obligation owner';end if;
end loop;
for p in select value from jsonb_array_elements(b->'payments') loop
 if p->>'userId' is distinct from u::text or (p->>'amount')::bigint<=0 or
 (select sum((a->>'amount')::bigint) from jsonb_array_elements(p->'allocations') a)>(p->>'amount')::bigint
 or exists(select from jsonb_array_elements(p->'allocations') a where (a->>'amount')::bigint<=0 or not exists(select from jsonb_array_elements(b->'obligations') x where x->>'id'=a->>'id' and x->>'account' is not distinct from p->>'account')) then raise exception 'Invalid allocation';end if;
end loop;
for o in select value from jsonb_array_elements(b->'disputes') loop
 if o->>'userId' is distinct from u::text or o->>'report' is distinct from r::text or o->>'status' not in ('draft','requires-information','evidence-ready','ready-to-submit','submitted-by-user','acknowledged','under-review','response-received','correction-reported','resolved','rejected','escalated','withdrawn','archived') then raise exception 'Invalid case';end if;
end loop;
insert into public.guardian_books values(u,r,expected+1,b)
on conflict(user_id,report_id) do update set revision=excluded.revision,state=excluded.state;
insert into public.guardian_events(user_id,report_id,request_id,revision,entries) values(u,r,k,expected+1,events);
update public.guardian_jobs j set status='cancelled',lease=null where user_id=u and report_id=r and status in ('scheduled','processing') and not exists(select from jsonb_array_elements(jobs) x where x->>'key'=j.job_key);
insert into public.guardian_jobs(user_id,report_id,job_key,scheduled,available,expires)
 select u,r,x->>'key',(x->>'scheduled')::timestamptz,(x->>'scheduled')::timestamptz,(x->>'expires')::timestamptz from jsonb_array_elements(jobs) x
on conflict(user_id,job_key) do update set status='scheduled',available=excluded.available where guardian_jobs.status='cancelled' and guardian_jobs.attempts<4;
return expected+1;
end $$;
create function public.fc_guardian_claim() returns setof public.guardian_jobs language plpgsql security definer set search_path='' as $$
begin
update public.guardian_jobs set status=case when expires<=now() then 'expired' else 'failed' end,lease=null where status in ('scheduled','processing') and (expires<=now() or (attempts>=4 and available<=now()));
return query with ready as (
 select user_id,job_key from public.guardian_jobs where status in ('scheduled','processing') and available<=now() and attempts<4 and expires>now() order by available limit 50 for update skip locked
) update public.guardian_jobs j set history=j.history||jsonb_build_array(jsonb_build_object('claimed',now(),'attempt',j.attempts+1)),status='processing',lease=gen_random_uuid(),attempts=j.attempts+1,available=now()+interval '5 minutes'
from ready where j.user_id=ready.user_id and j.job_key=ready.job_key returning j.*;
end $$;
create function public.fc_guardian_finish(token uuid,ok boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
update public.guardian_jobs set history=history||jsonb_build_array(jsonb_build_object('finished',now(),'ok',ok)),lease=null,status=case when ok then 'delivered' when attempts>=4 then 'failed' else 'scheduled' end,
 delivered=case when ok then now() end,available=now()+interval '1 minute'*power(2,attempts-1)
 where lease=token and status='processing' and available>now() and expires>now();
return found;
end $$;
revoke all on function public.fc_guardian_commit(uuid,uuid,uuid,int,jsonb,jsonb,jsonb),public.fc_guardian_claim(),public.fc_guardian_finish(uuid,boolean) from public,anon,authenticated;
do $$ begin if exists(select from pg_roles where rolname='service_role') then
grant execute on function public.fc_guardian_commit(uuid,uuid,uuid,int,jsonb,jsonb,jsonb),public.fc_guardian_claim(),public.fc_guardian_finish(uuid,boolean) to service_role;
end if;end $$;
-- The legacy plan writer already takes the same user lock. Prevent dual entry in either order.
create function public.fc_guardian_link_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from public.guardian_books g cross join lateral jsonb_array_elements(g.state->'obligations') o
 join lateral jsonb_array_elements(new.state#>'{plan,actions}') a on a->>'id'=o->>'action'
 where g.user_id=new.user_id and g.report_id=new.report_id and o->>'state'<>'cancelled' and (a->>'paid')::bigint>0)
 then raise exception 'Record linked payments in Guardian';end if;
 return new;
end $$;
revoke all on function public.fc_guardian_link_guard() from public,anon,authenticated;
create trigger prevent_duplicate_plan_payment before update on public.improvement_plan_versions for each row execute function public.fc_guardian_link_guard();
-- Optional SQL worker for the in-app mailbox only. No HTTP worker endpoint.
-- A publication timestamp means available in the owner's inbox, never read.
create function public.fc_guardian_publish() returns integer language plpgsql security definer set search_path='' as $$
declare item public.guardian_jobs; published int:=0;
begin
 for item in select * from public.fc_guardian_claim() loop
 begin
  if public.fc_guardian_finish(item.lease,true) then published:=published+1;end if;
 exception when others then
  perform public.fc_guardian_finish(item.lease,false);
 end;
 end loop;
 return published;
end $$;
revoke all on function public.fc_guardian_publish() from public,anon,authenticated;
do $$ begin if exists(select from pg_roles where rolname='service_role') then
grant execute on function public.fc_guardian_publish() to service_role;
end if;end $$;
