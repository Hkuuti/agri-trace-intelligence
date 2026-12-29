-- AgriTrace Intelligence — Initial PostgreSQL Schema
-- All 20 core entities with UUID identifiers, foreign keys, constraints, indexes, and timestamps.

create extension if not exists pgcrypto;

-- 1. Profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  job_title text,
  default_organization_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Organizations (multi-tenant isolation boundary)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  org_type text not null check (
    org_type in ('cooperative_union', 'agribusiness', 'impact_fund', 'development_institution', 'platform_operator')
  ),
  country_code text,
  description text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_default_organization_fk
  foreign key (default_organization_id)
  references public.organizations(id)
  on delete set null;

-- 3. Organization Members (role-based access control)
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (
    role in (
      'super_admin',
      'org_admin',
      'operations_manager',
      'field_officer',
      'cooperative_manager',
      'investor',
      'read_only_analyst'
    )
  ),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, profile_id)
);

-- 4. Countries
create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  currency_code text not null,
  region_label text not null,
  created_at timestamptz not null default now()
);

-- 5. Regions
create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name text not null,
  code text not null,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  created_at timestamptz not null default now(),
  unique (country_id, name)
);

-- 6. Cooperatives
create table if not exists public.cooperatives (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  registration_number text not null,
  country_id uuid not null references public.countries(id),
  region_id uuid references public.regions(id) on delete set null,
  district text not null,
  primary_commodity text not null,
  verification_status text not null default 'pending_review' check (
    verification_status in ('unverified', 'pending_review', 'verified', 'rejected')
  ),
  member_count_target integer not null default 0 check (member_count_target >= 0),
  established_year integer check (established_year is null or (established_year >= 1900 and established_year <= 2100)),
  contact_name text,
  contact_email text,
  contact_phone text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, registration_number)
);

-- 7. Farmers
create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farmer_code text not null,
  full_name text not null,
  phone text,
  email text,
  gender text check (gender is null or gender in ('female', 'male', 'other', 'undisclosed')),
  country_id uuid not null references public.countries(id),
  region_id uuid references public.regions(id) on delete set null,
  district text not null,
  village text not null,
  farm_size_ha numeric(10, 4) not null default 0 check (farm_size_ha >= 0),
  primary_crop text not null,
  registration_date date not null default current_date,
  verification_status text not null default 'pending_review' check (
    verification_status in ('unverified', 'pending_review', 'verified', 'rejected')
  ),
  is_synthetic boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, farmer_code)
);

-- 8. Farms
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farm_code text not null,
  name text not null,
  country_id uuid not null references public.countries(id),
  region_id uuid references public.regions(id) on delete set null,
  district text not null,
  village text not null,
  latitude numeric(9, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  area_ha numeric(10, 4) not null default 0 check (area_ha >= 0),
  elevation_m integer,
  land_tenure_type text not null default 'customary' check (
    land_tenure_type in ('freehold', 'leasehold', 'customary', 'cooperative_allocation', 'undocumented')
  ),
  verification_status text not null default 'pending_review' check (
    verification_status in ('unverified', 'pending_review', 'verified', 'rejected')
  ),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, farm_code)
);

-- 9. Farm Boundaries (validated GeoJSON Polygon geometries + geodesic measurements)
create table if not exists public.farm_boundaries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farm_id uuid not null unique references public.farms(id) on delete cascade,
  geojson jsonb not null,
  calculated_area_ha numeric(10, 4) not null check (calculated_area_ha > 0),
  perimeter_m numeric(12, 2) not null check (perimeter_m > 0),
  centroid_lat numeric(9, 6) not null check (centroid_lat between -90 and 90),
  centroid_lng numeric(9, 6) not null check (centroid_lng between -180 and 180),
  capture_method text not null default 'web_digitized' check (
    capture_method in ('gps_walk', 'web_digitized', 'survey_import')
  ),
  accuracy_m numeric(6, 2),
  captured_by uuid references public.profiles(id) on delete set null,
  captured_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint farm_boundaries_geojson_type_check check (
    geojson ? 'type' and (geojson->>'type') in ('Polygon', 'MultiPolygon') and geojson ? 'coordinates'
  )
);

