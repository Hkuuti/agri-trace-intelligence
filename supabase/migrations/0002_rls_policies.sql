-- AgriTrace Intelligence — Row Level Security (RLS) & Multi-Tenant Authorization Policies

-- Helper: Check if current user is an active member of an organization
create or replace function public.auth_is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.profile_id = auth.uid()
      and om.status = 'active'
  );
$$;

-- Helper: Get current user's role in an organization
create or replace function public.auth_org_role(p_org_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select om.role
  from public.organization_members om
  where om.organization_id = p_org_id
    and om.profile_id = auth.uid()
    and om.status = 'active'
  limit 1;
$$;

-- Helper: Check if current user has any of the specified roles in an organization
create or replace function public.auth_has_org_role(p_org_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.profile_id = auth.uid()
      and om.status = 'active'
      and om.role = any(p_roles)
  );
$$;

-- Enable RLS on all 20 tables
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.countries enable row level security;
alter table public.regions enable row level security;
alter table public.cooperatives enable row level security;
alter table public.farmers enable row level security;
alter table public.farms enable row level security;
alter table public.farm_boundaries enable row level security;
alter table public.crops enable row level security;
alter table public.production_records enable row level security;
alter table public.harvest_batches enable row level security;
alter table public.traceability_events enable row level security;
alter table public.field_visits enable row level security;
alter table public.inspections enable row level security;
alter table public.documents enable row level security;
alter table public.investment_opportunities enable row level security;
alter table public.due_diligence_assessments enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- Reference tables: countries & regions readable by authenticated users
create policy "countries_select_authenticated" on public.countries
  for select to authenticated using (true);
create policy "regions_select_authenticated" on public.regions
  for select to authenticated using (true);

-- Profiles: users can view profiles in shared orgs and update own profile
create policy "profiles_select_own_or_org" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1 from public.organization_members om1
      join public.organization_members om2 on om1.organization_id = om2.organization_id
      where om1.profile_id = auth.uid() and om2.profile_id = profiles.id and om1.status = 'active'
    )
  );

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Organizations: members can view their organizations; super_admin/org_admin can update
create policy "organizations_select_member" on public.organizations
  for select to authenticated
  using (public.auth_is_org_member(id));

create policy "organizations_insert_authenticated" on public.organizations
  for insert to authenticated
  with check (true);

create policy "organizations_update_admin" on public.organizations
  for update to authenticated
  using (public.auth_has_org_role(id, array['super_admin', 'org_admin']))
  with check (public.auth_has_org_role(id, array['super_admin', 'org_admin']));

-- Organization members
create policy "org_members_select_member" on public.organization_members
  for select to authenticated
  using (public.auth_is_org_member(organization_id));

create policy "org_members_manage_admin" on public.organization_members
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin']));

-- Cooperatives
create policy "cooperatives_select_member" on public.cooperatives
  for select to authenticated
  using (public.auth_is_org_member(organization_id));

create policy "cooperatives_write_ops" on public.cooperatives
  for insert to authenticated
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'cooperative_manager']));

create policy "cooperatives_update_ops" on public.cooperatives
  for update to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'cooperative_manager']));

create policy "cooperatives_delete_admin" on public.cooperatives
  for delete to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

-- Farmers: investors cannot directly query private farmer PII rows via raw table; operational roles & analysts can
create policy "farmers_select_authorized" on public.farmers
  for select to authenticated
  using (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager', 'read_only_analyst']
    )
  );

create policy "farmers_insert_field_ops" on public.farmers
  for insert to authenticated
  with check (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']
    )
  );

create policy "farmers_update_field_ops" on public.farmers
  for update to authenticated
  using (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']
    )
  )
  with check (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']
    )
  );

create policy "farmers_delete_admin" on public.farmers
  for delete to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

-- Farms & Farm Boundaries
create policy "farms_select_member" on public.farms
  for select to authenticated
  using (public.auth_is_org_member(organization_id));

create policy "farms_write_field_ops" on public.farms
  for insert to authenticated
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "farms_update_field_ops" on public.farms
  for update to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "farms_delete_admin" on public.farms
  for delete to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

create policy "farm_boundaries_select_member" on public.farm_boundaries
  for select to authenticated
  using (public.auth_is_org_member(organization_id));

create policy "farm_boundaries_write_field_ops" on public.farm_boundaries
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

-- Crops & Production Records
create policy "crops_select_member" on public.crops
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "crops_write_ops" on public.crops
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "production_select_member" on public.production_records
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "production_write_ops" on public.production_records
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

-- Harvest Batches & Traceability Events
create policy "batches_select_member" on public.harvest_batches
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "batches_write_ops" on public.harvest_batches
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "trace_events_select_member" on public.traceability_events
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "trace_events_write_ops" on public.traceability_events
  for insert to authenticated
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

-- Field Visits & Inspections
create policy "field_visits_select_ops" on public.field_visits
  for select to authenticated
  using (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager', 'read_only_analyst']
    )
  );

create policy "field_visits_write_ops" on public.field_visits
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "inspections_select_member" on public.inspections
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "inspections_write_ops" on public.inspections
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer']));

-- Documents: investors only see investor_authorized or public_restricted documents
create policy "documents_select_scoped" on public.documents
  for select to authenticated
  using (
    public.auth_is_org_member(organization_id)
    and (
      public.auth_org_role(organization_id) <> 'investor'
      or access_level in ('investor_authorized', 'public_restricted')
    )
  );

create policy "documents_insert_ops" on public.documents
  for insert to authenticated
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager', 'field_officer', 'cooperative_manager']));

create policy "documents_update_reviewers" on public.documents
  for update to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

create policy "documents_delete_admin" on public.documents
  for delete to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin']));

-- Investment Opportunities & Due Diligence Assessments
create policy "opportunities_select_member" on public.investment_opportunities
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "opportunities_write_admin_ops" on public.investment_opportunities
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

create policy "diligence_select_member" on public.due_diligence_assessments
  for select to authenticated using (public.auth_is_org_member(organization_id));

create policy "diligence_write_admin_ops" on public.due_diligence_assessments
  for all to authenticated
  using (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']))
  with check (public.auth_has_org_role(organization_id, array['super_admin', 'org_admin', 'operations_manager']));

-- Notifications
create policy "notifications_select_recipient" on public.notifications
  for select to authenticated
  using (
    public.auth_is_org_member(organization_id)
    and (recipient_profile_id is null or recipient_profile_id = auth.uid())
  );

create policy "notifications_update_recipient" on public.notifications
  for update to authenticated
  using (
    public.auth_is_org_member(organization_id)
    and (recipient_profile_id is null or recipient_profile_id = auth.uid())
  );

-- Audit Logs: immutable append-only for members, readable by admins/ops/analysts
create policy "audit_logs_select_authorized" on public.audit_logs
  for select to authenticated
  using (
    public.auth_has_org_role(
      organization_id,
      array['super_admin', 'org_admin', 'operations_manager', 'read_only_analyst']
    )
  );

create policy "audit_logs_insert_member" on public.audit_logs
  for insert to authenticated
  with check (public.auth_is_org_member(organization_id));
