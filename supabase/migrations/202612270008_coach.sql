create table public.ai_conversations(
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null, report_id uuid not null, title text not null check(length(title) between 1 and 80),
 revision int not null check(revision>0), language text not null check(language in ('English','Hindi','Marathi')),
 turns jsonb not null check(jsonb_typeof(turns)='array' and jsonb_array_length(turns)<=30 and octet_length(turns::text)<=2097152),
 updated_at timestamptz not null default now(), primary key(user_id,id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade
);
create index ai_recent on public.ai_conversations(user_id,report_id,updated_at desc);
create table public.ai_action_proposals(
 user_id uuid not null, conversation uuid not null, id uuid not null, operation text not null check(operation in ('save_plan_draft','activate_plan','record_payment')),
 expires timestamptz not null, version text not null, payload jsonb,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_at timestamptz, primary key(user_id,id),
 foreign key(user_id,conversation) references public.ai_conversations on delete cascade
);
create index ai_pending on public.ai_action_proposals(user_id,conversation,status);
create table public.ai_usage_events(
 user_id uuid references auth.users on delete cascade,request_id uuid not null,
 started timestamptz not null default now(),finished timestamptz,
 primary key(user_id,request_id)
);
create index ai_quota_window on public.ai_usage_events(user_id,started);
alter table public.ai_conversations enable row level security;
alter table public.ai_action_proposals enable row level security;
alter table public.ai_usage_events enable row level security;
revoke all on public.ai_conversations,public.ai_action_proposals,public.ai_usage_events from public,anon,authenticated;
grant select on public.ai_conversations to authenticated;
create policy ai_read on public.ai_conversations for select to authenticated using(user_id=(select auth.uid()));

create function public.fc_ai_version(r uuid) returns text language sql stable security definer set search_path='' as $$
select encode(sha256(convert_to(jsonb_build_array(public.fc_decision_input(r),
 (select jsonb_agg(jsonb_build_array(id,revision,status) order by id) from public.improvement_plan_versions where user_id=auth.uid() and report_id=r),
 (select revision from public.guardian_books where user_id=auth.uid() and report_id=r),
 (select jsonb_agg(id order by id) from public.credit_reports where user_id=auth.uid() and bureau=src.bureau and report_date>=src.report_date),
 (now() at time zone 'Asia/Kolkata')::date)::text,'UTF8')),'hex')
from public.credit_reports src where id=r and user_id=auth.uid()
$$;

create function public.fc_ai_usage(u uuid,k uuid,daily int,parallel_limit int,finish boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
perform pg_advisory_xact_lock(hashtextextended(u::text,8));
if finish then update public.ai_usage_events set finished=now() where user_id=u and request_id=k;return found;end if;
delete from public.ai_usage_events where user_id=u and started<now()-interval '1 day';
if (select count(*) from public.ai_usage_events where user_id=u)>=daily or
 (select count(*) from public.ai_usage_events where user_id=u and finished is null and started>now()-interval '45 seconds')>=parallel_limit then return false;end if;
insert into public.ai_usage_events(user_id,request_id) values(u,k);return true;
end $$;

create function public.fc_ai_write(u uuid,r uuid,thread uuid,expected int,label text,lang text,history jsonb,proposal jsonb,remove_thread boolean)
returns int language plpgsql security definer set search_path='' as $$
declare prior public.ai_conversations; v jsonb:=proposal->'view';
begin
perform pg_advisory_xact_lock(hashtextextended(u::text,8));
select * into prior from public.ai_conversations where user_id=u and id=thread for update;
if coalesce(prior.revision,0) is distinct from expected or (prior.id is not null and prior.report_id<>r) then raise exception 'Version conflict';end if;
if remove_thread then
 delete from public.ai_conversations where user_id=u and id=thread and report_id=r;
 if not found then raise exception 'Missing thread';end if;
 return 0;
end if;
insert into public.ai_conversations(user_id,id,report_id,title,revision,language,turns) values(u,thread,r,label,expected+1,lang,history)
on conflict(user_id,id) do update set title=excluded.title,revision=excluded.revision,language=excluded.language,turns=excluded.turns,updated_at=now();
update public.ai_action_proposals set payload=null where user_id=u and expires<=now();
if proposal is not null then
 if proposal->>'uid' is distinct from u::text or proposal->>'report' is distinct from r::text or v->>'conversation' is distinct from thread::text
 or v is distinct from history#>'{-1,result,proposal}' or (v->>'expires')::timestamptz>now()+interval '6 minutes'
 then raise exception 'Invalid proposal';end if;
 insert into public.ai_action_proposals(user_id,conversation,id,operation,expires,version,payload) values(u,thread,(v->>'id')::uuid,v->>'operation',(v->>'expires')::timestamptz,v->>'version',proposal);
end if;
return expected+1;
end $$;

create function public.fc_ai_decide(thread uuid,k uuid,approve boolean,expected int) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); t public.ai_conversations; p public.ai_action_proposals; data jsonb; b jsonb; result text; idx integer; verdict text;
begin
if u is null or approve is null then raise exception 'Sign in';end if;
perform pg_advisory_xact_lock(hashtextextended(u::text,8));
perform pg_advisory_xact_lock(hashtextextended(u::text,6));
perform pg_advisory_xact_lock(hashtextextended(u::text,7));
select * into strict t from public.ai_conversations where user_id=u and id=thread for update;
select * into strict p from public.ai_action_proposals where user_id=u and id=k and conversation=thread for update;
select (n-1)::int into strict idx from jsonb_array_elements(t.turns) with ordinality as a(x,n) where x#>>'{result,proposal,id}'=k::text;
if t.revision is distinct from expected or p.status<>'pending' then raise exception 'Unavailable';end if;
data:=p.payload;
if approve then
 if data is null or p.expires<=clock_timestamp() or p.version is distinct from public.fc_ai_version(t.report_id)
 or data->'view' is distinct from (t.turns->idx)#>'{result,proposal}' then raise exception 'Refresh source';end if;
 if p.operation='record_payment' then
 b:=data->'ledger';
 result:=public.fc_guardian_commit(u,t.report_id,k,(data->>'expected')::int,b,
 (select jsonb_agg(x) from jsonb_array_elements(b->'journal') x where split_part(x->>'id','/',1)=k::text),data->'jobs')::text;
 else
 b:=data->'book';
 if exists(select from public.credit_reports a join public.credit_reports z on a.bureau=z.bureau and a.user_id=z.user_id where z.id=t.report_id and z.user_id=u and a.report_date>z.report_date) then raise exception 'Choose latest report';end if;
 result:=public.fc_commit_plan(case when p.operation='save_plan_draft' then (b#>>'{plan,id}')::uuid else k end,(data->>'expected')::int,(data->>'parentRevision')::int,public.fc_decision_input(t.report_id),b,
 case when p.operation='save_plan_draft' then b->'journal' else jsonb_build_array(b#>'{journal,-1}') end)::text;
 end if;
 if result is null then raise exception 'No result';end if;
end if;
verdict:=case when approve then 'approved' else 'rejected' end;
update public.ai_action_proposals set payload=null,status=verdict,decided_at=now() where user_id=u and id=k;
update public.ai_conversations set turns=jsonb_set(turns,array[idx::text,'result','proposal','status'],to_jsonb(verdict)),revision=revision+1,updated_at=now() where user_id=u and id=thread;
return jsonb_build_object('status',verdict,'result',result);
end $$;
revoke all on function public.fc_ai_version(uuid),public.fc_ai_decide(uuid,uuid,boolean,int),public.fc_ai_usage(uuid,uuid,int,int,boolean),public.fc_ai_write(uuid,uuid,uuid,int,text,text,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.fc_ai_version(uuid),public.fc_ai_decide(uuid,uuid,boolean,int) to authenticated;
do $$ begin if exists(select from pg_roles where rolname='service_role') then
grant execute on function public.fc_ai_usage(uuid,uuid,int,int,boolean),public.fc_ai_write(uuid,uuid,uuid,int,text,text,jsonb,jsonb,boolean) to service_role;
end if;end $$;
