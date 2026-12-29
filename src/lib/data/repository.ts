import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { assertPermission, canViewInvestorOnlyDocuments, hasPermission } from "@/lib/auth/rbac";
import {
  getUploadsDir,
  mutateLocalDb,
  readLocalDb,
  resetLocalDb,
} from "@/lib/data/local-store";
import {
  calculateCooperativeDueDiligence,
  normalizeProductionToKg,
} from "@/lib/domain/calculations";
import { computePolygonMetrics, validateGeoJsonPolygon } from "@/lib/geo/polygon-utils";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  AuditLog,
  AuthSession,
  Cooperative,
  Country,
  CropRecord,
  DocumentRecord,
  DueDiligenceAssessment,
  Farm,
  FarmBoundary,
  Farmer,
  FieldVisit,
  HarvestBatch,
  Inspection,
  InvestmentOpportunity,
  NotificationItem,
  OrganizationMember,
  ProductionRecord,
  Profile,
  PublicBatchVerification,
  Region,
  TraceabilityEvent,
} from "@/types/domain";
import type { z } from "zod";
import type {
  cooperativeInputSchema,
  cropInputSchema,
  diligenceRunSchema,
  documentInputSchema,
  documentReviewSchema,
  farmBoundaryInputSchema,
  farmInputSchema,
  farmerInputSchema,
  fieldVisitInputSchema,
  harvestBatchInputSchema,
  inspectionInputSchema,
  opportunityInputSchema,
  productionInputSchema,
  traceabilityEventInputSchema,
} from "@/lib/validation/schemas";

