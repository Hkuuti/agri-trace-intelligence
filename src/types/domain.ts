export type UserRole =
  | "super_admin"
  | "org_admin"
  | "operations_manager"
  | "field_officer"
  | "cooperative_manager"
  | "investor"
  | "read_only_analyst";

export type OrgType =
  | "cooperative_union"
  | "agribusiness"
  | "impact_fund"
  | "development_institution"
  | "platform_operator";

export type MemberStatus = "active" | "invited" | "suspended";

export type VerificationStatus = "unverified" | "pending_review" | "verified" | "rejected";

export type BatchStatus =
  | "harvest_registered"
  | "collected"
  | "aggregated"
  | "processed"
  | "stored"
  | "in_transit"
  | "delivered";

export type TraceabilityEventType =
  | "harvest_registration"
  | "collection"
  | "aggregation"
  | "processing"
  | "storage"
  | "transportation"
  | "delivery";

export type TraceabilityVerificationState =
  | "unverified"
  | "field_confirmed"
  | "document_verified";

export type ProductionUnit = "kg" | "metric_tons" | "bags_60kg";

export type CropCondition =
  | "excellent"
  | "good"
  | "moderate_stress"
  | "poor"
  | "harvested";

export type VisitType =
  | "onboarding"
  | "routine_monitoring"
  | "pre_harvest"
  | "compliance_audit";

export type VisitStatus = "scheduled" | "in_progress" | "completed" | "cancelled";

export type SyncStatus = "synced" | "pending_sync" | "conflict";

export type InspectionStatus = "passed" | "conditional" | "action_required" | "failed";

export type DocumentCategory =
  | "farmer_id"
  | "cooperative_registration"
  | "farm_documentation"
  | "certification"
  | "inspection_report"
  | "harvest_record"
  | "field_photo";

export type DocumentEntityType =
  | "farmer"
  | "cooperative"
  | "farm"
  | "batch"
  | "inspection"
  | "opportunity";

export type DocumentAccessLevel =
  | "internal"
  | "cooperative"
  | "investor_authorized"
  | "public_restricted";

export type DocumentReviewStatus = "pending" | "approved" | "rejected" | "expired";

export type OpportunityStatus = "draft" | "open_for_review" | "under_diligence" | "archived";

export type DiligenceStatus = "in_progress" | "completed" | "needs_evidence";

export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  default_organization_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  org_type: OrgType;
  country_code: string | null;
  description: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  profile_id: string;
  role: UserRole;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
}

export interface Country {
  id: string;
  code: string;
  name: string;
  currency_code: string;
  region_label: string;
  created_at: string;
}

