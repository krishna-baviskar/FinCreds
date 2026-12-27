-- Fresh additive tables. No existing records are rewritten.
create function public.fc_valid_goals(goals text[]) returns boolean language sql immutable set search_path='' as $$
 select not exists(select from unnest(goals) g where g is null or length(trim(g)) not between 1 and 100 or g ~* '([0-9][ -]*){8}|[a-z]{5}[0-9]{4}[a-z]')
$$;
create function public.fc_finance_touch() returns trigger language plpgsql set search_path='' as $$
begin
 new.updated_at=now();
 return new;
end $$;

create table public.credit_reports(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  bureau text not null check(bureau in ('TransUnion CIBIL','Experian India','Equifax India','CRIF High Mark')),
  report_date date check(report_date between date '1900-01-01' and date '9999-12-31'),
  imported_at timestamptz,
  coverage text not null check(coverage in ('complete','partial','unknown')),
  schema_version smallint not null check(schema_version=1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),unique(user_id,id,bureau,report_date,source)
);
create trigger touch before update on public.credit_reports for each row execute function public.fc_finance_touch();
alter table public.credit_reports enable row level security;
revoke all on public.credit_reports from public,anon,authenticated;
grant select,insert,update,delete on public.credit_reports to authenticated;
create policy own_read on public.credit_reports for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.credit_reports for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.credit_reports for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.credit_reports for delete to authenticated using(user_id=(select auth.uid()));