export interface WorkspaceSnapshot {
  countries: Country[];
  regions: Region[];
  cooperatives: Cooperative[];
  farmers: Farmer[];
  farms: Farm[];
  boundaries: FarmBoundary[];
  crops: CropRecord[];
  production: ProductionRecord[];
  batches: HarvestBatch[];
  events: TraceabilityEvent[];
  fieldVisits: FieldVisit[];
  inspections: Inspection[];
  documents: DocumentRecord[];
  opportunities: InvestmentOpportunity[];
  assessments: DueDiligenceAssessment[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  members: Array<OrganizationMember & { profile?: Profile }>;
}

function appendLocalAudit(
  session: AuthSession,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
  metadata: Record<string, unknown> = {}
) {
  return mutateLocalDb((db) => {
    db.audit_logs.unshift({
      id: crypto.randomUUID(),
      organization_id: session.organizationId,
      actor_profile_id: session.userId,
      actor_email: session.email,
      actor_role: session.role,
      action,
      entity_type: entityType,
      entity_id: entityId,
      summary,
      metadata_json: metadata,
      created_at: new Date().toISOString(),
    });
  });
}

async function appendSupabaseAudit(
  session: AuthSession,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
  metadata: Record<string, unknown> = {}
) {
  const supabase = await createSupabaseServerClient();
  await supabase.from("audit_logs").insert({
    organization_id: session.organizationId,
    actor_profile_id: session.userId,
    actor_email: session.email,
    actor_role: session.role,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    metadata_json: metadata,
  });
}

export async function getWorkspaceSnapshot(session: AuthSession): Promise<WorkspaceSnapshot> {
  assertPermission(session.role, "view_dashboard");
  const orgId = session.organizationId;
  const canViewFarmers = hasPermission(session.role, "view_farmers");
  const canViewFieldOps = hasPermission(session.role, "view_field_ops");
  const canViewAudit = hasPermission(session.role, "view_audit_logs");
  const investorDocFilter = canViewInvestorOnlyDocuments(session.role);

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const [
      countriesRes,
      regionsRes,
      coopsRes,
      farmersRes,
      farmsRes,
      boundariesRes,
      cropsRes,
      prodRes,
      batchesRes,
      eventsRes,
      visitsRes,
      inspectionsRes,
      docsRes,
      oppsRes,
      ddRes,
      notifRes,
      auditRes,
      membersRes,
    ] = await Promise.all([
      supabase.from("countries").select("*").order("name"),
      supabase.from("regions").select("*").order("name"),
      supabase.from("cooperatives").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      canViewFarmers
        ? supabase.from("farmers").select("*").eq("organization_id", orgId).order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as Farmer[] }),
      supabase.from("farms").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("farm_boundaries").select("*").eq("organization_id", orgId),
      supabase.from("crops").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("production_records").select("*").eq("organization_id", orgId).order("harvest_date", { ascending: false }),
      supabase.from("harvest_batches").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("traceability_events").select("*").eq("organization_id", orgId).order("event_timestamp", { ascending: true }),
      canViewFieldOps
        ? supabase.from("field_visits").select("*").eq("organization_id", orgId).order("scheduled_date", { ascending: false })
        : Promise.resolve({ data: [] as FieldVisit[] }),
      supabase.from("inspections").select("*").eq("organization_id", orgId).order("inspection_date", { ascending: false }),
      supabase.from("documents").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("investment_opportunities").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("due_diligence_assessments").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("notifications").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(25),
      canViewAudit
        ? supabase.from("audit_logs").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(100)
        : Promise.resolve({ data: [] as AuditLog[] }),
      supabase.from("organization_members").select("*, profiles(*)").eq("organization_id", orgId),
    ]);

    const docs = ((docsRes.data ?? []) as DocumentRecord[]).filter((d) =>
      investorDocFilter
        ? d.access_level === "investor_authorized" || d.access_level === "public_restricted"
        : true
    );

    return {
      countries: (countriesRes.data ?? []) as Country[],
      regions: (regionsRes.data ?? []) as Region[],
      cooperatives: (coopsRes.data ?? []) as Cooperative[],
      farmers: (farmersRes.data ?? []) as Farmer[],
      farms: (farmsRes.data ?? []) as Farm[],
      boundaries: (boundariesRes.data ?? []) as FarmBoundary[],
      crops: (cropsRes.data ?? []) as CropRecord[],
      production: (prodRes.data ?? []) as ProductionRecord[],
      batches: (batchesRes.data ?? []) as HarvestBatch[],
      events: (eventsRes.data ?? []) as TraceabilityEvent[],
      fieldVisits: (visitsRes.data ?? []) as FieldVisit[],
      inspections: (inspectionsRes.data ?? []) as Inspection[],
      documents: docs,
      opportunities: (oppsRes.data ?? []) as InvestmentOpportunity[],
      assessments: (ddRes.data ?? []) as DueDiligenceAssessment[],
      notifications: (notifRes.data ?? []) as NotificationItem[],
      auditLogs: (auditRes.data ?? []) as AuditLog[],
      members: ((membersRes.data ?? []) as Array<OrganizationMember & { profiles?: Profile }>).map(
        (m) => ({
          ...m,
          profile: m.profiles,
        })
      ),
    };
  }

  const db = readLocalDb();
  const documents = db.documents
    .filter((d) => d.organization_id === orgId)
    .filter((d) =>
      investorDocFilter
        ? d.access_level === "investor_authorized" || d.access_level === "public_restricted"
        : true
    );

  return {
    countries: db.countries,
    regions: db.regions,
    cooperatives: db.cooperatives.filter((c) => c.organization_id === orgId),
    farmers: canViewFarmers ? db.farmers.filter((f) => f.organization_id === orgId) : [],
    farms: db.farms.filter((f) => f.organization_id === orgId),
    boundaries: db.farm_boundaries.filter((b) => b.organization_id === orgId),
    crops: db.crops.filter((c) => c.organization_id === orgId),
    production: db.production_records.filter((p) => p.organization_id === orgId),
    batches: db.harvest_batches.filter((b) => b.organization_id === orgId),
    events: db.traceability_events.filter((e) => e.organization_id === orgId),
    fieldVisits: canViewFieldOps ? db.field_visits.filter((v) => v.organization_id === orgId) : [],
    inspections: db.inspections.filter((i) => i.organization_id === orgId),
    documents,
    opportunities: db.investment_opportunities.filter((o) => o.organization_id === orgId),
    assessments: db.due_diligence_assessments.filter((a) => a.organization_id === orgId),
    notifications: db.notifications.filter(
      (n) =>
        n.organization_id === orgId &&
        (n.recipient_profile_id === null || n.recipient_profile_id === session.userId)
    ),
    auditLogs: canViewAudit
      ? db.audit_logs.filter((a) => a.organization_id === orgId).slice(0, 100)
      : [],
    members: db.organization_members
      .filter((m) => m.organization_id === orgId)
      .map((m) => ({
        ...m,
        profile: db.profiles.find((p) => p.id === m.profile_id),
      })),
  };
}

