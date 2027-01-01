-- Chạy trên dự án Supabase thật, sau migration 0015_services.sql.
-- provider-docs: giấy tờ gian hàng, riêng tư. Thư mục đầu là id chủ gian hàng. Chỉ chủ gian hàng và người duyệt đọc được.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('provider-docs','provider-docs',false,8388608,array['image/jpeg','image/png','image/webp','application/pdf']) on conflict (id) do nothing;
create policy provider_docs_upload on storage.objects for insert to authenticated
  with check (bucket_id='provider-docs' and (storage.foldername(name))[1]=auth.uid()::text);
create policy provider_docs_owner_read on storage.objects for select to authenticated
  using (bucket_id='provider-docs' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_service_staff()));
create policy provider_docs_owner_delete on storage.objects for delete to authenticated
  using (bucket_id='provider-docs' and (storage.foldername(name))[1]=auth.uid()::text);

-- provider-media: ảnh bìa và ảnh dịch vụ của gian hàng, công khai. Không bao giờ chứa ảnh giấy tờ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('provider-media','provider-media',true,2097152,array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy provider_media_upload on storage.objects for insert to authenticated
  with check (bucket_id='provider-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy provider_media_update on storage.objects for update to authenticated
  using (bucket_id='provider-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy provider_media_delete on storage.objects for delete to authenticated
  using (bucket_id='provider-media' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_service_staff()));
