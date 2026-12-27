-- Only the final review is durable. No document bytes or pending drafts.
create table public.credit_report_imports(
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 report_id uuid not null,
 fingerprint text not null check(fingerprint ~ '^[a-f0-9]{64}$'),
 source text not null check(source in ('manual-entry','uploaded-report')),
 parser_version text not null,
 format_version text,
 mime text check(mime='application/pdf'),
 file_size integer check(file_size between 1 and 2097152),
 status text not null default 'imported' check(status='imported'),
 review_status text not null check(review_status='user-confirmed'),
 consent_version text not null check(consent_version='FC-IMPORT-1'),
 consent_at timestamptz not null,
 purpose text not null default 'Review and analyze personal credit records',
 retention text not null default 'discard' check(retention='discard'),
 expires_at timestamptz not null,
 confirmed_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 provenance jsonb not null check(jsonb_typeof(provenance)='object' and octet_length(provenance::text)<1048576),
 unique(user_id,fingerprint),unique(user_id,report_id),
 foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade
);
create index import_history on public.credit_report_imports(user_id,confirmed_at desc);
alter table public.credit_report_imports enable row level security;
revoke all on public.credit_report_imports from public,anon,authenticated;
grant select on public.credit_report_imports to authenticated;
create policy own_read on public.credit_report_imports for select to authenticated using(user_id=(select auth.uid()));
create function public.fc_confirm_report(payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); job uuid:=(payload->>'id')::uuid; f text:=payload->>'fingerprint';
 r jsonb:=payload->'report'; rid uuid:=(r->>'id')::uuid; p jsonb:=payload->'profile';
 previous uuid; item jsonb; stamp timestamptz:=(payload->>'consentAt')::timestamptz;
begin
 if u is null or payload->'confirmed' is distinct from 'true'::jsonb or payload->>'consentVersion' is distinct from 'FC-IMPORT-1'
 or r->>'user_id' is distinct from u::text or p->>'user_id' is distinct from u::text
 or p->>'source' is distinct from 'manual-entry' or p->>'verification_status' is distinct from 'user-confirmed'
 or r->>'verification_status' is distinct from 'user-confirmed' or (r->>'source') not in ('manual-entry','uploaded-report')
 or jsonb_typeof(payload->'accounts') is distinct from 'array'
 or jsonb_typeof(payload->'history') is distinct from 'array'
 or jsonb_typeof(payload->'enquiries') is distinct from 'array'
 or jsonb_typeof(payload->'score') is distinct from 'object'
 or octet_length(payload::text)>1500000 then raise exception 'Invalid confirmation'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select report_id into previous from public.credit_report_imports where user_id=u and fingerprint=f;
 if found then return previous; end if;
 if stamp is null or stamp>now()+interval '1 minute' or stamp<now()-interval '15 minutes' then raise exception 'Expired review'; end if;
 for item in select value from jsonb_array_elements((payload->'accounts')||(payload->'history')||(payload->'enquiries')||jsonb_build_array(payload->'score')) loop
 if item->>'user_id' is distinct from u::text or item->>'report_id' is distinct from rid::text
 or item->>'verification_status' is distinct from 'user-confirmed' or item->>'source' is distinct from r->>'source'
 then raise exception 'Invalid ownership';end if;
 end loop;
 insert into public.credit_reports select * from jsonb_populate_record(null::public.credit_reports,r);
 insert into public.financial_profiles select * from jsonb_populate_record(null::public.financial_profiles,p)
 on conflict(user_id) do nothing;
 insert into public.credit_accounts select * from jsonb_populate_recordset(null::public.credit_accounts,payload->'accounts');
 insert into public.credit_enquiries select * from jsonb_populate_recordset(null::public.credit_enquiries,payload->'enquiries');
 insert into public.credit_payment_history select * from jsonb_populate_recordset(null::public.credit_payment_history,payload->'history');
 insert into public.credit_score_history select * from jsonb_populate_record(null::public.credit_score_history,payload->'score');
 insert into public.credit_report_imports(id,user_id,report_id,fingerprint,source,parser_version,format_version,mime,file_size,review_status,consent_version,consent_at,expires_at,provenance)
 values(job,u,rid,f,r->>'source',payload->>'parser',payload->>'format',payload->>'mime',(payload->>'size')::integer,'user-confirmed','FC-IMPORT-1',stamp,stamp+interval '15 minutes',payload->'provenance');
 return rid;
end $$;
revoke all on function public.fc_confirm_report(jsonb) from public,anon;
grant execute on function public.fc_confirm_report(jsonb) to authenticated;