export async function createCooperative(
  session: AuthSession,
  input: z.infer<typeof cooperativeInputSchema>
): Promise<Cooperative> {
  assertPermission(session.role, "write_cooperatives");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("cooperatives")
      .insert({
        ...input,
        contact_email: input.contact_email || null,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "COOPERATIVE_CREATED", "cooperative", data.id, `Registered cooperative ${data.name}`);
    return data as Cooperative;
  }

  const record: Cooperative = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    name: input.name,
    registration_number: input.registration_number,
    country_id: input.country_id,
    region_id: input.region_id ?? null,
    district: input.district,
    primary_commodity: input.primary_commodity,
    verification_status: input.verification_status,
    member_count_target: input.member_count_target,
    established_year: input.established_year ?? null,
    contact_name: input.contact_name ?? null,
    contact_email: input.contact_email || null,
    contact_phone: input.contact_phone ?? null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    const dup = db.cooperatives.some(
      (c) =>
        c.organization_id === session.organizationId &&
        c.registration_number.toLowerCase() === record.registration_number.toLowerCase()
    );
    if (dup) {
      throw new Error(`Registration number "${record.registration_number}" already exists.`);
    }
    db.cooperatives.unshift(record);
  });

  appendLocalAudit(session, "COOPERATIVE_CREATED", "cooperative", record.id, `Registered cooperative ${record.name}`);
  return record;
}

export async function createFarmer(
  session: AuthSession,
  input: z.infer<typeof farmerInputSchema>
): Promise<Farmer> {
  assertPermission(session.role, "write_farmers");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("farmers")
      .insert({
        ...input,
        email: input.email || null,
        organization_id: session.organizationId,
        created_by: session.userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "FARMER_CREATED", "farmer", data.id, `Registered farmer ${data.full_name} (${data.farmer_code})`);
    return data as Farmer;
  }

  const record: Farmer = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    cooperative_id: input.cooperative_id ?? null,
    farmer_code: input.farmer_code,
    full_name: input.full_name,
    phone: input.phone ?? null,
    email: input.email || null,
    gender: input.gender ?? null,
    country_id: input.country_id,
    region_id: input.region_id ?? null,
    district: input.district,
    village: input.village,
    farm_size_ha: input.farm_size_ha,
    primary_crop: input.primary_crop,
    registration_date: input.registration_date,
    verification_status: input.verification_status,
    is_synthetic: input.is_synthetic,
    created_by: session.userId,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    const dup = db.farmers.some(
      (f) =>
        f.organization_id === session.organizationId &&
        f.farmer_code.toLowerCase() === record.farmer_code.toLowerCase()
    );
    if (dup) {
      throw new Error(`Farmer ID "${record.farmer_code}" already exists in this organization.`);
    }
    db.farmers.unshift(record);
  });

  appendLocalAudit(session, "FARMER_CREATED", "farmer", record.id, `Registered farmer ${record.full_name} (${record.farmer_code})`);
  return record;
}

export async function updateFarmer(
  session: AuthSession,
  farmerId: string,
  patch: Partial<z.infer<typeof farmerInputSchema>>
): Promise<Farmer> {
  assertPermission(session.role, "write_farmers");

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("farmers")
      .update({ ...patch, email: patch.email === "" ? null : patch.email })
      .eq("id", farmerId)
      .eq("organization_id", session.organizationId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "FARMER_UPDATED", "farmer", farmerId, `Updated farmer ${data.full_name}`);
    return data as Farmer;
  }

  const updated = mutateLocalDb((db) => {
    const idx = db.farmers.findIndex(
      (f) => f.id === farmerId && f.organization_id === session.organizationId
    );
    if (idx === -1) throw new Error("Farmer not found.");
    const current = db.farmers[idx];
    const next: Farmer = {
      ...current,
      ...patch,
      email: patch.email === "" ? null : (patch.email ?? current.email),
      updated_at: new Date().toISOString(),
    };
    db.farmers[idx] = next;
    return next;
  });

  appendLocalAudit(session, "FARMER_UPDATED", "farmer", farmerId, `Updated farmer ${updated.full_name}`);
  return updated;
}

export async function deleteFarmer(session: AuthSession, farmerId: string): Promise<void> {
  assertPermission(session.role, "delete_farmers");

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from("farmers")
      .delete()
      .eq("id", farmerId)
      .eq("organization_id", session.organizationId);
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "FARMER_DELETED", "farmer", farmerId, `Deleted farmer record ${farmerId}`);
    return;
  }

  mutateLocalDb((db) => {
    const idx = db.farmers.findIndex(
      (f) => f.id === farmerId && f.organization_id === session.organizationId
    );
    if (idx === -1) throw new Error("Farmer not found.");
    db.farmers.splice(idx, 1);
    const removedFarms = db.farms
      .filter((fm) => fm.farmer_id === farmerId && fm.organization_id === session.organizationId)
      .map((fm) => fm.id);
    db.farms = db.farms.filter((fm) => !removedFarms.includes(fm.id));
    db.farm_boundaries = db.farm_boundaries.filter((b) => !removedFarms.includes(b.farm_id));
    db.crops = db.crops.filter((c) => c.farmer_id !== farmerId);
    db.production_records = db.production_records.filter((p) => p.farmer_id !== farmerId);
  });

  appendLocalAudit(session, "FARMER_DELETED", "farmer", farmerId, `Deleted farmer record ${farmerId}`);
}

