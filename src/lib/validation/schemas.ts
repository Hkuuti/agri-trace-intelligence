import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid UUID identifier.");

export const verificationStatusSchema = z.enum([
  "unverified",
  "pending_review",
  "verified",
  "rejected",
]);

export const cooperativeInputSchema = z.object({
  name: z.string().trim().min(2, "Cooperative name must be at least 2 characters.").max(140),
  registration_number: z.string().trim().min(2).max(60),
  country_id: uuidSchema,
  region_id: uuidSchema.nullable().optional(),
  district: z.string().trim().min(2).max(100),
  primary_commodity: z.string().trim().min(2).max(80),
  verification_status: verificationStatusSchema.default("pending_review"),
  member_count_target: z.coerce.number().int().min(0).max(500000).default(0),
  established_year: z.coerce.number().int().min(1900).max(2100).nullable().optional(),
  contact_name: z.string().trim().max(120).nullable().optional(),
  contact_email: z.string().trim().email().nullable().optional().or(z.literal("")),
  contact_phone: z.string().trim().max(40).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  is_synthetic: z.boolean().default(false),
});

export const farmerInputSchema = z.object({
  cooperative_id: uuidSchema.nullable().optional(),
  farmer_code: z.string().trim().min(2).max(50),
  full_name: z.string().trim().min(2, "Full name is required.").max(140),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  gender: z.enum(["female", "male", "other", "undisclosed"]).nullable().optional(),
  country_id: uuidSchema,
  region_id: uuidSchema.nullable().optional(),
  district: z.string().trim().min(2).max(100),
  village: z.string().trim().min(2).max(100),
  farm_size_ha: z.coerce.number().min(0).max(10000),
  primary_crop: z.string().trim().min(2).max(80),
  registration_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  verification_status: verificationStatusSchema.default("pending_review"),
  is_synthetic: z.boolean().default(false),
});

export const farmInputSchema = z.object({
  farmer_id: uuidSchema,
  cooperative_id: uuidSchema.nullable().optional(),
  farm_code: z.string().trim().min(2).max(50),
  name: z.string().trim().min(2).max(140),
  country_id: uuidSchema,
  region_id: uuidSchema.nullable().optional(),
  district: z.string().trim().min(2).max(100),
  village: z.string().trim().min(2).max(100),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  area_ha: z.coerce.number().min(0).max(10000),
  elevation_m: z.coerce.number().int().min(-100).max(6000).nullable().optional(),
  land_tenure_type: z
    .enum(["freehold", "leasehold", "customary", "cooperative_allocation", "undocumented"])
    .default("customary"),
  verification_status: verificationStatusSchema.default("pending_review"),
  is_synthetic: z.boolean().default(false),
});

export const farmBoundaryInputSchema = z.object({
  farm_id: uuidSchema,
  geojson: z.object({
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(z.array(z.number()).min(2)).min(4)).min(1),
  }),
  capture_method: z.enum(["gps_walk", "web_digitized", "survey_import"]).default("web_digitized"),
  accuracy_m: z.coerce.number().min(0).max(500).nullable().optional(),
});

export const cropInputSchema = z.object({
  farm_id: uuidSchema,
  farmer_id: uuidSchema,
  cooperative_id: uuidSchema.nullable().optional(),
  crop_type: z.string().trim().min(2).max(80),
  variety: z.string().trim().max(80).nullable().optional(),
  season: z.string().trim().min(2).max(40),
  planting_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expected_harvest_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  actual_harvest_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  cultivated_area_ha: z.coerce.number().positive("Cultivated area must be greater than 0."),
  expected_yield_kg: z.coerce.number().min(0),
  actual_yield_kg: z.coerce.number().min(0).nullable().optional(),
  crop_condition: z
    .enum(["excellent", "good", "moderate_stress", "poor", "harvested"])
    .default("good"),
  notes: z.string().trim().max(500).nullable().optional(),
  is_synthetic: z.boolean().default(false),
});

export const productionInputSchema = z.object({
  cooperative_id: uuidSchema.nullable().optional(),
  farmer_id: uuidSchema,
  farm_id: uuidSchema,
  crop_id: uuidSchema.nullable().optional(),
  crop_type: z.string().trim().min(2).max(80),
  season: z.string().trim().min(2).max(40),
  harvest_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.coerce.number().positive("Quantity must be greater than 0."),
  unit: z.enum(["kg", "metric_tons", "bags_60kg"]),
  expected_quantity_kg: z.coerce.number().min(0).default(0),
  quality_grade: z.string().trim().min(1).max(40).default("Grade A"),
  moisture_pct: z.coerce.number().min(0).max(100).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  is_synthetic: z.boolean().default(false),
});

