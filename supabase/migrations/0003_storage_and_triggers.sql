-- AgriTrace Intelligence — Storage Policies, Triggers, and Restricted Public Verification RPC

-- Automatic updated_at timestamp trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'organizations',
    'organization_members',
    'cooperatives',
    'farmers',
    'farms',
    'farm_boundaries',
    'crops',
    'production_records',
    'harvest_batches',
    'field_visits',
    'inspections',
    'documents',
    'investment_opportunities',
    'due_diligence_assessments'
  ]
  loop
    execute format(
      'drop trigger if exists trg_%I_updated_at on public.%I;
       create trigger trg_%I_updated_at
       before update on public.%I
       for each row execute function public.set_updated_at();',
      tbl, tbl, tbl, tbl
    );
  end loop;
end $$;

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Restricted public QR batch verification function (never exposes private farmer PII)
create or replace function public.get_public_batch_verification(p_qr_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_batch record;
  v_events jsonb;
begin
  select
    hb.id,
    hb.batch_code,
    hb.crop_type,
    hb.harvest_date,
    hb.quantity_kg,
    hb.unit,
    hb.collection_point,
    hb.processing_facility,
    hb.current_status,
    hb.verification_status,
    hb.public_summary_enabled,
    hb.is_synthetic,
    c.name as cooperative_name,
    c.district as cooperative_district,
    co.name as country_name,
    r.name as region_name
  into v_batch
  from public.harvest_batches hb
  left join public.cooperatives c on c.id = hb.cooperative_id
  left join public.countries co on co.id = c.country_id
  left join public.regions r on r.id = c.region_id
  where hb.qr_token = p_qr_token
    and hb.public_summary_enabled = true
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'event_type', te.event_type,
        'event_timestamp', te.event_timestamp,
        'location_name', te.location_name,
        'quantity_kg', te.quantity_kg,
        'verification_state', te.verification_state
      )
      order by te.event_timestamp asc
    ),
    '[]'::jsonb
  )
  into v_events
  from public.traceability_events te
  where te.batch_id = v_batch.id;

  return jsonb_build_object(
    'batch_code', v_batch.batch_code,
    'crop_type', v_batch.crop_type,
    'harvest_date', v_batch.harvest_date,
    'quantity_kg', v_batch.quantity_kg,
    'unit', v_batch.unit,
    'collection_point', v_batch.collection_point,
    'processing_facility', v_batch.processing_facility,
    'current_status', v_batch.current_status,
    'verification_status', v_batch.verification_status,
    'is_synthetic', v_batch.is_synthetic,
    'cooperative_name', v_batch.cooperative_name,
    'district', v_batch.cooperative_district,
    'region_name', v_batch.region_name,
    'country_name', v_batch.country_name,
    'events', v_events
  );
end;
$$;

grant execute on function public.get_public_batch_verification(text) to anon, authenticated;

-- Private storage bucket for AgriTrace documents and field photography
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'agritrace-documents',
  'agritrace-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/csv']
)
on conflict (id) do nothing;

-- Storage RLS: paths are structured as {organization_id}/{entity_type}/{filename}
create policy "agritrace_storage_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'agritrace-documents'
    and public.auth_is_org_member((storage.foldername(name))[1]::uuid)
  );

create policy "agritrace_storage_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'agritrace-documents'
    and public.auth_has_org_role(
      (storage.foldername(name))[1]::uuid,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']
    )
  );

create policy "agritrace_storage_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'agritrace-documents'
    and public.auth_has_org_role(
      (storage.foldername(name))[1]::uuid,
      array['super_admin', 'org_admin']
    )
  );