export async function createFarm(
  session: AuthSession,
  input: z.infer<typeof farmInputSchema>
): Promise<Farm> {
  assertPermission(session.role, "write_farms");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("farms")
      .insert({ ...input, organization_id: session.organizationId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "FARM_CREATED", "farm", data.id, `Registered farm ${data.name} (${data.farm_code})`);
    return data as Farm;
  }

  const record: Farm = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    farmer_id: input.farmer_id,
    cooperative_id: input.cooperative_id ?? null,
    farm_code: input.farm_code,
    name: input.name,
    country_id: input.country_id,
    region_id: input.region_id ?? null,
    district: input.district,
    village: input.village,
    latitude: input.latitude,
    longitude: input.longitude,
    area_ha: input.area_ha,
    elevation_m: input.elevation_m ?? null,
    land_tenure_type: input.land_tenure_type,
    verification_status: input.verification_status,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    const farmerExists = db.farmers.some(
      (f) => f.id === input.farmer_id && f.organization_id === session.organizationId
    );
    if (!farmerExists) throw new Error("Associated farmer does not exist in this organization.");
    db.farms.unshift(record);
  });

  appendLocalAudit(session, "FARM_CREATED", "farm", record.id, `Registered farm ${record.name} (${record.farm_code})`);
  return record;
}

export async function upsertFarmBoundary(
  session: AuthSession,
  input: z.infer<typeof farmBoundaryInputSchema>
): Promise<FarmBoundary> {
  assertPermission(session.role, "write_boundaries");
  const validatedPolygon = validateGeoJsonPolygon(input.geojson);
  const metrics = computePolygonMetrics(validatedPolygon);
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("farm_boundaries")
      .upsert(
        {
          organization_id: session.organizationId,
          farm_id: input.farm_id,
          geojson: validatedPolygon,
          calculated_area_ha: metrics.calculated_area_ha,
          perimeter_m: metrics.perimeter_m,
          centroid_lat: metrics.centroid_lat,
          centroid_lng: metrics.centroid_lng,
          capture_method: input.capture_method,
          accuracy_m: input.accuracy_m ?? null,
          captured_by: session.userId,
        },
        { onConflict: "farm_id" }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase
      .from("farms")
      .update({ area_ha: metrics.calculated_area_ha })
      .eq("id", input.farm_id)
      .eq("organization_id", session.organizationId);

    await appendSupabaseAudit(
      session,
      "FARM_BOUNDARY_SAVED",
      "farm_boundary",
      data.id,
      `Saved farm boundary (${metrics.calculated_area_ha} ha)`
    );
    return data as FarmBoundary;
  }

  const saved = mutateLocalDb((db) => {
    const farm = db.farms.find(
      (f) => f.id === input.farm_id && f.organization_id === session.organizationId
    );
    if (!farm) throw new Error("Farm not found in this organization.");
    farm.area_ha = metrics.calculated_area_ha;
    farm.latitude = metrics.centroid_lat;
    farm.longitude = metrics.centroid_lng;
    farm.updated_at = now;

    const existingIdx = db.farm_boundaries.findIndex(
      (b) => b.farm_id === input.farm_id && b.organization_id === session.organizationId
    );
    const boundary: FarmBoundary = {
      id: existingIdx >= 0 ? db.farm_boundaries[existingIdx].id : crypto.randomUUID(),
      organization_id: session.organizationId,
      farm_id: input.farm_id,
      geojson: validatedPolygon,
      calculated_area_ha: metrics.calculated_area_ha,
      perimeter_m: metrics.perimeter_m,
      centroid_lat: metrics.centroid_lat,
      centroid_lng: metrics.centroid_lng,
      capture_method: input.capture_method,
      accuracy_m: input.accuracy_m ?? null,
      captured_by: session.userId,
      captured_at: existingIdx >= 0 ? db.farm_boundaries[existingIdx].captured_at : now,
      updated_at: now,
    };
    if (existingIdx >= 0) {
      db.farm_boundaries[existingIdx] = boundary;
    } else {
      db.farm_boundaries.unshift(boundary);
    }
    return boundary;
  });

  appendLocalAudit(
    session,
    "FARM_BOUNDARY_SAVED",
    "farm_boundary",
    saved.id,
    `Saved farm boundary (${metrics.calculated_area_ha} ha)`
  );
  return saved;
}

