-- A revision is an immutable definition plus its latest execution state.
create table public.improvement_plan_versions(
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 report_id uuid not null,
 profile_id uuid not null,
 parent_id uuid,
 parent_revision int,
 version int not null check(version between 1 and 9999),
 revision int not null default 0 check(revision between 0 and 500),
 status text not null default 'draft' check(status in ('draft','active','paused','completed','cancelled','archived','superseded')),
 engine text not null check(engine='6.0.0'),
 definition jsonb not null,
 state jsonb not null,
 created_at timestamptz not null default now(),
 activated_at timestamptz,
 updated_at timestamptz not null default now(),
 unique(user_id,id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade,
 foreign key(user_id,profile_id) references public.financial_profiles(user_id,id) on delete cascade,
 foreign key(user_id,parent_id) references public.improvement_plan_versions(user_id,id) on delete set null (parent_id)
);
create unique index one_primary_plan on public.improvement_plan_versions(user_id) where status in ('active','paused');
create index plan_history on public.improvement_plan_versions(user_id,created_at desc);
create index plan_source on public.improvement_plan_versions(user_id,report_id);
create index plan_parent on public.improvement_plan_versions(user_id,parent_id);
create table public.plan_events(
 user_id uuid not null, id uuid not null, plan_id uuid not null, revision integer not null,
 entries jsonb not null check(jsonb_typeof(entries)='array'),
 created_at timestamptz not null default now(),
 primary key(user_id,id),unique(user_id,plan_id,revision),
 foreign key(user_id,plan_id) references public.improvement_plan_versions(user_id,id) on delete cascade
);
create index plan_chronology on public.plan_events(user_id,created_at desc);
alter table public.improvement_plan_versions enable row level security;
alter table public.plan_events enable row level security;
revoke all on public.improvement_plan_versions,public.plan_events from public,anon,authenticated;
grant select on public.improvement_plan_versions,public.plan_events to authenticated;
create policy own_read on public.improvement_plan_versions for select to authenticated using(user_id=(select auth.uid()));
create policy own_read on public.plan_events for select to authenticated using(user_id=(select auth.uid()));

create function public.fc_commit_plan(request_id uuid,expected_revision integer,parent_revision_input integer,expected_source jsonb,book jsonb,entries jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p jsonb:=book->'plan'; pid uuid:=(p->>'id')::uuid; rid uuid:=(p->>'reportId')::uuid;
 parent uuid:=(p->>'parent')::uuid; next_status text:=p->>'status'; prior public.improvement_plan_versions;
 old_plan public.improvement_plan_versions; seen uuid; item jsonb; src jsonb;
begin
 if u is null or p->>'userId' is distinct from u::text or request_id is null or pid is null or expected_revision is null
 or jsonb_typeof(entries) is distinct from 'array' or jsonb_array_length(entries) not between 1 and 16
 or octet_length(book::text)>8388608 or octet_length(entries::text)>32768 then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,6));
 select plan_id into seen from public.plan_events where user_id=u and id=request_id;
 if found then
 if seen<>pid or not exists(select 1 from public.plan_events e where e.user_id=u and e.id=request_id and e.revision=expected_revision+1 and (e.entries#>>'{0,intent}') is not distinct from (fc_commit_plan.entries#>>'{0,intent}')) then raise exception 'Request conflict'; end if;
 return seen; end if;
 src:=public.fc_decision_input(rid);
 if src is null or src is distinct from expected_source or p->>'profileId' is distinct from src#>>'{profile,id}' or
 (book->>'revision')::int is distinct from expected_revision+1 then raise exception 'Stale source'; end if;
 for item in select value from jsonb_array_elements(entries) loop
 if item->>'userId' is distinct from u::text or item->>'planId' is distinct from pid::text then raise exception 'Event owner'; end if;
 end loop;
 if expected_revision=-1 then
 if next_status is distinct from 'draft' or jsonb_typeof(p->'actions') is distinct from 'array'
 or jsonb_array_length(p->'actions') not between 1 and 1800 then raise exception 'Invalid draft';end if;
 if parent is not null then
 select * into strict old_plan from public.improvement_plan_versions where id=parent and user_id=u;
 if old_plan.revision is distinct from parent_revision_input or old_plan.version+1<>(p->>'version')::int then raise exception 'Stale parent';end if;
 end if;
 for item in select value from jsonb_array_elements(p->'actions') loop
 if item->>'userId' is distinct from u::text or item->>'planId' is distinct from pid::text
 or (item->>'amount')::bigint<0 or (item->>'account' is not null and not exists(select 1 from public.credit_accounts where id=(item->>'account')::uuid and user_id=u and report_id=rid))
 then raise exception 'Invalid action';end if;
 end loop;
 insert into public.improvement_plan_versions(id,user_id,report_id,profile_id,parent_id,parent_revision,version,engine,definition,state)
 values(pid,u,rid,(p->>'profileId')::uuid,parent,parent_revision_input,(p->>'version')::int,p->>'engine',p,book);
 else
 select * into strict prior from public.improvement_plan_versions where id=pid and user_id=u for update;
 if prior.revision<>expected_revision or prior.report_id<>rid or prior.parent_id is distinct from parent
 or prior.definition->'config' is distinct from p->'config' or prior.definition->'baseline' is distinct from p->'baseline'
 or not (case prior.status when 'draft' then next_status in ('active','cancelled','archived')
 when 'active' then next_status in ('active','paused','completed','cancelled')
 when 'paused' then next_status in ('active','paused','archived','cancelled')
 when 'cancelled' then next_status='archived' when 'completed' then next_status='archived' else false end)
 then raise exception 'Invalid revision'; end if;
 if next_status='active' and prior.status='draft' then
 if parent is not null then
 select * into strict old_plan from public.improvement_plan_versions where id=parent and user_id=u for update;
 if old_plan.revision<>prior.parent_revision then raise exception 'Review updated parent';end if;
 if old_plan.status in ('active','paused') then
 update public.improvement_plan_versions set status='superseded',revision=revision+1,updated_at=now(),
 state=jsonb_set(jsonb_set(state,'{plan,status}','"superseded"'),'{revision}',to_jsonb(revision+1))
 where id=parent and user_id=u;
 end if;
 end if;
 end if;
 update public.improvement_plan_versions set state=book,status=next_status,revision=revision+1,updated_at=now(),
 activated_at=case when next_status='active' then coalesce(activated_at,now()) else activated_at end where user_id=u and id=pid;
 end if;
 insert into public.plan_events(user_id,id,plan_id,revision,entries) values(u,request_id,pid,expected_revision+1,entries);
 return pid;
end $$;
revoke all on function public.fc_commit_plan(uuid,integer,integer,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.fc_commit_plan(uuid,integer,integer,jsonb,jsonb,jsonb) to authenticated;
