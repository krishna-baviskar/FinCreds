-- Append-only planning records. Shared header stores one consistent comparison snapshot.
create unique index fc_profile_owner_key on public.financial_profiles(user_id,id);
create table public.decision_runs(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null,
 report_id uuid not null,
 profile_id uuid not null,
 report_updated_at timestamptz not null,
 profile_updated_at timestamptz not null,
 engine_version text not null,
 rule_version text not null,
 operation text not null check(operation in ('diagnosis','optimize','compare','stress','readiness')),
 strategy text not null check(strategy in ('hybrid','avalanche','snowball','utilization-first')),
 parameters jsonb not null check(jsonb_typeof(parameters)='object'),
 result jsonb not null check(jsonb_typeof(result)='object'),
 created_at timestamptz not null default now(),
 unique(user_id,report_id,id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade,
 foreign key(user_id,profile_id) references public.financial_profiles(user_id,id) on delete cascade
);
create index decision_history on public.decision_runs(user_id,report_id,created_at desc);
create table public.credit_findings(
 user_id uuid not null,report_id uuid not null,run_id uuid not null,
 account_id uuid ,
 item_id text not null,

 payload jsonb not null,
 created_at timestamptz not null default now(),
 primary key(run_id,item_id),
 foreign key(user_id,report_id,run_id) references public.decision_runs(user_id,report_id,id) on delete cascade,
 foreign key(user_id,report_id,account_id) references public.credit_accounts(user_id,report_id,id) on delete cascade
);
create index credit_findings_owner on public.credit_findings(user_id,report_id,account_id);
create table public.repayment_allocations(
 user_id uuid not null,report_id uuid not null,run_id uuid not null,
 account_id uuid not null,
 item_id text not null,
 required_paise numeric not null check(required_paise between 0 and 9007199254740991 and trunc(required_paise)=required_paise),
 additional_paise numeric not null check(additional_paise between 0 and 9007199254740991 and trunc(additional_paise)=additional_paise),
 remaining_paise numeric not null check(remaining_paise between 0 and 9007199254740991 and trunc(remaining_paise)=remaining_paise),
 payload jsonb not null,
 created_at timestamptz not null default now(),
 primary key(run_id,item_id),
 foreign key(user_id,report_id,run_id) references public.decision_runs(user_id,report_id,id) on delete cascade,
 foreign key(user_id,report_id,account_id) references public.credit_accounts(user_id,report_id,id) on delete cascade
);
create index repayment_allocations_owner on public.repayment_allocations(user_id,report_id,account_id);
create table public.financial_recommendations(
 user_id uuid not null,report_id uuid not null,run_id uuid not null,
 account_id uuid ,
 item_id text not null,

 payload jsonb not null,
 created_at timestamptz not null default now(),
 primary key(run_id,item_id),
 foreign key(user_id,report_id,run_id) references public.decision_runs(user_id,report_id,id) on delete cascade,
 foreign key(user_id,report_id,account_id) references public.credit_accounts(user_id,report_id,id) on delete cascade
);
create index financial_recommendations_owner on public.financial_recommendations(user_id,report_id,account_id);
alter table public.decision_runs enable row level security;
revoke all on public.decision_runs from public,anon,authenticated;
grant select on public.decision_runs to authenticated;
create policy own_read on public.decision_runs for select to authenticated using(user_id=(select auth.uid()));
alter table public.credit_findings enable row level security;
revoke all on public.credit_findings from public,anon,authenticated;
grant select on public.credit_findings to authenticated;
create policy own_read on public.credit_findings for select to authenticated using(user_id=(select auth.uid()));
alter table public.repayment_allocations enable row level security;
revoke all on public.repayment_allocations from public,anon,authenticated;
grant select on public.repayment_allocations to authenticated;
create policy own_read on public.repayment_allocations for select to authenticated using(user_id=(select auth.uid()));
alter table public.financial_recommendations enable row level security;
revoke all on public.financial_recommendations from public,anon,authenticated;
grant select on public.financial_recommendations to authenticated;
create policy own_read on public.financial_recommendations for select to authenticated using(user_id=(select auth.uid()));
create function public.fc_decision_input(target uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('report',to_jsonb(r),'profile',to_jsonb(p),
 'score',(select to_jsonb(s) from public.credit_score_history s where s.report_id=r.id and s.user_id=r.user_id),
 'accounts',coalesce((select jsonb_agg(x order by x.id) from (select * from public.credit_accounts a where a.report_id=r.id and a.user_id=r.user_id order by id limit 101) x),'[]'::jsonb),
 'history',coalesce((select jsonb_agg(x order by x.id) from (select * from public.credit_payment_history a where a.report_id=r.id and a.user_id=r.user_id order by id limit 5001) x),'[]'::jsonb),
 'enquiries',coalesce((select jsonb_agg(x order by x.id) from (select * from public.credit_enquiries a where a.report_id=r.id and a.user_id=r.user_id order by id limit 1001) x),'[]'::jsonb)
 ) from public.credit_reports r join public.financial_profiles p on p.user_id=r.user_id
 where r.id=target and r.user_id=auth.uid()
$$;
-- Explicit checks remain mandatory here because the function owns the audit tables.
create function public.fc_save_decision(target uuid,expected jsonb,operation_name text,params jsonb,outcome jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth.uid(); run uuid; snapshot jsonb;
begin
 if owner_id is null then raise exception 'Authentication required'; end if;
 snapshot:=public.fc_decision_input(target);
 if snapshot is null or snapshot is distinct from expected or outcome->>'reportId' is distinct from target::text
 or outcome->>'version' is distinct from '3.0.0' or octet_length(outcome::text)>12582912 or octet_length(params::text)>65536
 then raise exception 'Snapshot mismatch'; end if;
 insert into public.decision_runs(user_id,report_id,profile_id,report_updated_at,profile_updated_at,engine_version,rule_version,operation,strategy,parameters,result)
 values(owner_id,target,(snapshot#>>'{profile,id}')::uuid,(snapshot#>>'{report,updated_at}')::timestamptz,(snapshot#>>'{profile,updated_at}')::timestamptz,
 outcome->>'version',outcome->>'version',operation_name,params->>'strategy',params,outcome) returning id into run;
 insert into public.credit_findings(user_id,report_id,run_id,account_id,item_id,payload)
 select owner_id,target,run,(f->>'accountId')::uuid,f->>'id',f from jsonb_array_elements(outcome#>'{diagnosis,findings}') f;
 insert into public.repayment_allocations(user_id,report_id,run_id,account_id,item_id,required_paise,additional_paise,remaining_paise,payload)
 select owner_id,target,run,(a->>'accountId')::uuid,(p->>'strategy')||':'||(a->>'accountId'),
 (a->>'requiredPaise')::numeric,(a->>'additionalPaise')::numeric,(a->>'remainingPaise')::numeric,a
 from jsonb_array_elements(outcome->'plans') p cross join lateral jsonb_array_elements(p->'allocations') a;
 insert into public.financial_recommendations(user_id,report_id,run_id,account_id,item_id,payload)
 select owner_id,target,run,(f#>>'{accountIds,0}')::uuid,f->>'id',f from jsonb_array_elements(outcome->'recommendations') f;
 return run;
end $$;
revoke all on function public.fc_decision_input(uuid) from public,anon;
revoke all on function public.fc_save_decision(uuid,jsonb,text,jsonb,jsonb) from public,anon;
grant execute on function public.fc_decision_input(uuid) to authenticated;
grant execute on function public.fc_save_decision(uuid,jsonb,text,jsonb,jsonb) to authenticated;