export async function createCropRecord(
  session: AuthSession,
  input: z.infer<typeof cropInputSchema>
): Promise<CropRecord> {
  assertPermission(session.role, "write_crops");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("crops")
      .insert({
        ...input,
        expected_harvest_date: input.expected_harvest_date || null,
        actual_harvest_date: input.actual_harvest_date || null,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "CROP_REGISTERED", "crop", data.id, `Registered ${data.crop_type} (${data.season})`);
    return data as CropRecord;
  }

  const record: CropRecord = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    farm_id: input.farm_id,
    farmer_id: input.farmer_id,
    cooperative_id: input.cooperative_id ?? null,
    crop_type: input.crop_type,
    variety: input.variety ?? null,
    season: input.season,
    planting_date: input.planting_date,
    expected_harvest_date: input.expected_harvest_date || null,
    actual_harvest_date: input.actual_harvest_date || null,
    cultivated_area_ha: input.cultivated_area_ha,
    expected_yield_kg: input.expected_yield_kg,
    actual_yield_kg: input.actual_yield_kg ?? null,
    crop_condition: input.crop_condition,
    notes: input.notes ?? null,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.crops.unshift(record);
  });
  appendLocalAudit(session, "CROP_REGISTERED", "crop", record.id, `Registered ${record.crop_type} (${record.season})`);
  return record;
}

export async function createProductionRecord(
  session: AuthSession,
  input: z.infer<typeof productionInputSchema>
): Promise<ProductionRecord> {
  assertPermission(session.role, "write_production");
  const normalizedKg = normalizeProductionToKg(input.quantity, input.unit);
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("production_records")
      .insert({
        ...input,
        normalized_kg: normalizedKg,
        recorded_by: session.userId,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "PRODUCTION_RECORDED", "production_record", data.id, `Recorded ${normalizedKg} kg of ${data.crop_type}`);
    return data as ProductionRecord;
  }

  const record: ProductionRecord = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    cooperative_id: input.cooperative_id ?? null,
    farmer_id: input.farmer_id,
    farm_id: input.farm_id,
    crop_id: input.crop_id ?? null,
    crop_type: input.crop_type,
    season: input.season,
    harvest_date: input.harvest_date,
    quantity: input.quantity,
    unit: input.unit,
    normalized_kg: normalizedKg,
    expected_quantity_kg: input.expected_quantity_kg,
    quality_grade: input.quality_grade,
    moisture_pct: input.moisture_pct ?? null,
    notes: input.notes ?? null,
    recorded_by: session.userId,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.production_records.unshift(record);
  });
  appendLocalAudit(session, "PRODUCTION_RECORDED", "production_record", record.id, `Recorded ${normalizedKg} kg of ${record.crop_type}`);
  return record;
}