export const harvestBatchInputSchema = z.object({
  batch_code: z.string().trim().min(3).max(60),
  crop_type: z.string().trim().min(2).max(80),
  cooperative_id: uuidSchema.nullable().optional(),
  farmer_id: uuidSchema.nullable().optional(),
  farm_id: uuidSchema.nullable().optional(),
  harvest_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity_kg: z.coerce.number().positive(),
  unit: z.string().trim().min(1).max(20).default("kg"),
  collection_point: z.string().trim().min(2).max(140),
  processing_facility: z.string().trim().max(140).nullable().optional(),
  current_status: z
    .enum([
      "harvest_registered",
      "collected",
      "aggregated",
      "processed",
      "stored",
      "in_transit",
      "delivered",
    ])
    .default("harvest_registered"),
  verification_status: z.enum(["unverified", "pending_review", "verified"]).default("unverified"),
  public_summary_enabled: z.boolean().default(true),
  is_synthetic: z.boolean().default(false),
});

export const traceabilityEventInputSchema = z.object({
  batch_id: uuidSchema,
  event_type: z.enum([
    "harvest_registration",
    "collection",
    "aggregation",
    "processing",
    "storage",
    "transportation",
    "delivery",
  ]),
  event_timestamp: z.string().optional(),
  location_name: z.string().trim().min(2).max(140),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  actor_name: z.string().trim().min(2).max(120),
  quantity_kg: z.coerce.number().positive(),
  notes: z.string().trim().max(500).nullable().optional(),
  evidence_document_id: uuidSchema.nullable().optional(),
  verification_state: z
    .enum(["unverified", "field_confirmed", "document_verified"])
    .default("unverified"),
  offline_sync_id: z.string().max(80).nullable().optional(),
});

export const fieldVisitInputSchema = z.object({
  cooperative_id: uuidSchema.nullable().optional(),
  farmer_id: uuidSchema.nullable().optional(),
  farm_id: uuidSchema.nullable().optional(),
  visit_type: z.enum(["onboarding", "routine_monitoring", "pre_harvest", "compliance_audit"]),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  status: z.enum(["scheduled", "in_progress", "completed", "cancelled"]).default("scheduled"),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  summary: z.string().trim().max(800).nullable().optional(),
  offline_sync_id: z.string().max(80).nullable().optional(),
  sync_status: z.enum(["synced", "pending_sync", "conflict"]).default("synced"),
  is_synthetic: z.boolean().default(false),
});

export const inspectionInputSchema = z.object({
  field_visit_id: uuidSchema.nullable().optional(),
  cooperative_id: uuidSchema.nullable().optional(),
  farmer_id: uuidSchema.nullable().optional(),
  farm_id: uuidSchema.nullable().optional(),
  inspection_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checklist_json: z.record(z.union([z.boolean(), z.string()])).default({}),
  observations: z.string().trim().min(3, "Inspection observations are required.").max(1000),
  overall_status: z.enum(["passed", "conditional", "action_required", "failed"]),
  gps_lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  gps_lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  photo_document_ids: z.array(uuidSchema).default([]),
  offline_sync_id: z.string().max(80).nullable().optional(),
  is_synthetic: z.boolean().default(false),
});

export const documentInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z.enum([
    "farmer_id",
    "cooperative_registration",
    "farm_documentation",
    "certification",
    "inspection_report",
    "harvest_record",
    "field_photo",
  ]),
  entity_type: z.enum(["farmer", "cooperative", "farm", "batch", "inspection", "opportunity"]),
  entity_id: uuidSchema,
  access_level: z
    .enum(["internal", "cooperative", "investor_authorized", "public_restricted"])
    .default("internal"),
  expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const documentReviewSchema = z.object({
  review_status: z.enum(["pending", "approved", "rejected", "expired"]),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const opportunityInputSchema = z.object({
  cooperative_id: uuidSchema,
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(1200),
  country_id: uuidSchema,
  primary_crop: z.string().trim().min(2).max(80),
  target_season: z.string().trim().min(2).max(40),
  status: z.enum(["draft", "open_for_review", "under_diligence", "archived"]).default("open_for_review"),
  verified_farmer_count: z.coerce.number().int().min(0).default(0),
  estimated_production_kg: z.coerce.number().min(0).default(0),
  documented_hectares: z.coerce.number().min(0).default(0),
  data_disclosure_notes: z.string().trim().max(800).nullable().optional(),
  is_synthetic: z.boolean().default(false),
});

export const diligenceRunSchema = z.object({
  cooperative_id: uuidSchema,
  opportunity_id: uuidSchema.nullable().optional(),
});