-- 10. Crops
create table if not exists public.crops (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  crop_type text not null,
  variety text,
  season text not null,
  planting_date date not null,
  expected_harvest_date date,
  actual_harvest_date date,
  cultivated_area_ha numeric(10, 4) not null check (cultivated_area_ha > 0),
  expected_yield_kg numeric(12, 2) not null default 0 check (expected_yield_kg >= 0),
  actual_yield_kg numeric(12, 2) check (actual_yield_kg is null or actual_yield_kg >= 0),
  crop_condition text not null default 'good' check (
    crop_condition in ('excellent', 'good', 'moderate_stress', 'poor', 'harvested')
  ),
  notes text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Production Records
create table if not exists public.production_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  crop_id uuid references public.crops(id) on delete set null,
  crop_type text not null,
  season text not null,
  harvest_date date not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  unit text not null check (unit in ('kg', 'metric_tons', 'bags_60kg')),
  normalized_kg numeric(12, 2) not null check (normalized_kg > 0),
  expected_quantity_kg numeric(12, 2) not null default 0 check (expected_quantity_kg >= 0),
  quality_grade text not null default 'Grade A',
  moisture_pct numeric(5, 2) check (moisture_pct is null or (moisture_pct >= 0 and moisture_pct <= 100)),
  notes text,
  recorded_by uuid references public.profiles(id) on delete set null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. Harvest Batches
create table if not exists public.harvest_batches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  batch_code text not null,
  crop_type text not null,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farmer_id uuid references public.farmers(id) on delete set null,
  farm_id uuid references public.farms(id) on delete set null,
  harvest_date date not null,
  quantity_kg numeric(12, 2) not null check (quantity_kg > 0),
  unit text not null default 'kg',
  collection_point text not null,
  processing_facility text,
  current_status text not null default 'harvest_registered' check (
    current_status in (
      'harvest_registered',
      'collected',
      'aggregated',
      'processed',
      'stored',
      'in_transit',
      'delivered'
    )
  ),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'pending_review', 'verified')
  ),
  qr_token text not null unique,
  public_summary_enabled boolean not null default true,
  is_synthetic boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, batch_code)
);

-- 13. Traceability Events
create table if not exists public.traceability_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  batch_id uuid not null references public.harvest_batches(id) on delete cascade,
  event_type text not null check (
    event_type in (
      'harvest_registration',
      'collection',
      'aggregation',
      'processing',
      'storage',
      'transportation',
      'delivery'
    )
  ),
  event_timestamp timestamptz not null default now(),
  location_name text not null,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  actor_name text not null,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  quantity_kg numeric(12, 2) not null check (quantity_kg > 0),
  notes text,
  evidence_document_id uuid,
  verification_state text not null default 'unverified' check (
    verification_state in ('unverified', 'field_confirmed', 'document_verified')
  ),
  offline_sync_id text,
  created_at timestamptz not null default now()
);

-- 14. Field Visits (with offline-first sync metadata)
create table if not exists public.field_visits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farmer_id uuid references public.farmers(id) on delete set null,
  farm_id uuid references public.farms(id) on delete set null,
  assigned_officer_id uuid references public.profiles(id) on delete set null,
  visit_type text not null check (
    visit_type in ('onboarding', 'routine_monitoring', 'pre_harvest', 'compliance_audit')
  ),
  scheduled_date date not null,
  completed_date date,
  status text not null default 'scheduled' check (
    status in ('scheduled', 'in_progress', 'completed', 'cancelled')
  ),
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  summary text,
  offline_sync_id text,
  sync_status text not null default 'synced' check (sync_status in ('synced', 'pending_sync', 'conflict')),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 15. Inspections
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  field_visit_id uuid references public.field_visits(id) on delete set null,
  cooperative_id uuid references public.cooperatives(id) on delete set null,
  farmer_id uuid references public.farmers(id) on delete set null,
  farm_id uuid references public.farms(id) on delete set null,
  inspector_id uuid references public.profiles(id) on delete set null,
  inspection_date date not null default current_date,
  checklist_json jsonb not null default '{}'::jsonb,
  observations text not null,
  overall_status text not null check (
    overall_status in ('passed', 'conditional', 'action_required', 'failed')
  ),
  gps_lat numeric(9, 6),
  gps_lng numeric(9, 6),
  photo_document_ids uuid[] not null default '{}',
  offline_sync_id text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16. Documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  category text not null check (
    category in (
      'farmer_id',
      'cooperative_registration',
      'farm_documentation',
      'certification',
      'inspection_report',
      'harvest_record',
      'field_photo'
    )
  ),
  entity_type text not null check (
    entity_type in ('farmer', 'cooperative', 'farm', 'batch', 'inspection', 'opportunity')
  ),
  entity_id uuid not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  access_level text not null default 'internal' check (
    access_level in ('internal', 'cooperative', 'investor_authorized', 'public_restricted')
  ),
  review_status text not null default 'pending' check (
    review_status in ('pending', 'approved', 'rejected', 'expired')
  ),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  expiry_date date,
  notes text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.traceability_events
  add constraint traceability_events_evidence_document_fk
  foreign key (evidence_document_id)
  references public.documents(id)
  on delete set null;