export async function createHarvestBatch(
  session: AuthSession,
  input: z.infer<typeof harvestBatchInputSchema>
): Promise<HarvestBatch> {
  assertPermission(session.role, "write_traceability");
  const now = new Date().toISOString();
  const qrToken = `AT-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("harvest_batches")
      .insert({
        ...input,
        qr_token: qrToken,
        created_by: session.userId,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "HARVEST_BATCH_CREATED", "harvest_batch", data.id, `Created batch ${data.batch_code}`);
    return data as HarvestBatch;
  }

  const record: HarvestBatch = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    batch_code: input.batch_code,
    crop_type: input.crop_type,
    cooperative_id: input.cooperative_id ?? null,
    farmer_id: input.farmer_id ?? null,
    farm_id: input.farm_id ?? null,
    harvest_date: input.harvest_date,
    quantity_kg: input.quantity_kg,
    unit: input.unit,
    collection_point: input.collection_point,
    processing_facility: input.processing_facility ?? null,
    current_status: input.current_status,
    verification_status: input.verification_status,
    qr_token: qrToken,
    public_summary_enabled: input.public_summary_enabled,
    is_synthetic: input.is_synthetic,
    created_by: session.userId,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    const dup = db.harvest_batches.some(
      (b) =>
        b.organization_id === session.organizationId &&
        b.batch_code.toLowerCase() === record.batch_code.toLowerCase()
    );
    if (dup) throw new Error(`Batch code "${record.batch_code}" already exists.`);
    db.harvest_batches.unshift(record);
  });

  appendLocalAudit(session, "HARVEST_BATCH_CREATED", "harvest_batch", record.id, `Created batch ${record.batch_code}`);
  return record;
}

const EVENT_TO_BATCH_STATUS: Record<TraceabilityEvent["event_type"], HarvestBatch["current_status"]> = {
  harvest_registration: "harvest_registered",
  collection: "collected",
  aggregation: "aggregated",
  processing: "processed",
  storage: "stored",
  transportation: "in_transit",
  delivery: "delivered",
};

export async function addTraceabilityEvent(
  session: AuthSession,
  input: z.infer<typeof traceabilityEventInputSchema>
): Promise<TraceabilityEvent> {
  assertPermission(session.role, "write_traceability");
  const now = new Date().toISOString();
  const timestamp = input.event_timestamp || now;
  const nextStatus = EVENT_TO_BATCH_STATUS[input.event_type];

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("traceability_events")
      .insert({
        ...input,
        event_timestamp: timestamp,
        actor_profile_id: session.userId,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase
      .from("harvest_batches")
      .update({ current_status: nextStatus })
      .eq("id", input.batch_id)
      .eq("organization_id", session.organizationId);

    await appendSupabaseAudit(
      session,
      "TRACEABILITY_EVENT_LOGGED",
      "traceability_event",
      data.id,
      `Logged ${input.event_type} event at ${input.location_name}`
    );
    return data as TraceabilityEvent;
  }

  const event = mutateLocalDb((db) => {
    const batch = db.harvest_batches.find(
      (b) => b.id === input.batch_id && b.organization_id === session.organizationId
    );
    if (!batch) throw new Error("Harvest batch not found.");

    const record: TraceabilityEvent = {
      id: crypto.randomUUID(),
      organization_id: session.organizationId,
      batch_id: input.batch_id,
      event_type: input.event_type,
      event_timestamp: timestamp,
      location_name: input.location_name,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      actor_name: input.actor_name,
      actor_profile_id: session.userId,
      quantity_kg: input.quantity_kg,
      notes: input.notes ?? null,
      evidence_document_id: input.evidence_document_id ?? null,
      verification_state: input.verification_state,
      offline_sync_id: input.offline_sync_id ?? null,
      created_at: now,
    };
    db.traceability_events.push(record);
    batch.current_status = nextStatus;
    batch.updated_at = now;
    return record;
  });

  appendLocalAudit(
    session,
    "TRACEABILITY_EVENT_LOGGED",
    "traceability_event",
    event.id,
    `Logged ${input.event_type} event at ${input.location_name}`
  );
  return event;
}

export async function createFieldVisit(
  session: AuthSession,
  input: z.infer<typeof fieldVisitInputSchema>
): Promise<FieldVisit> {
  assertPermission(session.role, "write_field_ops");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("field_visits")
      .insert({
        ...input,
        completed_date: input.completed_date || null,
        assigned_officer_id: session.userId,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "FIELD_VISIT_LOGGED", "field_visit", data.id, `Scheduled/logged ${data.visit_type} visit`);
    return data as FieldVisit;
  }

  const record: FieldVisit = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    cooperative_id: input.cooperative_id ?? null,
    farmer_id: input.farmer_id ?? null,
    farm_id: input.farm_id ?? null,
    assigned_officer_id: session.userId,
    visit_type: input.visit_type,
    scheduled_date: input.scheduled_date,
    completed_date: input.completed_date || null,
    status: input.status,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    summary: input.summary ?? null,
    offline_sync_id: input.offline_sync_id ?? null,
    sync_status: input.sync_status,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.field_visits.unshift(record);
  });
  appendLocalAudit(session, "FIELD_VISIT_LOGGED", "field_visit", record.id, `Logged ${record.visit_type} field visit`);
  return record;
}

export async function createInspection(
  session: AuthSession,
  input: z.infer<typeof inspectionInputSchema>
): Promise<Inspection> {
  assertPermission(session.role, "write_field_ops");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("inspections")
      .insert({
        ...input,
        inspector_id: session.userId,
        organization_id: session.organizationId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "INSPECTION_RECORDED", "inspection", data.id, `Recorded farm inspection (${data.overall_status})`);
    return data as Inspection;
  }

  const record: Inspection = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    field_visit_id: input.field_visit_id ?? null,
    cooperative_id: input.cooperative_id ?? null,
    farmer_id: input.farmer_id ?? null,
    farm_id: input.farm_id ?? null,
    inspector_id: session.userId,
    inspection_date: input.inspection_date,
    checklist_json: input.checklist_json,
    observations: input.observations,
    overall_status: input.overall_status,
    gps_lat: input.gps_lat ?? null,
    gps_lng: input.gps_lng ?? null,
    photo_document_ids: input.photo_document_ids,
    offline_sync_id: input.offline_sync_id ?? null,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.inspections.unshift(record);
  });
  appendLocalAudit(session, "INSPECTION_RECORDED", "inspection", record.id, `Recorded farm inspection (${record.overall_status})`);
  return record;
}

export async function uploadDocumentRecord(
  session: AuthSession,
  input: z.infer<typeof documentInputSchema>,
  fileInfo: { fileName: string; mimeType: string; buffer: Buffer }
): Promise<DocumentRecord> {
  assertPermission(session.role, "upload_documents");
  const now = new Date().toISOString();
  const safeName = fileInfo.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${session.organizationId}/${input.entity_type}/${Date.now()}-${safeName}`;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from("agritrace-documents")
      .upload(storagePath, fileInfo.buffer, { contentType: fileInfo.mimeType });
    if (uploadError) throw new Error(uploadError.message);

    const { data, error } = await supabase
      .from("documents")
      .insert({
        ...input,
        expiry_date: input.expiry_date || null,
        organization_id: session.organizationId,
        storage_path: storagePath,
        file_name: fileInfo.fileName,
        mime_type: fileInfo.mimeType,
        file_size_bytes: fileInfo.buffer.byteLength,
        review_status: "pending",
        uploaded_by: session.userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await appendSupabaseAudit(session, "DOCUMENT_UPLOADED", "document", data.id, `Uploaded document "${data.title}"`);
    return data as DocumentRecord;
  }

  const fullUploadPath = path.join(getUploadsDir(), storagePath);
  fs.mkdirSync(path.dirname(fullUploadPath), { recursive: true });
  fs.writeFileSync(fullUploadPath, fileInfo.buffer);

  const record: DocumentRecord = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    title: input.title,
    category: input.category,
    entity_type: input.entity_type,
    entity_id: input.entity_id,
    storage_path: storagePath,
    file_name: fileInfo.fileName,
    mime_type: fileInfo.mimeType,
    file_size_bytes: fileInfo.buffer.byteLength,
    access_level: input.access_level,
    review_status: "pending",
    reviewed_by: null,
    reviewed_at: null,
    expiry_date: input.expiry_date || null,
    notes: input.notes ?? null,
    uploaded_by: session.userId,
    is_synthetic: false,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.documents.unshift(record);
  });
  appendLocalAudit(session, "DOCUMENT_UPLOADED", "document", record.id, `Uploaded document "${record.title}"`);
  return record;
}

