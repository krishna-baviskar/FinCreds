-- Append-only financial versions. Educational snapshots require score fields.
create table public.financial_scenarios(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 report_id uuid not null,
 parent_id uuid,
 revision integer not null check(revision>0),
 engine_version text not null,
 source_snapshot jsonb not null,
 inputs jsonb not null,
 outcome jsonb not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,report_id,id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade,
 foreign key(user_id,report_id,parent_id) references public.financial_scenarios(user_id,report_id,id)
);
create index scenario_history on public.financial_scenarios(user_id,report_id,created_at desc);
create index scenario_branches on public.financial_scenarios(user_id,report_id,parent_id);
alter table public.financial_scenarios enable row level security;
revoke all on public.financial_scenarios from public,anon,authenticated;
grant select on public.financial_scenarios to authenticated;
create policy own_read on public.financial_scenarios for select to authenticated using(user_id=(select auth.uid()));
create function public.fc_save_projection(target uuid, expected jsonb, parent uuid, params jsonb, result_data jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); src jsonb; v integer:=1; saved uuid;
begin
 if u is null then raise exception 'Authentication required'; end if;
 src:=public.fc_decision_input(target);
 if src is null or src is distinct from expected or octet_length(result_data::text)>12582912
 or octet_length(params::text)>65536 or result_data#>>'{baseline,engine}' is distinct from '4.0.0'
 or jsonb_typeof(params->'plans') is distinct from 'array' or jsonb_array_length(params->'plans') not between 1 and 4
 then raise exception 'Invalid projection'; end if;
 if parent is not null then
 select revision+1 into strict v from public.financial_scenarios where user_id=u and report_id=target and id=parent;
 end if;
 insert into public.financial_scenarios(user_id,report_id,parent_id,revision,engine_version,source_snapshot,inputs,outcome)
 values(u,target,parent,v,'4.0.0',src,params,result_data) returning id into saved;
 return saved;
end $$;
revoke all on function public.fc_save_projection(uuid,jsonb,uuid,jsonb,jsonb) from public,anon;
grant execute on function public.fc_save_projection(uuid,jsonb,uuid,jsonb,jsonb) to authenticated;
