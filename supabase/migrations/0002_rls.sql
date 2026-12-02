-- =====================================================================
-- Row Level Security
--   admin      : everything, incl. users and settings
--   pco        : view, create, edit, delete records, upload
--   personnel  : view, create, edit, upload (no delete)
--   viewer     : view and generate reports only
-- =====================================================================

create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'viewer');
$$;

create or replace function public.can_edit()
returns boolean language sql stable as $$ select public.app_role() in ('admin', 'pco', 'personnel'); $$;

create or replace function public.can_delete()
returns boolean language sql stable as $$ select public.app_role() in ('admin', 'pco'); $$;

create or replace function public.is_admin()
returns boolean language sql stable as $$ select public.app_role() = 'admin'; $$;

-- Record tables share the same policy set.
do $$
declare
  t text;
begin
  foreach t in array array[
    'pco_officers', 'pco_trainings', 'compliance_records', 'incident_reports', 'env_facilities',
    'aop_plans', 'aop_activities', 'aop_indicators', 'aop_accomplishments',
    'wacs_studies', 'wacs_entries', 'waste_generation_logs', 'documents'
  ]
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

-- Profiles: everyone signed in can read; only administrators change roles.
alter table public.profiles enable row level security;
drop policy if exists profiles_select on public.profiles;
drop policy if exists profiles_update on public.profiles;
drop policy if exists profiles_delete on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated using (public.is_admin());

-- Settings: readable by all signed-in users, editable by administrators.
alter table public.app_settings enable row level security;
drop policy if exists app_settings_select on public.app_settings;
drop policy if exists app_settings_write on public.app_settings;
create policy app_settings_select on public.app_settings for select to authenticated using (true);
create policy app_settings_write on public.app_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Audit log: append-only.
alter table public.audit_logs enable row level security;
drop policy if exists audit_logs_select on public.audit_logs;
drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_select on public.audit_logs for select to authenticated using (true);
create policy audit_logs_insert on public.audit_logs for insert to authenticated with check (public.can_edit() or public.is_admin());