export async function reviewDocumentRecord(
  session: AuthSession,
  documentId: string,
  input: z.infer<typeof documentReviewSchema>
): Promise<DocumentRecord> {
  assertPermission(session.role, "review_documents");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("documents")
      .update({
        review_status: input.review_status,
        notes: input.notes ?? null,
        reviewed_by: session.userId,
        reviewed_at: now,
      })
      .eq("id", documentId)
      .eq("organization_id", session.organizationId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "DOCUMENT_REVIEWED", "document", documentId, `Marked document "${data.title}" as ${input.review_status}`);
    return data as DocumentRecord;
  }

  const updated = mutateLocalDb((db) => {
    const doc = db.documents.find(
      (d) => d.id === documentId && d.organization_id === session.organizationId
    );
    if (!doc) throw new Error("Document not found.");
    doc.review_status = input.review_status;
    doc.notes = input.notes ?? doc.notes;
    doc.reviewed_by = session.userId;
    doc.reviewed_at = now;
    doc.updated_at = now;
    return doc;
  });

  appendLocalAudit(session, "DOCUMENT_REVIEWED", "document", documentId, `Marked document "${updated.title}" as ${input.review_status}`);
  return updated;
}

export async function createOpportunity(
  session: AuthSession,
  input: z.infer<typeof opportunityInputSchema>
): Promise<InvestmentOpportunity> {
  assertPermission(session.role, "manage_opportunities");
  const now = new Date().toISOString();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("investment_opportunities")
      .insert({ ...input, organization_id: session.organizationId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(session, "OPPORTUNITY_CREATED", "investment_opportunity", data.id, `Created opportunity profile "${data.title}"`);
    return data as InvestmentOpportunity;
  }

  const record: InvestmentOpportunity = {
    id: crypto.randomUUID(),
    organization_id: session.organizationId,
    cooperative_id: input.cooperative_id,
    title: input.title,
    summary: input.summary,
    country_id: input.country_id,
    primary_crop: input.primary_crop,
    target_season: input.target_season,
    status: input.status,
    verified_farmer_count: input.verified_farmer_count,
    estimated_production_kg: input.estimated_production_kg,
    documented_hectares: input.documented_hectares,
    data_disclosure_notes: input.data_disclosure_notes ?? null,
    is_synthetic: input.is_synthetic,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.investment_opportunities.unshift(record);
  });
  appendLocalAudit(session, "OPPORTUNITY_CREATED", "investment_opportunity", record.id, `Created opportunity profile "${record.title}"`);
  return record;
}

