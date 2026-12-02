-- =====================================================================
-- PSU Pollution Control Management System — schema
-- Run in Supabase SQL editor (or `supabase db push`) in file order.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Users & settings ----------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role text not null default 'viewer' check (role in ('admin', 'pco', 'personnel', 'viewer')),
  campus text not null default '',
  designation text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key default 'app' check (id = 'app'),
  institution_name text not null default 'Pangasinan State University',
  office_name text not null default 'Waste Management and Pollution Control Office',
  campuses jsonb not null default '[]'::jsonb,
  buildings jsonb not null default '[]'::jsonb,
  aop_prepared_by text not null default '',
  aop_prepared_by_title text not null default '',
  aop_noted_by text not null default '',
  aop_noted_by_title text not null default '',
  report_prepared_by text not null default '',
  report_prepared_by_title text not null default '',
  report_approved_by text not null default '',
  report_approved_by_title text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Pollution Control Officer (JD) ---------------------------

create table if not exists public.pco_officers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  campus text not null,
  designation text not null default 'Campus Pollution Control Officer',
  campus_category text not null default '' check (campus_category in ('', 'A', 'B')),
  employment_status text not null default '' check (employment_status in ('', 'Full-time', 'Part-time')),
  email text not null default '',
  phone text not null default '',
  managing_head text not null default '',
  designation_date date,
  accreditation_no text not null default '',
  accreditation_date date,
  basic_training_date date,
  basic_training_provider text not null default '',
  qualifications jsonb not null default '{}'::jsonb,
  competency_ratings jsonb not null default '{}'::jsonb,
  competency_assessed_on date,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pco_officers_campus_idx on public.pco_officers (campus);

create table if not exists public.pco_trainings (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid not null references public.pco_officers (id) on delete cascade,
  title text not null,
  training_type text not null,
  provider text not null default '',
  date_completed date,
  hours numeric check (hours is null or hours >= 0),
  certificate_no text not null default '',
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pco_trainings_officer_idx on public.pco_trainings (officer_id);

create table if not exists public.compliance_records (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid references public.pco_officers (id) on delete set null,
  campus text not null default '',
  record_type text not null,
  duty_no integer not null check (duty_no between 1 and 18),
  title text not null,
  period_covered text not null default '',
  due_date date,
  submitted_date date,
  submitted_to text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'In Preparation', 'Submitted')),
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists compliance_records_due_idx on public.compliance_records (due_date);
create index if not exists compliance_records_officer_idx on public.compliance_records (officer_id);

create table if not exists public.incident_reports (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid references public.pco_officers (id) on delete set null,
  campus text not null default '',
  incident_type text not null,
  occurred_at timestamptz not null,
  location text not null default '',
  causes text not null default '',
  description text not null default '',
  estimated_amount_released text not null default '',
  interim_measures text not null default '',
  reported_to_emb_at timestamptz,
  status text not null default 'Open' check (status in ('Open', 'Reported', 'Closed')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.env_facilities (
  id uuid primary key default gen_random_uuid(),
  campus text not null,
  facility_type text not null,
  name text not null,
  location text not null default '',
  condition text not null default 'Operational'
    check (condition in ('Operational', 'Needs maintenance', 'Not operational', 'Under construction', 'Planned')),
  last_inspection_date date,
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Annual Operational Plan ----------------------------------

create table if not exists public.aop_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  office text not null,
  year integer not null,
  strategic_goal text not null default '',
  key_result_area text not null default '',
  prepared_by text not null default '',
  prepared_by_title text not null default '',
  noted_by text not null default '',
  noted_by_title text not null default '',
  source text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.aop_activities (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.aop_plans (id) on delete cascade,
  seq integer not null,
  sdg_goal text not null default '',
  objective text not null,
  strategy text not null default '',
  ppa text not null default '',
  expected_outcome text not null default '',
  responsible_units text not null default '',
  level text not null default 'CAMPUS' check (level in ('UNIVERSITY', 'CAMPUS')),
  status text not null default 'Not Started' check (status in ('Not Started', 'Ongoing', 'Completed', 'Delayed')),
  responsible_person text not null default '',
  target_date date,
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, seq)
);

create table if not exists public.aop_indicators (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.aop_activities (id) on delete cascade,
  seq integer not null default 1,
  label text not null,
  baseline text not null default '',
  q1 text not null default '',
  q2 text not null default '',
  q3 text not null default '',
  q4 text not null default '',
  total text not null default '',
  aggregation text not null default 'sum' check (aggregation in ('sum', 'sustain')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aop_indicators_activity_idx on public.aop_indicators (activity_id);

create table if not exists public.aop_accomplishments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.aop_activities (id) on delete cascade,
  indicator_id uuid not null references public.aop_indicators (id) on delete cascade,
  quarter integer not null check (quarter between 1 and 4),
  actual_value numeric not null check (actual_value >= 0),
  accomplishment text not null default '',
  implementation_date date,
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aop_accomplishments_activity_idx on public.aop_accomplishments (activity_id);

-- ---------- WACS -----------------------------------------------------

create table if not exists public.wacs_studies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  campus text not null,
  building text not null default '',
  start_date date not null,
  day_dates jsonb not null default '[]'::jsonb,
  conducted_by text not null default '',
  status text not null default 'Draft' check (status in ('Draft', 'Submitted')),
  submitted_at timestamptz,
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wacs_studies_campus_idx on public.wacs_studies (campus, start_date);

create table if not exists public.wacs_entries (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.wacs_studies (id) on delete cascade,
  item_code text not null,
  days jsonb not null default '[null,null,null,null,null]'::jsonb,
  specify text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (study_id, item_code)
);

create table if not exists public.waste_generation_logs (
  id uuid primary key default gen_random_uuid(),
  year integer not null check (year between 2000 and 2100),
  campus text not null,
  building text not null,
  classification text not null
    check (classification in ('Biodegradable', 'Recyclable', 'Residual Waste', 'Hazardous Waste', 'Special Waste')),
  month integer not null check (month between 1 and 12),
  amount_kg numeric check (amount_kg is null or amount_kg >= 0),
  source text not null default '',
  remarks text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (year, campus, building, classification, month)
);

-- ---------- Documents & audit ----------------------------------------

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null default '',
  file_name text not null,
  mime_type text not null default '',
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null,
  version integer not null default 1,
  linked_type text not null default ''
    check (linked_type in ('', 'aop_activity', 'wacs_study', 'pco_officer', 'compliance_record', 'incident_report')),
  linked_id text not null default '',
  campus text not null default '',
  uploaded_by text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists documents_link_idx on public.documents (linked_type, linked_id);
create index if not exists documents_category_idx on public.documents (category);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null default '',
  action text not null,
  entity text not null,
  entity_id text not null default '',
  summary text not null default '',
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------- New auth user → profile (role defaults to viewer) --------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
