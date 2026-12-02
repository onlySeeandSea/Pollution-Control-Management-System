-- =====================================================================
-- Storage bucket for uploaded documents and supporting evidence.
-- Private bucket: files are downloaded through the authenticated client.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

drop policy if exists "documents_read" on storage.objects;
drop policy if exists "documents_insert" on storage.objects;
drop policy if exists "documents_update" on storage.objects;
drop policy if exists "documents_delete" on storage.objects;

create policy "documents_read" on storage.objects for select to authenticated
  using (bucket_id = 'documents');
create policy "documents_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.can_edit());
create policy "documents_update" on storage.objects for update to authenticated
  using (bucket_id = 'documents' and public.can_edit());
create policy "documents_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.can_edit());

-- After creating your first account, promote it to administrator:
--   update public.profiles set role = 'admin' where email = 'you@psu.edu.ph';
