-- Synthetic fixture for a local test auth user only.
insert into public.fc_simulations(owner_id,snapshot)
select id,'{"start":"2027-01","baseScore":680,"scenarios":[]}'::jsonb
from auth.users where id='00000000-0000-4000-8000-000000000001';
