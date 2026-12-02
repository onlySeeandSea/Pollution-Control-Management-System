-- =====================================================================
-- Environmental permits & registrations (EMB Region 1 documents),
-- effluent/emission monitoring results, Policy on Waste Management
-- monitoring (inspections, event waste plans, waste dispositions).
-- =====================================================================

create table if not exists public.env_permits (
  id uuid primary key default gen_random_uuid(),
  permit_type text not null check (permit_type in (
    'Hazardous Waste Generator Registration',
    'Permit to Operate (Air Pollution Source and Control Installations)',
    'Wastewater Discharge Permit',
    'Environmental Compliance Certificate',
    'Other permit / registration')),
  permit_no text not null,
  establishment text not null default '',
  facility_address text not null default '',
  campus text not null,
  issuing_office text not null default '',
  legal_basis text not null default '',
  application_type text not null default '' check (application_type in ('', 'New', 'Renewal')),
  date_issued date,
  expiry_date date,
  signatory text not null default '',
  conditions jsonb not null default '[]'::jsonb,
  smr_quarterly boolean not null default false,
  waste_classes jsonb not null default '[]'::jsonb,
  equipment jsonb not null default '[]'::jsonb,
  effluent_limits jsonb not null default '[]'::jsonb,
  discharge_limit text not null default '',
  receiving_body text not null default '',
  fees jsonb not null default '[]'::jsonb,
  source text not null default '',
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (permit_type, permit_no)
);
create index if not exists env_permits_expiry_idx on public.env_permits (expiry_date);

create table if not exists public.monitoring_results (
  id uuid primary key default gen_random_uuid(),
  permit_id uuid not null references public.env_permits (id) on delete cascade,
  campus text not null default '',
  sample_date date not null,
  results_date date,
  laboratory text not null default '',
  "values" jsonb not null default '[]'::jsonb,
  incident_id text not null default '',
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists monitoring_results_permit_idx on public.monitoring_results (permit_id, sample_date);

create table if not exists public.policy_inspections (
  id uuid primary key default gen_random_uuid(),
  campus text not null,
  unit text not null,
  inspection_date date not null,
  inspector text not null default '',
  ratings jsonb not null default '{}'::jsonb,
  findings text not null default '',
  corrective_actions text not null default '',
  follow_up_date date,
  recommend_for_recognition boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists policy_inspections_campus_idx on public.policy_inspections (campus, inspection_date);

create table if not exists public.event_waste_plans (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  organizer text not null,
  campus text not null,
  event_date date not null,
  venue text not null default '',
  committee text not null default '',
  segregation text not null default '',
  collection_disposal text not null default '',
  cleanup text not null default '',
  status text not null default 'Submitted' check (status in ('Submitted', 'Noted', 'Approved', 'Returned for revision')),
  reviewed_by text not null default '',
  reviewed_date date,
  post_event_cleanup_done boolean not null default false,
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.waste_dispositions (
  id uuid primary key default gen_random_uuid(),
  campus text not null,
  disposition_date date not null,
  category text not null check (category in ('Residual', 'Biodegradable', 'Recyclable', 'Special')),
  disposition text not null check (disposition in (
    'Collected by LGU', 'Sold to junk shop', 'Composted / processed into fertilizer', 'Recycled',
    'Stored in MRF', 'Stored in Hazardous Waste Facility', 'Transported by accredited HW transporter')),
  quantity_kg numeric not null check (quantity_kg >= 0),
  reference text not null default '',
  recorded_by text not null default '',
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists waste_dispositions_campus_idx on public.waste_dispositions (campus, disposition_date);

-- Documents may now also link to permits, event plans and inspections.
alter table public.documents drop constraint if exists documents_linked_type_check;
alter table public.documents add constraint documents_linked_type_check check (linked_type in (
  '', 'aop_activity', 'wacs_study', 'pco_officer', 'compliance_record', 'incident_report',
  'env_permit', 'event_waste_plan', 'policy_inspection'));

-- Same RLS policy set as the other record tables (see 0002_rls.sql).
do $$
declare
  t text;
begin
  foreach t in array array['env_permits', 'monitoring_results', 'policy_inspections', 'event_waste_plans', 'waste_dispositions']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s_select" on public.%I', t, t);
    execute format('drop policy if exists "%s_insert" on public.%I', t, t);
    execute format('drop policy if exists "%s_update" on public.%I', t, t);
    execute format('drop policy if exists "%s_delete" on public.%I', t, t);
    execute format('create policy "%s_select" on public.%I for select to authenticated using (true)', t, t);
    execute format('create policy "%s_insert" on public.%I for insert to authenticated with check (public.can_edit())', t, t);
    execute format('create policy "%s_update" on public.%I for update to authenticated using (public.can_edit()) with check (public.can_edit())', t, t);
    execute format('create policy "%s_delete" on public.%I for delete to authenticated using (public.can_delete())', t, t);
  end loop;
end $$;