create table public.credit_accounts(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  report_id uuid not null,
  lender_name text check(length(trim(lender_name)) between 1 and 100 and lender_name !~* '([0-9][ -]*){8}|[a-z]{5}[0-9]{4}[a-z]'),
  masked_account_reference text check(masked_account_reference ~ '^\*{4}[0-9]{1,4}$'),
  account_type text not null check(account_type in ('credit-card','personal-loan','home-loan','vehicle-loan','education-loan','business-loan','consumer-durable-loan','gold-loan','overdraft','other')),
  credit_facility_type text not null check(credit_facility_type in ('revolving','installment','unknown')),
  ownership_type text not null check(ownership_type in ('individual','joint','guarantor','authorized-user','unknown')),
  account_status text not null check(account_status in ('active','closed','settled','written-off','suit-filed','restructured','unknown')),
  opened_at date check(opened_at between date '1900-01-01' and date '9999-12-31'),
  closed_at date check(closed_at between date '1900-01-01' and date '9999-12-31'),
  sanctioned_amount_paise numeric check(sanctioned_amount_paise between 0 and 9007199254740991 and sanctioned_amount_paise=trunc(sanctioned_amount_paise)),
  credit_limit_paise numeric check(credit_limit_paise between 0 and 9007199254740991 and credit_limit_paise=trunc(credit_limit_paise)),
  outstanding_balance_paise numeric check(outstanding_balance_paise between 0 and 9007199254740991 and outstanding_balance_paise=trunc(outstanding_balance_paise)),
  overdue_amount_paise numeric check(overdue_amount_paise between 0 and 9007199254740991 and overdue_amount_paise=trunc(overdue_amount_paise)),
  minimum_due_paise numeric check(minimum_due_paise between 0 and 9007199254740991 and minimum_due_paise=trunc(minimum_due_paise)),
  emi_amount_paise numeric check(emi_amount_paise between 0 and 9007199254740991 and emi_amount_paise=trunc(emi_amount_paise)),
  overdue_included_paise numeric check(overdue_included_paise between 0 and 9007199254740991 and overdue_included_paise=trunc(overdue_included_paise)),
  interest_rate numeric check(interest_rate between 0 and 1000 and interest_rate=round(interest_rate,8)),
  interest_rate_type text not null check(interest_rate_type in ('fixed','floating','promotional','unknown')),
  remaining_tenure_months integer check(remaining_tenure_months between 0 and 1200),
  next_due_date date check(next_due_date between date '1900-01-01' and date '9999-12-31'),
  days_past_due integer check(days_past_due>=0),
  last_reported_at date check(last_reported_at between date '1900-01-01' and date '9999-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,report_id,id),
  constraint credit_accounts_owner_parent foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade
);
create trigger touch before update on public.credit_accounts for each row execute function public.fc_finance_touch();
alter table public.credit_accounts enable row level security;
revoke all on public.credit_accounts from public,anon,authenticated;
grant select,insert,update,delete on public.credit_accounts to authenticated;
create policy own_read on public.credit_accounts for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.credit_accounts for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.credit_accounts for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.credit_accounts for delete to authenticated using(user_id=(select auth.uid()));

create table public.credit_enquiries(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  report_id uuid not null,
  lender_name text check(length(trim(lender_name)) between 1 and 100 and lender_name !~* '([0-9][ -]*){8}|[a-z]{5}[0-9]{4}[a-z]'),
  enquiry_date date check(enquiry_date between date '1900-01-01' and date '9999-12-31'),
  enquiry_purpose text check(length(trim(enquiry_purpose)) between 1 and 100 and enquiry_purpose !~* '([0-9][ -]*){8}|[a-z]{5}[0-9]{4}[a-z]'),
  enquiry_type text not null check(enquiry_type in ('hard','soft','unknown')),
  classification_evidence text not null check(classification_evidence in ('source-provided','none')),
  requested_amount_paise numeric check(requested_amount_paise between 0 and 9007199254740991 and requested_amount_paise=trunc(requested_amount_paise)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check(enquiry_type='unknown' or classification_evidence='source-provided'),
  constraint credit_enquiries_owner_parent foreign key(user_id,report_id) references public.credit_reports(user_id,id) on delete cascade
);
create trigger touch before update on public.credit_enquiries for each row execute function public.fc_finance_touch();
alter table public.credit_enquiries enable row level security;
revoke all on public.credit_enquiries from public,anon,authenticated;
grant select,insert,update,delete on public.credit_enquiries to authenticated;
create policy own_read on public.credit_enquiries for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.credit_enquiries for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.credit_enquiries for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.credit_enquiries for delete to authenticated using(user_id=(select auth.uid()));

create table public.credit_payment_history(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  report_id uuid not null,
  account_id uuid not null,
  reporting_month text not null check(reporting_month ~ '^(19|[2-9][0-9])[0-9]{2}-(0[1-9]|1[012])$'),
  due_amount_paise numeric check(due_amount_paise between 0 and 9007199254740991 and due_amount_paise=trunc(due_amount_paise)),
  paid_amount_paise numeric check(paid_amount_paise between 0 and 9007199254740991 and paid_amount_paise=trunc(paid_amount_paise)),
  payment_date date check(payment_date between date '1900-01-01' and date '9999-12-31'),
  days_past_due integer check(days_past_due>=0),
  payment_status text not null check(payment_status in ('paid-on-time','paid-late','partially-paid','missed','unknown','not-reported')),
  raw_status_code text check(raw_status_code ~ '^[A-Za-z0-9_-]{1,8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(account_id,reporting_month),
  constraint credit_payment_history_owner_parent foreign key(user_id,report_id,account_id) references public.credit_accounts(user_id,report_id,id) on delete cascade
);
create trigger touch before update on public.credit_payment_history for each row execute function public.fc_finance_touch();
alter table public.credit_payment_history enable row level security;
revoke all on public.credit_payment_history from public,anon,authenticated;
grant select,insert,update,delete on public.credit_payment_history to authenticated;
create policy own_read on public.credit_payment_history for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.credit_payment_history for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.credit_payment_history for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.credit_payment_history for delete to authenticated using(user_id=(select auth.uid()));

create table public.financial_profiles(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  monthly_net_income_paise numeric check(monthly_net_income_paise between 0 and 9007199254740991 and monthly_net_income_paise=trunc(monthly_net_income_paise)),
  essential_expenses_paise numeric check(essential_expenses_paise between 0 and 9007199254740991 and essential_expenses_paise=trunc(essential_expenses_paise)),
  housing_expenses_paise numeric check(housing_expenses_paise between 0 and 9007199254740991 and housing_expenses_paise=trunc(housing_expenses_paise)),
  transportation_expenses_paise numeric check(transportation_expenses_paise between 0 and 9007199254740991 and transportation_expenses_paise=trunc(transportation_expenses_paise)),
  insurance_expenses_paise numeric check(insurance_expenses_paise between 0 and 9007199254740991 and insurance_expenses_paise=trunc(insurance_expenses_paise)),
  dependent_expenses_paise numeric check(dependent_expenses_paise between 0 and 9007199254740991 and dependent_expenses_paise=trunc(dependent_expenses_paise)),
  other_essential_expenses_paise numeric check(other_essential_expenses_paise between 0 and 9007199254740991 and other_essential_expenses_paise=trunc(other_essential_expenses_paise)),
  discretionary_expenses_paise numeric check(discretionary_expenses_paise between 0 and 9007199254740991 and discretionary_expenses_paise=trunc(discretionary_expenses_paise)),
  emergency_reserve_contribution_paise numeric check(emergency_reserve_contribution_paise between 0 and 9007199254740991 and emergency_reserve_contribution_paise=trunc(emergency_reserve_contribution_paise)),
  available_liquid_savings_paise numeric check(available_liquid_savings_paise between 0 and 9007199254740991 and available_liquid_savings_paise=trunc(available_liquid_savings_paise)),
  income_frequency text not null check(income_frequency in ('weekly','fortnightly','monthly','irregular','unknown')),
  income_stability text not null check(income_stability in ('stable','variable','unknown')),
  financial_goals text[] not null check(cardinality(financial_goals)<=20 and public.fc_valid_goals(financial_goals)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);
create trigger touch before update on public.financial_profiles for each row execute function public.fc_finance_touch();
alter table public.financial_profiles enable row level security;
revoke all on public.financial_profiles from public,anon,authenticated;
grant select,insert,update,delete on public.financial_profiles to authenticated;
create policy own_read on public.financial_profiles for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.financial_profiles for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.financial_profiles for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.financial_profiles for delete to authenticated using(user_id=(select auth.uid()));

create table public.credit_score_history(
  id uuid not null primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check(source in ('synthetic-demo','manual-entry','uploaded-report','authorized-bureau-api')),
  verification_status text not null check(verification_status in ('unverified','user-confirmed','source-verified','requires-review')),
  report_id uuid not null,
  bureau text not null check(bureau in ('TransUnion CIBIL','Experian India','Equifax India','CRIF High Mark')),
  report_date date not null check(report_date between date '1900-01-01' and date '9999-12-31'),
  reported_score integer check(reported_score between 1 and 10000),
  range_min integer,
  range_max integer,
  availability text not null check(availability in ('reported','unavailable','thin-file','missing')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(report_id),check((availability='reported')=(reported_score is not null)),
check((range_min is null and range_max is null and reported_score is null) or (range_min is not null and range_max is not null and range_min>=0 and range_max<=10000 and range_min<range_max and (reported_score is null or reported_score between range_min and range_max))),
  constraint credit_score_history_owner_parent foreign key(user_id,report_id,bureau,report_date,source) references public.credit_reports(user_id,id,bureau,report_date,source) on delete cascade
);
create trigger touch before update on public.credit_score_history for each row execute function public.fc_finance_touch();
alter table public.credit_score_history enable row level security;
revoke all on public.credit_score_history from public,anon,authenticated;
grant select,insert,update,delete on public.credit_score_history to authenticated;
create policy own_read on public.credit_score_history for select to authenticated using(user_id=(select auth.uid()));
create policy own_insert on public.credit_score_history for insert to authenticated with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_update on public.credit_score_history for update to authenticated using(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api') with check(user_id=(select auth.uid()) and verification_status<>'source-verified' and source<>'authorized-bureau-api');
create policy own_delete on public.credit_score_history for delete to authenticated using(user_id=(select auth.uid()));
create index fc_report_dates on public.credit_reports(user_id,bureau,report_date desc);
create index fc_recent_enquiries on public.credit_enquiries(user_id,report_id,enquiry_date);
create index fc_payment_periods on public.credit_payment_history(user_id,report_id,account_id,reporting_month);
create index fc_score_dates on public.credit_score_history(user_id,bureau,report_date desc);