export interface Region {
  id: string;
  country_id: string;
  name: string;
  code: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface Cooperative {
  id: string;
  organization_id: string;
  name: string;
  registration_number: string;
  country_id: string;
  region_id: string | null;
  district: string;
  primary_commodity: string;
  verification_status: VerificationStatus;
  member_count_target: number;
  established_year: number | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  latitude: number | null;
  longitude: number | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface Farmer {
  id: string;
  organization_id: string;
  cooperative_id: string | null;
  farmer_code: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  gender: "female" | "male" | "other" | "undisclosed" | null;
  country_id: string;
  region_id: string | null;
  district: string;
  village: string;
  farm_size_ha: number;
  primary_crop: string;
  registration_date: string;
  verification_status: VerificationStatus;
  is_synthetic: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Farm {
  id: string;
  organization_id: string;
  farmer_id: string;
  cooperative_id: string | null;
  farm_code: string;
  name: string;
  country_id: string;
  region_id: string | null;
  district: string;
  village: string;
  latitude: number;
  longitude: number;
  area_ha: number;
  elevation_m: number | null;
  land_tenure_type:
    | "freehold"
    | "leasehold"
    | "customary"
    | "cooperative_allocation"
    | "undocumented";
  verification_status: VerificationStatus;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface FarmBoundary {
  id: string;
  organization_id: string;
  farm_id: string;
  geojson: GeoJsonPolygon;
  calculated_area_ha: number;
  perimeter_m: number;
  centroid_lat: number;
  centroid_lng: number;
  capture_method: "gps_walk" | "web_digitized" | "survey_import";
  accuracy_m: number | null;
  captured_by: string | null;
  captured_at: string;
  updated_at: string;
}

export interface CropRecord {
  id: string;
  organization_id: string;
  farm_id: string;
  farmer_id: string;
  cooperative_id: string | null;
  crop_type: string;
  variety: string | null;
  season: string;
  planting_date: string;
  expected_harvest_date: string | null;
  actual_harvest_date: string | null;
  cultivated_area_ha: number;
  expected_yield_kg: number;
  actual_yield_kg: number | null;
  crop_condition: CropCondition;
  notes: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductionRecord {
  id: string;
  organization_id: string;
  cooperative_id: string | null;
  farmer_id: string;
  farm_id: string;
  crop_id: string | null;
  crop_type: string;
  season: string;
  harvest_date: string;
  quantity: number;
  unit: ProductionUnit;
  normalized_kg: number;
  expected_quantity_kg: number;
  quality_grade: string;
  moisture_pct: number | null;
  notes: string | null;
  recorded_by: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface HarvestBatch {
  id: string;
  organization_id: string;
  batch_code: string;
  crop_type: string;
  cooperative_id: string | null;
  farmer_id: string | null;
  farm_id: string | null;
  harvest_date: string;
  quantity_kg: number;
  unit: string;
  collection_point: string;
  processing_facility: string | null;
  current_status: BatchStatus;
  verification_status: Exclude<VerificationStatus, "rejected">;
  qr_token: string;
  public_summary_enabled: boolean;
  is_synthetic: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TraceabilityEvent {
  id: string;
  organization_id: string;
  batch_id: string;
  event_type: TraceabilityEventType;
  event_timestamp: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  actor_name: string;
  actor_profile_id: string | null;
  quantity_kg: number;
  notes: string | null;
  evidence_document_id: string | null;
  verification_state: TraceabilityVerificationState;
  offline_sync_id: string | null;
  created_at: string;
}

export interface FieldVisit {
  id: string;
  organization_id: string;
  cooperative_id: string | null;
  farmer_id: string | null;
  farm_id: string | null;
  assigned_officer_id: string | null;
  visit_type: VisitType;
  scheduled_date: string;
  completed_date: string | null;
  status: VisitStatus;
  latitude: number | null;
  longitude: number | null;
  summary: string | null;
  offline_sync_id: string | null;
  sync_status: SyncStatus;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface Inspection {
  id: string;
  organization_id: string;
  field_visit_id: string | null;
  cooperative_id: string | null;
  farmer_id: string | null;
  farm_id: string | null;
  inspector_id: string | null;
  inspection_date: string;
  checklist_json: Record<string, boolean | string>;
  observations: string;
  overall_status: InspectionStatus;
  gps_lat: number | null;
  gps_lng: number | null;
  photo_document_ids: string[];
  offline_sync_id: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentRecord {
  id: string;
  organization_id: string;
  title: string;
  category: DocumentCategory;
  entity_type: DocumentEntityType;
  entity_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  access_level: DocumentAccessLevel;
  review_status: DocumentReviewStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  expiry_date: string | null;
  notes: string | null;
  uploaded_by: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvestmentOpportunity {
  id: string;
  organization_id: string;
  cooperative_id: string;
  title: string;
  summary: string;
  country_id: string;
  primary_crop: string;
  target_season: string;
  status: OpportunityStatus;
  verified_farmer_count: number;
  estimated_production_kg: number;
  documented_hectares: number;
  data_disclosure_notes: string | null;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface DiligenceChecklistItem {
  dimension: string;
  score: number;
  status: "completed" | "partial" | "missing" | "unverified";
  evidence_summary: string;
  verified_count: number;
  total_count: number;
}

export interface DueDiligenceAssessment {
  id: string;
  organization_id: string;
  cooperative_id: string;
  opportunity_id: string | null;
  assessor_id: string | null;
  assessment_date: string;
  status: DiligenceStatus;
  farmer_registration_score: number;
  cooperative_docs_score: number;
  farm_location_score: number;
  boundary_availability_score: number;
  production_evidence_score: number;
  harvest_docs_score: number;
  traceability_coverage_score: number;
  inspection_records_score: number;
  overall_completeness_pct: number;
  checklist_breakdown: DiligenceChecklistItem[];
  missing_requirements: string[];
  unverified_requirements: string[];
  completed_requirements: string[];
  methodology_note: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  organization_id: string;
  recipient_profile_id: string | null;
  title: string;
  message: string;
  category:
    | "verification"
    | "document_expiry"
    | "traceability"
    | "field_ops"
    | "due_diligence"
    | "system";
  link_href: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  organization_id: string;
  actor_profile_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: UserRole;
  mode: "supabase" | "local_sandbox";
}

export interface PublicBatchVerification {
  batch_code: string;
  crop_type: string;
  harvest_date: string;
  quantity_kg: number;
  unit: string;
  collection_point: string;
  processing_facility: string | null;
  current_status: BatchStatus;
  verification_status: Exclude<VerificationStatus, "rejected">;
  is_synthetic: boolean;
  cooperative_name: string | null;
  district: string | null;
  region_name: string | null;
  country_name: string | null;
  events: Array<{
    event_type: TraceabilityEventType;
    event_timestamp: string;
    location_name: string;
    quantity_kg: number;
    verification_state: TraceabilityVerificationState;
  }>;
}