export async function runDueDiligenceAssessment(
  session: AuthSession,
  input: z.infer<typeof diligenceRunSchema>
): Promise<DueDiligenceAssessment> {
  assertPermission(session.role, "run_due_diligence");
  const snapshot = await getWorkspaceSnapshot(session);
  const cooperative = snapshot.cooperatives.find((c) => c.id === input.cooperative_id);
  if (!cooperative) {
    throw new Error("Cooperative not found in current organization.");
  }

  const computed = calculateCooperativeDueDiligence({
    organizationId: session.organizationId,
    cooperative,
    opportunityId: input.opportunity_id ?? null,
    assessorId: session.userId,
    farmers: snapshot.farmers,
    farms: snapshot.farms,
    boundaries: snapshot.boundaries,
    production: snapshot.production,
    batches: snapshot.batches,
    events: snapshot.events,
    inspections: snapshot.inspections,
    documents: snapshot.documents,
  });

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("due_diligence_assessments")
      .insert(computed)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await appendSupabaseAudit(
      session,
      "DUE_DILIGENCE_GENERATED",
      "due_diligence_assessment",
      data.id,
      `Generated due diligence assessment for ${cooperative.name} (${computed.overall_completeness_pct}%)`
    );
    return data as DueDiligenceAssessment;
  }

  const now = new Date().toISOString();
  const record: DueDiligenceAssessment = {
    id: crypto.randomUUID(),
    ...computed,
    created_at: now,
    updated_at: now,
  };

  mutateLocalDb((db) => {
    db.due_diligence_assessments.unshift(record);
  });
  appendLocalAudit(
    session,
    "DUE_DILIGENCE_GENERATED",
    "due_diligence_assessment",
    record.id,
    `Generated due diligence assessment for ${cooperative.name} (${computed.overall_completeness_pct}%)`
  );
  return record;
}

export async function getPublicBatchByToken(
  qrToken: string
): Promise<PublicBatchVerification | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_public_batch_verification", {
      p_qr_token: qrToken,
    });
    if (error || !data) return null;
    return data as PublicBatchVerification;
  }

  const db = readLocalDb();
  const batch = db.harvest_batches.find(
    (b) => b.qr_token === qrToken && b.public_summary_enabled
  );
  if (!batch) return null;

  const coop = db.cooperatives.find((c) => c.id === batch.cooperative_id);
  const country = coop ? db.countries.find((co) => co.id === coop.country_id) : null;
  const region = coop && coop.region_id ? db.regions.find((r) => r.id === coop.region_id) : null;
  const events = db.traceability_events
    .filter((e) => e.batch_id === batch.id)
    .sort((a, b) => a.event_timestamp.localeCompare(b.event_timestamp))
    .map((e) => ({
      event_type: e.event_type,
      event_timestamp: e.event_timestamp,
      location_name: e.location_name,
      quantity_kg: e.quantity_kg,
      verification_state: e.verification_state,
    }));

  return {
    batch_code: batch.batch_code,
    crop_type: batch.crop_type,
    harvest_date: batch.harvest_date,
    quantity_kg: batch.quantity_kg,
    unit: batch.unit,
    collection_point: batch.collection_point,
    processing_facility: batch.processing_facility,
    current_status: batch.current_status,
    verification_status: batch.verification_status,
    is_synthetic: batch.is_synthetic,
    cooperative_name: coop?.name ?? null,
    district: coop?.district ?? null,
    region_name: region?.name ?? null,
    country_name: country?.name ?? null,
    events,
  };
}

export async function resetSandboxDatabase(
  session: AuthSession,
  mode: "synthetic_demo" | "empty"
): Promise<void> {
  assertPermission(session.role, "manage_organization");
  if (session.mode !== "local_sandbox") {
    throw new Error("Database reset is restricted to Local Sandbox Mode.");
  }
  resetLocalDb(mode);
  appendLocalAudit(
    session,
    "SANDBOX_DATABASE_RESET",
    "organization",
    session.organizationId,
    `Reset local sandbox database to "${mode}" state.`
  );
}