-- 17. Investment Opportunities
create table if not exists public.investment_opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cooperative_id uuid not null references public.cooperatives(id) on delete cascade,
  title text not null,
  summary text not null,
  country_id uuid not null references public.countries(id),
  primary_crop text not null,
  target_season text not null,
  status text not null default 'open_for_review' check (
    status in ('draft', 'open_for_review', 'under_diligence', 'archived')
  ),
  verified_farmer_count integer not null default 0 check (verified_farmer_count >= 0),
  estimated_production_kg numeric(12, 2) not null default 0 check (estimated_production_kg >= 0),
  documented_hectares numeric(10, 2) not null default 0 check (documented_hectares >= 0),
  data_disclosure_notes text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 18. Due Diligence Assessments
create table if not exists public.due_diligence_assessments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cooperative_id uuid not null references public.cooperatives(id) on delete cascade,
  opportunity_id uuid references public.investment_opportunities(id) on delete set null,
  assessor_id uuid references public.profiles(id) on delete set null,
  assessment_date date not null default current_date,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'needs_evidence')),
  farmer_registration_score numeric(5, 2) not null check (farmer_registration_score between 0 and 100),
  cooperative_docs_score numeric(5, 2) not null check (cooperative_docs_score between 0 and 100),
  farm_location_score numeric(5, 2) not null check (farm_location_score between 0 and 100),
  boundary_availability_score numeric(5, 2) not null check (boundary_availability_score between 0 and 100),
  production_evidence_score numeric(5, 2) not null check (production_evidence_score between 0 and 100),
  harvest_docs_score numeric(5, 2) not null check (harvest_docs_score between 0 and 100),
  traceability_coverage_score numeric(5, 2) not null check (traceability_coverage_score between 0 and 100),
  inspection_records_score numeric(5, 2) not null check (inspection_records_score between 0 and 100),
  overall_completeness_pct numeric(5, 2) not null check (overall_completeness_pct between 0 and 100),
  checklist_breakdown jsonb not null default '[]'::jsonb,
  missing_requirements jsonb not null default '[]'::jsonb,
  unverified_requirements jsonb not null default '[]'::jsonb,
  completed_requirements jsonb not null default '[]'::jsonb,
  methodology_note text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 19. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  recipient_profile_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  category text not null check (
    category in ('verification', 'document_expiry', 'traceability', 'field_ops', 'due_diligence', 'system')
  ),
  link_href text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 20. Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Performance Indexes
create index if not exists idx_org_members_profile on public.organization_members(profile_id, organization_id);
create index if not exists idx_cooperatives_org_country on public.cooperatives(organization_id, country_id);
create index if not exists idx_farmers_org_coop on public.farmers(organization_id, cooperative_id);
create index if not exists idx_farmers_org_status on public.farmers(organization_id, verification_status);
create index if not exists idx_farms_org_farmer on public.farms(organization_id, farmer_id);
create index if not exists idx_farms_org_coop on public.farms(organization_id, cooperative_id);
create index if not exists idx_farm_boundaries_org on public.farm_boundaries(organization_id, farm_id);
create index if not exists idx_crops_org_farm on public.crops(organization_id, farm_id);
create index if not exists idx_production_org_season on public.production_records(organization_id, season, harvest_date);
create index if not exists idx_batches_org_status on public.harvest_batches(organization_id, current_status);
create index if not exists idx_batches_qr_token on public.harvest_batches(qr_token);
create index if not exists idx_trace_events_batch on public.traceability_events(batch_id, event_timestamp);
create index if not exists idx_field_visits_org_status on public.field_visits(organization_id, status, scheduled_date);
create index if not exists idx_inspections_org_farm on public.inspections(organization_id, farm_id);
create index if not exists idx_documents_org_entity on public.documents(organization_id, entity_type, entity_id);
create index if not exists idx_documents_expiry on public.documents(organization_id, expiry_date);
create index if not exists idx_opportunities_org on public.investment_opportunities(organization_id, status);
create index if not exists idx_diligence_org_coop on public.due_diligence_assessments(organization_id, cooperative_id);
create index if not exists idx_notifications_recipient on public.notifications(organization_id, recipient_profile_id, is_read);
create index if not exists idx_audit_logs_org_created on public.audit_logs(organization_id, created_at desc);
