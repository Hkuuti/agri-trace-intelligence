import type {
  AuditLog,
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
  Organization,
  OrganizationMember,
  ProductionRecord,
  Profile,
  Region,
  TraceabilityEvent,
} from "@/types/domain";
import { computePolygonMetrics } from "@/lib/geo/polygon-utils";
import { calculateCooperativeDueDiligence } from "@/lib/domain/calculations";

export interface DatabaseState {
  profiles: Profile[];
  organizations: Organization[];
  organization_members: OrganizationMember[];
  countries: Country[];
  regions: Region[];
  cooperatives: Cooperative[];
  farmers: Farmer[];
  farms: Farm[];
  farm_boundaries: FarmBoundary[];
  crops: CropRecord[];
  production_records: ProductionRecord[];
  harvest_batches: HarvestBatch[];
  traceability_events: TraceabilityEvent[];
  field_visits: FieldVisit[];
  inspections: Inspection[];
  documents: DocumentRecord[];
  investment_opportunities: InvestmentOpportunity[];
  due_diligence_assessments: DueDiligenceAssessment[];
  notifications: NotificationItem[];
  audit_logs: AuditLog[];
}

export const DEMO_ORG_ID = "10000000-0000-4000-8000-000000000001";
export const DEMO_SECOND_ORG_ID = "10000000-0000-4000-8000-000000000002";

export const DEMO_USERS = {
  superAdmin: "20000000-0000-4000-8000-000000000001",
  orgAdmin: "20000000-0000-4000-8000-000000000002",
  opsManager: "20000000-0000-4000-8000-000000000003",
  fieldOfficer: "20000000-0000-4000-8000-000000000004",
  coopManager: "20000000-0000-4000-8000-000000000005",
  investor: "20000000-0000-4000-8000-000000000006",
  analyst: "20000000-0000-4000-8000-000000000007",
} as const;

export const COUNTRY_IDS = {
  KE: "30000000-0000-4000-8000-000000000001",
  RW: "30000000-0000-4000-8000-000000000002",
  UG: "30000000-0000-4000-8000-000000000003",
  TZ: "30000000-0000-4000-8000-000000000004",
  ET: "30000000-0000-4000-8000-000000000005",
} as const;

export const REGION_IDS = {
  KE_CENTRAL: "31000000-0000-4000-8000-000000000001",
  KE_RIFT: "31000000-0000-4000-8000-000000000002",
  KE_NYANZA: "31000000-0000-4000-8000-000000000003",
  RW_SOUTH: "31000000-0000-4000-8000-000000000004",
  RW_NORTH: "31000000-0000-4000-8000-000000000005",
  RW_WEST: "31000000-0000-4000-8000-000000000006",
} as const;

const NOW = "2026-12-20T09:00:00.000Z";

function makeRectPolygon(lat: number, lng: number, dLat: number, dLng: number) {
  return {
    type: "Polygon" as const,
    coordinates: [
      [
        [Number((lng - dLng).toFixed(6)), Number((lat - dLat).toFixed(6))],
        [Number((lng + dLng).toFixed(6)), Number((lat - dLat * 0.85).toFixed(6))],
        [Number((lng + dLng * 0.92).toFixed(6)), Number((lat + dLat).toFixed(6))],
        [Number((lng - dLng * 0.88).toFixed(6)), Number((lat + dLat * 0.9).toFixed(6))],
        [Number((lng - dLng).toFixed(6)), Number((lat - dLat).toFixed(6))],
      ],
    ],
  };
}

export function createBaseReferenceState(): Pick<
  DatabaseState,
  "profiles" | "organizations" | "organization_members" | "countries" | "regions"
> {
  const profiles: Profile[] = [
    {
      id: DEMO_USERS.superAdmin,
      full_name: "Amara Ochieng",
      email: "admin@agritrace-demo.org",
      phone: "+254700100001",
      job_title: "Platform Director",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.orgAdmin,
      full_name: "Jean-Paul Habimana",
      email: "org.admin@agritrace-demo.org",
      phone: "+250788100002",
      job_title: "Regional Organization Administrator",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.opsManager,
      full_name: "Grace Wanjiku",
      email: "operations@agritrace-demo.org",
      phone: "+254700100003",
      job_title: "Supply Chain Operations Manager",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.fieldOfficer,
      full_name: "Eric Nshimiyimana",
      email: "field@agritrace-demo.org",
      phone: "+250788100004",
      job_title: "Senior Field Agronomist",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.coopManager,
      full_name: "Samuel Kiprop",
      email: "coop@agritrace-demo.org",
      phone: "+254700100005",
      job_title: "Cooperative Society Manager",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.investor,
      full_name: "Claire Moreau",
      email: "investor@agritrace-demo.org",
      phone: "+41445001006",
      job_title: "Agricultural Impact Investment Analyst",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_USERS.analyst,
      full_name: "David Kamau",
      email: "analyst@agritrace-demo.org",
      phone: "+254700100007",
      job_title: "Monitoring & Evaluation Analyst",
      default_organization_id: DEMO_ORG_ID,
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const organizations: Organization[] = [
    {
      id: DEMO_ORG_ID,
      name: "East Africa Smallholder Traceability Network (Synthetic Demo)",
      slug: "ea-trace-demo",
      org_type: "cooperative_union",
      country_code: "KE",
      description:
        "Synthetic demonstration organization modeling multi-cooperative operations across Kenya and Rwanda.",
      is_synthetic: true,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: DEMO_SECOND_ORG_ID,
      name: "Great Lakes Agro-Export Consortium (Synthetic Tenant B)",
      slug: "gl-consortium-demo",
      org_type: "agribusiness",
      country_code: "RW",
      description:
        "Secondary tenant organization used to verify strict multi-tenant data isolation.",
      is_synthetic: true,
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const organization_members: OrganizationMember[] = [
    { id: "21000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.superAdmin, role: "super_admin", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.orgAdmin, role: "org_admin", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.opsManager, role: "operations_manager", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.fieldOfficer, role: "field_officer", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000005", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.coopManager, role: "cooperative_manager", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000006", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.investor, role: "investor", status: "active", created_at: NOW, updated_at: NOW },
    { id: "21000000-0000-4000-8000-000000000007", organization_id: DEMO_ORG_ID, profile_id: DEMO_USERS.analyst, role: "read_only_analyst", status: "active", created_at: NOW, updated_at: NOW },
  ];

  const countries: Country[] = [
    { id: COUNTRY_IDS.KE, code: "KE", name: "Kenya", currency_code: "KES", region_label: "East Africa", created_at: NOW },
    { id: COUNTRY_IDS.RW, code: "RW", name: "Rwanda", currency_code: "RWF", region_label: "East Africa", created_at: NOW },
    { id: COUNTRY_IDS.UG, code: "UG", name: "Uganda", currency_code: "UGX", region_label: "East Africa", created_at: NOW },
    { id: COUNTRY_IDS.TZ, code: "TZ", name: "Tanzania", currency_code: "TZS", region_label: "East Africa", created_at: NOW },
    { id: COUNTRY_IDS.ET, code: "ET", name: "Ethiopia", currency_code: "ETB", region_label: "East Africa", created_at: NOW },
  ];

  const regions: Region[] = [
    { id: REGION_IDS.KE_CENTRAL, country_id: COUNTRY_IDS.KE, name: "Central Highlands (Nyeri / Kirinyaga)", code: "KE-CEN", latitude: -0.4201, longitude: 37.0476, created_at: NOW },
    { id: REGION_IDS.KE_RIFT, country_id: COUNTRY_IDS.KE, name: "Rift Valley (Kericho / Nakuru)", code: "KE-RV", latitude: -0.3677, longitude: 35.2831, created_at: NOW },
    { id: REGION_IDS.KE_NYANZA, country_id: COUNTRY_IDS.KE, name: "Western Nyanza (Kisii)", code: "KE-NYZ", latitude: -0.6773, longitude: 34.7796, created_at: NOW },
    { id: REGION_IDS.RW_SOUTH, country_id: COUNTRY_IDS.RW, name: "Southern Province (Huye / Nyamagabe)", code: "RW-SOU", latitude: -2.5967, longitude: 29.7394, created_at: NOW },
    { id: REGION_IDS.RW_NORTH, country_id: COUNTRY_IDS.RW, name: "Northern Province (Rulindo / Musanze)", code: "RW-NOR", latitude: -1.6378, longitude: 29.9972, created_at: NOW },
    { id: REGION_IDS.RW_WEST, country_id: COUNTRY_IDS.RW, name: "Western Province (Karongi)", code: "RW-WES", latitude: -2.0672, longitude: 29.3497, created_at: NOW },
  ];

  return { profiles, organizations, organization_members, countries, regions };
}

export function createEmptyDatabaseState(): DatabaseState {
  const base = createBaseReferenceState();
  return {
    ...base,
    cooperatives: [],
    farmers: [],
    farms: [],
    farm_boundaries: [],
    crops: [],
    production_records: [],
    harvest_batches: [],
    traceability_events: [],
    field_visits: [],
    inspections: [],
    documents: [],
    investment_opportunities: [],
    due_diligence_assessments: [],
    notifications: [],
    audit_logs: [],
  };
}

export function createSyntheticDemoState(): DatabaseState {
  const base = createBaseReferenceState();

  const coops = {
    nyeriCoffee: "40000000-0000-4000-8000-000000000001",
    kerichoTea: "40000000-0000-4000-8000-000000000002",
    huyeCoffee: "40000000-0000-4000-8000-000000000003",
    rulindoHort: "40000000-0000-4000-8000-000000000004",
  };

  const cooperatives: Cooperative[] = [
    {
      id: coops.nyeriCoffee,
      organization_id: DEMO_ORG_ID,
      name: "Karatina Ridge Coffee Growers Cooperative (Synthetic)",
      registration_number: "SYN-KE-COOP-2018-041",
      country_id: COUNTRY_IDS.KE,
      region_id: REGION_IDS.KE_CENTRAL,
      district: "Nyeri",
      primary_commodity: "Coffee",
      verification_status: "verified",
      member_count_target: 420,
      established_year: 2018,
      contact_name: "Beatrice Muthoni",
      contact_email: "info@karatinaridge-demo.invalid",
      contact_phone: "+254700210001",
      latitude: -0.4832,
      longitude: 37.1274,
      is_synthetic: true,
      created_at: "2026-01-12T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: coops.kerichoTea,
      organization_id: DEMO_ORG_ID,
      name: "Kipkelion Highland Tea & Maize Society (Synthetic)",
      registration_number: "SYN-KE-COOP-2020-118",
      country_id: COUNTRY_IDS.KE,
      region_id: REGION_IDS.KE_RIFT,
      district: "Kericho",
      primary_commodity: "Tea",
      verification_status: "verified",
      member_count_target: 310,
      established_year: 2020,
      contact_name: "Peter Kipchoge",
      contact_email: "ops@kipkeliontea-demo.invalid",
      contact_phone: "+254700210002",
      latitude: -0.2035,
      longitude: 35.4694,
      is_synthetic: true,
      created_at: "2026-02-04T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: coops.huyeCoffee,
      organization_id: DEMO_ORG_ID,
      name: "Maraba Terrace Specialty Coffee Union (Synthetic)",
      registration_number: "SYN-RW-COOP-2019-077",
      country_id: COUNTRY_IDS.RW,
      region_id: REGION_IDS.RW_SOUTH,
      district: "Huye",
      primary_commodity: "Coffee",
      verification_status: "verified",
      member_count_target: 510,
      established_year: 2019,
      contact_name: "Chantal Mukamana",
      contact_email: "contact@marabaterrace-demo.invalid",
      contact_phone: "+250788210003",
      latitude: -2.5194,
      longitude: 29.6853,
      is_synthetic: true,
      created_at: "2026-02-18T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: coops.rulindoHort,
      organization_id: DEMO_ORG_ID,
      name: "Rulindo Agri-Chili & Cassava Cooperative (Synthetic)",
      registration_number: "SYN-RW-COOP-2022-203",
      country_id: COUNTRY_IDS.RW,
      region_id: REGION_IDS.RW_NORTH,
      district: "Rulindo",
      primary_commodity: "Chilies",
      verification_status: "pending_review",
      member_count_target: 185,
      established_year: 2022,
      contact_name: "Emmanuel Bizimana",
      contact_email: "admin@rulindochili-demo.invalid",
      contact_phone: "+250788210004",
      latitude: -1.7345,
      longitude: 29.9912,
      is_synthetic: true,
      created_at: "2026-03-22T08:00:00.000Z",
      updated_at: NOW,
    },
  ];

  const farmerIds = Array.from({ length: 10 }, (_, i) => `50000000-0000-4000-8000-00000000000${i === 9 ? "a" : i + 1}`);
  const farmers: Farmer[] = [
    { id: farmerIds[0], organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_code: "SYN-KE-001", full_name: "Wanjiru Mwangi (Synthetic)", phone: "+254711000101", email: null, gender: "female", country_id: COUNTRY_IDS.KE, region_id: REGION_IDS.KE_CENTRAL, district: "Nyeri", village: "Karatina West", farm_size_ha: 1.45, primary_crop: "Coffee", registration_date: "2026-01-18", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-01-18T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[1], organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_code: "SYN-KE-002", full_name: "Josephat Gacheru (Synthetic)", phone: "+254711000102", email: null, gender: "male", country_id: COUNTRY_IDS.KE, region_id: REGION_IDS.KE_CENTRAL, district: "Nyeri", village: "Mathira North", farm_size_ha: 2.10, primary_crop: "Coffee", registration_date: "2026-02-02", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-02-02T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[2], organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_code: "SYN-KE-003", full_name: "Esther Nyambura (Synthetic)", phone: "+254711000103", email: null, gender: "female", country_id: COUNTRY_IDS.KE, region_id: REGION_IDS.KE_CENTRAL, district: "Kirinyaga", village: "Kerugoya Slope", farm_size_ha: 1.20, primary_crop: "Coffee", registration_date: "2026-03-11", verification_status: "pending_review", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-03-11T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[3], organization_id: DEMO_ORG_ID, cooperative_id: coops.kerichoTea, farmer_code: "SYN-KE-004", full_name: "Daniel Cheruiyot (Synthetic)", phone: "+254711000104", email: null, gender: "male", country_id: COUNTRY_IDS.KE, region_id: REGION_IDS.KE_RIFT, district: "Kericho", village: "Kipkelion East", farm_size_ha: 2.65, primary_crop: "Tea", registration_date: "2026-04-06", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.coopManager, created_at: "2026-04-06T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[4], organization_id: DEMO_ORG_ID, cooperative_id: coops.kerichoTea, farmer_code: "SYN-KE-005", full_name: "Mercy Chebet (Synthetic)", phone: "+254711000105", email: null, gender: "female", country_id: COUNTRY_IDS.KE, region_id: REGION_IDS.KE_RIFT, district: "Kericho", village: "Litein Ridge", farm_size_ha: 1.85, primary_crop: "Maize", registration_date: "2026-05-14", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.coopManager, created_at: "2026-05-14T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[5], organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_code: "SYN-RW-001", full_name: "Claudine Uwimana (Synthetic)", phone: "+250788000201", email: null, gender: "female", country_id: COUNTRY_IDS.RW, region_id: REGION_IDS.RW_SOUTH, district: "Huye", village: "Maraba Sector", farm_size_ha: 1.15, primary_crop: "Coffee", registration_date: "2026-03-20", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-03-20T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[6], organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_code: "SYN-RW-002", full_name: "Bosco Ndayisaba (Synthetic)", phone: "+250788000202", email: null, gender: "male", country_id: COUNTRY_IDS.RW, region_id: REGION_IDS.RW_SOUTH, district: "Nyamagabe", village: "Gasaka Cell", farm_size_ha: 1.72, primary_crop: "Coffee", registration_date: "2026-06-09", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-06-09T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[7], organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_code: "SYN-RW-003", full_name: "Solange Mukandayisenga (Synthetic)", phone: "+250788000203", email: null, gender: "female", country_id: COUNTRY_IDS.RW, region_id: REGION_IDS.RW_SOUTH, district: "Huye", village: "Simbi Hill", farm_size_ha: 0.95, primary_crop: "Cocoa", registration_date: "2026-07-17", verification_status: "verified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-07-17T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[8], organization_id: DEMO_ORG_ID, cooperative_id: coops.rulindoHort, farmer_code: "SYN-RW-004", full_name: "Fidele Habiyaremye (Synthetic)", phone: "+250788000204", email: null, gender: "male", country_id: COUNTRY_IDS.RW, region_id: REGION_IDS.RW_NORTH, district: "Rulindo", village: "Base Valley", farm_size_ha: 1.38, primary_crop: "Chilies", registration_date: "2026-08-22", verification_status: "pending_review", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-08-22T08:00:00.000Z", updated_at: NOW },
    { id: farmerIds[9], organization_id: DEMO_ORG_ID, cooperative_id: coops.rulindoHort, farmer_code: "SYN-RW-005", full_name: "Vestine Nyirahabimana (Synthetic)", phone: "+250788000205", email: null, gender: "female", country_id: COUNTRY_IDS.RW, region_id: REGION_IDS.RW_NORTH, district: "Rulindo", village: "Bushoki", farm_size_ha: 1.60, primary_crop: "Cassava", registration_date: "2026-09-30", verification_status: "unverified", is_synthetic: true, created_by: DEMO_USERS.fieldOfficer, created_at: "2026-09-30T08:00:00.000Z", updated_at: NOW },
  ];

  const farmIds = Array.from({ length: 10 }, (_, i) => `60000000-0000-4000-8000-00000000000${i === 9 ? "a" : i + 1}`);
  const farmCoords: Array<[number, number, number, number]> = [
    [-0.4785, 37.1221, 0.00065, 0.0008],
    [-0.4612, 37.1384, 0.0008, 0.00095],
    [-0.4981, 37.2741, 0.0006, 0.00072],
    [-0.1984, 35.4622, 0.0009, 0.00105],
    [-0.5812, 35.1924, 0.00075, 0.00088],
    [-2.5152, 29.6811, 0.00058, 0.0007],
    [-2.4734, 29.5562, 0.00072, 0.00085],
    [-2.5419, 29.7014, 0.00052, 0.00064],
    [-1.7292, 29.9854, 0.00062, 0.00078],
    [-1.7511, 30.0128, 0.00068, 0.00082],
  ];

  const farms: Farm[] = farmers.map((f, idx) => {
    const [lat, lng] = farmCoords[idx];
    return {
      id: farmIds[idx],
      organization_id: DEMO_ORG_ID,
      farmer_id: f.id,
      cooperative_id: f.cooperative_id,
      farm_code: `FRM-${f.farmer_code}`,
      name: `${f.village} Plot ${idx + 1}`,
      country_id: f.country_id,
      region_id: f.region_id,
      district: f.district,
      village: f.village,
      latitude: lat,
      longitude: lng,
      area_ha: f.farm_size_ha,
      elevation_m: f.country_id === COUNTRY_IDS.KE ? 1720 + idx * 35 : 1680 + idx * 25,
      land_tenure_type: idx % 3 === 0 ? "freehold" : "customary",
      verification_status: f.verification_status,
      is_synthetic: true,
      created_at: f.created_at,
      updated_at: NOW,
    };
  });

  // Create boundary polygons for 8 of the 10 farms (leaving 2 unmapped to reflect realistic gaps)
  const farm_boundaries: FarmBoundary[] = farms.slice(0, 8).map((farm, idx) => {
    const [lat, lng, dLat, dLng] = farmCoords[idx];
    const geojson = makeRectPolygon(lat, lng, dLat, dLng);
    const metrics = computePolygonMetrics(geojson);
    farm.area_ha = metrics.calculated_area_ha;
    return {
      id: `61000000-0000-4000-8000-00000000000${idx + 1}`,
      organization_id: DEMO_ORG_ID,
      farm_id: farm.id,
      geojson,
      calculated_area_ha: metrics.calculated_area_ha,
      perimeter_m: metrics.perimeter_m,
      centroid_lat: metrics.centroid_lat,
      centroid_lng: metrics.centroid_lng,
      capture_method: idx % 2 === 0 ? "gps_walk" : "web_digitized",
      accuracy_m: idx % 2 === 0 ? 3.2 : 5.0,
      captured_by: DEMO_USERS.fieldOfficer,
      captured_at: farm.created_at,
      updated_at: NOW,
    };
  });

  const crops: CropRecord[] = [
    { id: "70000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, farm_id: farmIds[0], farmer_id: farmerIds[0], cooperative_id: coops.nyeriCoffee, crop_type: "Coffee", variety: "SL28 Arabica", season: "2026 Main", planting_date: "2024-03-15", expected_harvest_date: "2026-10-15", actual_harvest_date: "2026-10-20", cultivated_area_ha: farms[0].area_ha, expected_yield_kg: 2600, actual_yield_kg: 2480, crop_condition: "harvested", notes: "Shade-grown under Grevillea canopy.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, farm_id: farmIds[1], farmer_id: farmerIds[1], cooperative_id: coops.nyeriCoffee, crop_type: "Coffee", variety: "Ruiru 11", season: "2026 Main", planting_date: "2024-04-02", expected_harvest_date: "2026-10-25", actual_harvest_date: "2026-11-02", cultivated_area_ha: farms[1].area_ha, expected_yield_kg: 3400, actual_yield_kg: 3560, crop_condition: "harvested", notes: "Mulched terraces with drip irrigation.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, farm_id: farmIds[2], farmer_id: farmerIds[2], cooperative_id: coops.nyeriCoffee, crop_type: "Coffee", variety: "SL34 Arabica", season: "2026 Main", planting_date: "2024-05-10", expected_harvest_date: "2026-11-20", actual_harvest_date: null, cultivated_area_ha: farms[2].area_ha, expected_yield_kg: 1950, actual_yield_kg: null, crop_condition: "good", notes: "Late cherry ripening observed.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, farm_id: farmIds[3], farmer_id: farmerIds[3], cooperative_id: coops.kerichoTea, crop_type: "Tea", variety: "TRFK 6/8", season: "2026 Q3-Q4", planting_date: "2021-10-01", expected_harvest_date: "2026-11-15", actual_harvest_date: "2026-11-14", cultivated_area_ha: farms[3].area_ha, expected_yield_kg: 4800, actual_yield_kg: 4620, crop_condition: "excellent", notes: "Continuous bi-weekly plucking cycle.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000005", organization_id: DEMO_ORG_ID, farm_id: farmIds[4], farmer_id: farmerIds[4], cooperative_id: coops.kerichoTea, crop_type: "Maize", variety: "H614D", season: "2026 Long Rains", planting_date: "2026-03-22", expected_harvest_date: "2026-09-20", actual_harvest_date: "2026-09-28", cultivated_area_ha: farms[4].area_ha, expected_yield_kg: 5200, actual_yield_kg: 4950, crop_condition: "harvested", notes: "Post-harvest solar drying completed.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000006", organization_id: DEMO_ORG_ID, farm_id: farmIds[5], farmer_id: farmerIds[5], cooperative_id: coops.huyeCoffee, crop_type: "Coffee", variety: "Bourbon Mayaguez", season: "2026 Season B", planting_date: "2023-11-14", expected_harvest_date: "2026-07-18", actual_harvest_date: "2026-07-22", cultivated_area_ha: farms[5].area_ha, expected_yield_kg: 2100, actual_yield_kg: 2210, crop_condition: "harvested", notes: "Highland washing station lot.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000007", organization_id: DEMO_ORG_ID, farm_id: farmIds[6], farmer_id: farmerIds[6], cooperative_id: coops.huyeCoffee, crop_type: "Coffee", variety: "Red Bourbon", season: "2026 Season B", planting_date: "2023-12-01", expected_harvest_date: "2026-08-05", actual_harvest_date: "2026-08-09", cultivated_area_ha: farms[6].area_ha, expected_yield_kg: 2950, actual_yield_kg: 2810, crop_condition: "harvested", notes: "Mild leaf rust managed organically.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000008", organization_id: DEMO_ORG_ID, farm_id: farmIds[7], farmer_id: farmerIds[7], cooperative_id: coops.huyeCoffee, crop_type: "Cocoa", variety: "Trinitario Trial", season: "2026 Season B", planting_date: "2024-02-12", expected_harvest_date: "2026-11-30", actual_harvest_date: "2026-12-02", cultivated_area_ha: farms[7].area_ha, expected_yield_kg: 1100, actual_yield_kg: 980, crop_condition: "good", notes: "Fermentation box lot #4.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-000000000009", organization_id: DEMO_ORG_ID, farm_id: farmIds[8], farmer_id: farmerIds[8], cooperative_id: coops.rulindoHort, crop_type: "Chilies", variety: "African Bird's Eye", season: "2026 Season A", planting_date: "2026-06-15", expected_harvest_date: "2026-12-10", actual_harvest_date: "2026-12-14", cultivated_area_ha: farms[8].area_ha, expected_yield_kg: 1850, actual_yield_kg: 1620, crop_condition: "moderate_stress", notes: "Dry spell mid-October reduced pod weight.", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "70000000-0000-4000-8000-00000000000a", organization_id: DEMO_ORG_ID, farm_id: farmIds[9], farmer_id: farmerIds[9], cooperative_id: coops.rulindoHort, crop_type: "Cassava", variety: "NASE 14", season: "2026 Season A", planting_date: "2026-02-01", expected_harvest_date: "2027-01-15", actual_harvest_date: null, cultivated_area_ha: farms[9].area_ha, expected_yield_kg: 6200, actual_yield_kg: null, crop_condition: "good", notes: "Canopy closure strong; awaiting harvest.", is_synthetic: true, created_at: NOW, updated_at: NOW },
  ];

  const production_records: ProductionRecord[] = [
    { id: "80000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_id: farmerIds[0], farm_id: farmIds[0], crop_id: crops[0].id, crop_type: "Coffee", season: "2026 Main", harvest_date: "2026-10-20", quantity: 2480, unit: "kg", normalized_kg: 2480, expected_quantity_kg: 2600, quality_grade: "AA", moisture_pct: 10.8, notes: "Parchment delivered to Karatina Mill.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_id: farmerIds[1], farm_id: farmIds[1], crop_id: crops[1].id, crop_type: "Coffee", season: "2026 Main", harvest_date: "2026-11-02", quantity: 3.56, unit: "metric_tons", normalized_kg: 3560, expected_quantity_kg: 3400, quality_grade: "AA", moisture_pct: 10.5, notes: "Exceeds target by 4.7%.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, cooperative_id: coops.kerichoTea, farmer_id: farmerIds[3], farm_id: farmIds[3], crop_type: "Tea", crop_id: crops[3].id, season: "2026 Q3-Q4", harvest_date: "2026-11-14", quantity: 4620, unit: "kg", normalized_kg: 4620, expected_quantity_kg: 4800, quality_grade: "BP1", moisture_pct: 6.2, notes: "Green leaf delivered to Kipkelion Buying Centre.", recorded_by: DEMO_USERS.coopManager, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, cooperative_id: coops.kerichoTea, farmer_id: farmerIds[4], farm_id: farmIds[4], crop_id: crops[4].id, crop_type: "Maize", season: "2026 Long Rains", harvest_date: "2026-09-28", quantity: 82.5, unit: "bags_60kg", normalized_kg: 4950, expected_quantity_kg: 5200, quality_grade: "Grade 1", moisture_pct: 12.9, notes: "Shelled and graded in 60kg bags.", recorded_by: DEMO_USERS.coopManager, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000005", organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_id: farmerIds[5], farm_id: farmIds[5], crop_id: crops[5].id, crop_type: "Coffee", season: "2026 Season B", harvest_date: "2026-07-22", quantity: 2210, unit: "kg", normalized_kg: 2210, expected_quantity_kg: 2100, quality_grade: "Specialty 86+", moisture_pct: 11.0, notes: "Fully washed Bourbon lot.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000006", organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_id: farmerIds[6], farm_id: farmIds[6], crop_id: crops[6].id, crop_type: "Coffee", season: "2026 Season B", harvest_date: "2026-08-09", quantity: 2810, unit: "kg", normalized_kg: 2810, expected_quantity_kg: 2950, quality_grade: "Specialty 85", moisture_pct: 11.2, notes: "Sorted at Maraba CWS.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000007", organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_id: farmerIds[7], farm_id: farmIds[7], crop_id: crops[7].id, crop_type: "Cocoa", season: "2026 Season B", harvest_date: "2026-12-02", quantity: 980, unit: "kg", normalized_kg: 980, expected_quantity_kg: 1100, quality_grade: "Grade A", moisture_pct: 7.4, notes: "Sun-dried fermented beans.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "80000000-0000-4000-8000-000000000008", organization_id: DEMO_ORG_ID, cooperative_id: coops.rulindoHort, farmer_id: farmerIds[8], farm_id: farmIds[8], crop_id: crops[8].id, crop_type: "Chilies", season: "2026 Season A", harvest_date: "2026-12-14", quantity: 1620, unit: "kg", normalized_kg: 1620, expected_quantity_kg: 1850, quality_grade: "Export A", moisture_pct: 9.1, notes: "Solar tunnel dehydrated.", recorded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
  ];

  const batchIds = [
    "90000000-0000-4000-8000-000000000001",
    "90000000-0000-4000-8000-000000000002",
    "90000000-0000-4000-8000-000000000003",
    "90000000-0000-4000-8000-000000000004",
  ];

  const harvest_batches: HarvestBatch[] = [
    {
      id: batchIds[0],
      organization_id: DEMO_ORG_ID,
      batch_code: "SYN-BCH-KE-2026-001",
      crop_type: "Coffee",
      cooperative_id: coops.nyeriCoffee,
      farmer_id: farmerIds[0],
      farm_id: farmIds[0],
      harvest_date: "2026-10-20",
      quantity_kg: 6040,
      unit: "kg",
      collection_point: "Karatina Central Buying Center",
      processing_facility: "Nyeri Highland Wet & Dry Mill",
      current_status: "delivered",
      verification_status: "verified",
      qr_token: "SYN-QR-NYERI-COFFEE-001",
      public_summary_enabled: true,
      is_synthetic: true,
      created_by: DEMO_USERS.opsManager,
      created_at: "2026-10-21T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: batchIds[1],
      organization_id: DEMO_ORG_ID,
      batch_code: "SYN-BCH-RW-2026-002",
      crop_type: "Coffee",
      cooperative_id: coops.huyeCoffee,
      farmer_id: farmerIds[5],
      farm_id: farmIds[5],
      harvest_date: "2026-07-22",
      quantity_kg: 5020,
      unit: "kg",
      collection_point: "Maraba Washing Station #2",
      processing_facility: "Huye Export Dry Mill",
      current_status: "in_transit",
      verification_status: "verified",
      qr_token: "SYN-QR-HUYE-COFFEE-002",
      public_summary_enabled: true,
      is_synthetic: true,
      created_by: DEMO_USERS.opsManager,
      created_at: "2026-07-23T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: batchIds[2],
      organization_id: DEMO_ORG_ID,
      batch_code: "SYN-BCH-KE-2026-003",
      crop_type: "Tea",
      cooperative_id: coops.kerichoTea,
      farmer_id: farmerIds[3],
      farm_id: farmIds[3],
      harvest_date: "2026-11-14",
      quantity_kg: 4620,
      unit: "kg",
      collection_point: "Kipkelion Leaf Shed 4",
      processing_facility: "Kericho CTC Processing Unit",
      current_status: "stored",
      verification_status: "pending_review",
      qr_token: "SYN-QR-KERICHO-TEA-003",
      public_summary_enabled: true,
      is_synthetic: true,
      created_by: DEMO_USERS.coopManager,
      created_at: "2026-11-15T08:00:00.000Z",
      updated_at: NOW,
    },
    {
      id: batchIds[3],
      organization_id: DEMO_ORG_ID,
      batch_code: "SYN-BCH-RW-2026-004",
      crop_type: "Chilies",
      cooperative_id: coops.rulindoHort,
      farmer_id: farmerIds[8],
      farm_id: farmIds[8],
      harvest_date: "2026-12-14",
      quantity_kg: 1620,
      unit: "kg",
      collection_point: "Rulindo Packhouse North",
      processing_facility: "Base Solar Dehydration Hub",
      current_status: "collected",
      verification_status: "unverified",
      qr_token: "SYN-QR-RULINDO-CHILI-004",
      public_summary_enabled: true,
      is_synthetic: true,
      created_by: DEMO_USERS.fieldOfficer,
      created_at: "2026-12-15T08:00:00.000Z",
      updated_at: NOW,
    },
  ];

  const traceability_events: TraceabilityEvent[] = [
    { id: "91000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, batch_id: batchIds[0], event_type: "harvest_registration", event_timestamp: "2026-10-20T09:15:00.000Z", location_name: "Karatina West Plot 1", latitude: -0.4785, longitude: 37.1221, actor_name: "Eric Nshimiyimana", actor_profile_id: DEMO_USERS.fieldOfficer, quantity_kg: 6040, notes: "Cherry picking logged with farm GPS tag.", evidence_document_id: null, verification_state: "field_confirmed", offline_sync_id: null, created_at: "2026-10-20T09:15:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, batch_id: batchIds[0], event_type: "collection", event_timestamp: "2026-10-21T14:30:00.000Z", location_name: "Karatina Central Buying Center", latitude: -0.4832, longitude: 37.1274, actor_name: "Samuel Kiprop", actor_profile_id: DEMO_USERS.coopManager, quantity_kg: 6040, notes: "Digital scale ticket #KW-908.", evidence_document_id: "b0000000-0000-4000-8000-000000000005", verification_state: "document_verified", offline_sync_id: null, created_at: "2026-10-21T14:30:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, batch_id: batchIds[0], event_type: "processing", event_timestamp: "2026-10-29T11:00:00.000Z", location_name: "Nyeri Highland Wet & Dry Mill", latitude: -0.4201, longitude: 37.0476, actor_name: "Grace Wanjiku", actor_profile_id: DEMO_USERS.opsManager, quantity_kg: 5980, notes: "Washed, fermented 36h, sun-dried to 10.8% moisture.", evidence_document_id: null, verification_state: "document_verified", offline_sync_id: null, created_at: "2026-10-29T11:00:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, batch_id: batchIds[0], event_type: "delivery", event_timestamp: "2026-11-18T16:45:00.000Z", location_name: "Nairobi Export Consolidation Warehouse", latitude: -1.3189, longitude: 36.8541, actor_name: "Grace Wanjiku", actor_profile_id: DEMO_USERS.opsManager, quantity_kg: 5980, notes: "Waybill WB-KE-2026-441 signed.", evidence_document_id: null, verification_state: "document_verified", offline_sync_id: null, created_at: "2026-11-18T16:45:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000005", organization_id: DEMO_ORG_ID, batch_id: batchIds[1], event_type: "harvest_registration", event_timestamp: "2026-07-22T08:40:00.000Z", location_name: "Maraba Sector Plot 6", latitude: -2.5152, longitude: 29.6811, actor_name: "Eric Nshimiyimana", actor_profile_id: DEMO_USERS.fieldOfficer, quantity_kg: 5020, notes: "Ripe red Bourbon cherries harvested.", evidence_document_id: null, verification_state: "field_confirmed", offline_sync_id: null, created_at: "2026-07-22T08:40:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000006", organization_id: DEMO_ORG_ID, batch_id: batchIds[1], event_type: "aggregation", event_timestamp: "2026-07-24T13:10:00.000Z", location_name: "Maraba Washing Station #2", latitude: -2.5194, longitude: 29.6853, actor_name: "Jean-Paul Habimana", actor_profile_id: DEMO_USERS.orgAdmin, quantity_kg: 5020, notes: "Combined day-lot from Huye growers.", evidence_document_id: null, verification_state: "document_verified", offline_sync_id: null, created_at: "2026-07-24T13:10:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000007", organization_id: DEMO_ORG_ID, batch_id: batchIds[1], event_type: "transportation", event_timestamp: "2026-12-10T07:30:00.000Z", location_name: "Kigali Dry Port Transit Corridor", latitude: -1.9441, longitude: 30.0619, actor_name: "Grace Wanjiku", actor_profile_id: DEMO_USERS.opsManager, quantity_kg: 4990, notes: "Container seal #RW-88210 verified.", evidence_document_id: null, verification_state: "field_confirmed", offline_sync_id: null, created_at: "2026-12-10T07:30:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000008", organization_id: DEMO_ORG_ID, batch_id: batchIds[2], event_type: "harvest_registration", event_timestamp: "2026-11-14T10:00:00.000Z", location_name: "Kipkelion East Plot 4", latitude: -0.1984, longitude: 35.4622, actor_name: "Samuel Kiprop", actor_profile_id: DEMO_USERS.coopManager, quantity_kg: 4620, notes: "Two leaves and a bud plucking.", evidence_document_id: null, verification_state: "field_confirmed", offline_sync_id: null, created_at: "2026-11-14T10:00:00.000Z" },
    { id: "91000000-0000-4000-8000-000000000009", organization_id: DEMO_ORG_ID, batch_id: batchIds[2], event_type: "storage", event_timestamp: "2026-11-18T15:00:00.000Z", location_name: "Kericho CTC Processing Unit", latitude: -0.2035, longitude: 35.4694, actor_name: "Grace Wanjiku", actor_profile_id: DEMO_USERS.opsManager, quantity_kg: 1180, notes: "Processed dry tea stored in moisture-barrier sacks.", evidence_document_id: null, verification_state: "unverified", offline_sync_id: null, created_at: "2026-11-18T15:00:00.000Z" },
    { id: "91000000-0000-4000-8000-00000000000a", organization_id: DEMO_ORG_ID, batch_id: batchIds[3], event_type: "harvest_registration", event_timestamp: "2026-12-14T11:20:00.000Z", location_name: "Base Valley Plot 9", latitude: -1.7292, longitude: 29.9854, actor_name: "Eric Nshimiyimana", actor_profile_id: DEMO_USERS.fieldOfficer, quantity_kg: 1620, notes: "Fresh pods weighed at farm gate.", evidence_document_id: null, verification_state: "unverified", offline_sync_id: "OFFLINE-SYNC-RW-091", created_at: "2026-12-14T11:20:00.000Z" },
  ];

  const field_visits: FieldVisit[] = [
    { id: "a0000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, cooperative_id: coops.nyeriCoffee, farmer_id: farmerIds[0], farm_id: farmIds[0], assigned_officer_id: DEMO_USERS.fieldOfficer, visit_type: "compliance_audit", scheduled_date: "2026-10-12", completed_date: "2026-10-12", status: "completed", latitude: -0.4785, longitude: 37.1221, summary: "Boundary polygon verified via GPS walk; shade tree density meets target.", offline_sync_id: null, sync_status: "synced", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a0000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, cooperative_id: coops.huyeCoffee, farmer_id: farmerIds[5], farm_id: farmIds[5], assigned_officer_id: DEMO_USERS.fieldOfficer, visit_type: "pre_harvest", scheduled_date: "2026-07-10", completed_date: "2026-07-10", status: "completed", latitude: -2.5152, longitude: 29.6811, summary: "Pre-harvest yield estimate confirmed; fermentation logs reviewed.", offline_sync_id: null, sync_status: "synced", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a0000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, cooperative_id: coops.rulindoHort, farmer_id: farmerIds[8], farm_id: farmIds[8], assigned_officer_id: DEMO_USERS.fieldOfficer, visit_type: "routine_monitoring", scheduled_date: "2026-12-30", completed_date: null, status: "scheduled", latitude: -1.7292, longitude: 29.9854, summary: "Follow-up inspection on moisture levels and boundary digitization.", offline_sync_id: null, sync_status: "synced", is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a0000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, cooperative_id: coops.rulindoHort, farmer_id: farmerIds[9], farm_id: farmIds[9], assigned_officer_id: DEMO_USERS.fieldOfficer, visit_type: "onboarding", scheduled_date: "2026-12-31", completed_date: null, status: "in_progress", latitude: -1.7511, longitude: 30.0128, summary: "Pending boundary GPS capture and national ID verification.", offline_sync_id: "OFFLINE-VISIT-004", sync_status: "pending_sync", is_synthetic: true, created_at: NOW, updated_at: NOW },
  ];

  const inspections: Inspection[] = [
    { id: "a1000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, field_visit_id: field_visits[0].id, cooperative_id: coops.nyeriCoffee, farmer_id: farmerIds[0], farm_id: farmIds[0], inspector_id: DEMO_USERS.fieldOfficer, inspection_date: "2026-10-12", checklist_json: { boundary_verified: true, chemical_storage_safe: true, water_buffer_intact: true, harvest_records_kept: true }, observations: "All compliance checks passed. Soil conservation trenches well maintained.", overall_status: "passed", gps_lat: -0.4785, gps_lng: 37.1221, photo_document_ids: [], offline_sync_id: null, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a1000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, field_visit_id: null, cooperative_id: coops.nyeriCoffee, farmer_id: farmerIds[1], farm_id: farmIds[1], inspector_id: DEMO_USERS.fieldOfficer, inspection_date: "2026-10-14", checklist_json: { boundary_verified: true, chemical_storage_safe: true, water_buffer_intact: true, harvest_records_kept: true }, observations: "Plot boundary confirmed and pruning schedule up to date.", overall_status: "passed", gps_lat: -0.4612, gps_lng: 37.1384, photo_document_ids: [], offline_sync_id: null, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a1000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, field_visit_id: field_visits[1].id, cooperative_id: coops.huyeCoffee, farmer_id: farmerIds[5], farm_id: farmIds[5], inspector_id: DEMO_USERS.fieldOfficer, inspection_date: "2026-07-10", checklist_json: { boundary_verified: true, chemical_storage_safe: true, water_buffer_intact: true, harvest_records_kept: true }, observations: "Organic mulch coverage >80%; selective cherry harvesting verified.", overall_status: "passed", gps_lat: -2.5152, gps_lng: 29.6811, photo_document_ids: [], offline_sync_id: null, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "a1000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, field_visit_id: null, cooperative_id: coops.kerichoTea, farmer_id: farmerIds[3], farm_id: farmIds[3], inspector_id: DEMO_USERS.coopManager, inspection_date: "2026-11-05", checklist_json: { boundary_verified: true, chemical_storage_safe: true, water_buffer_intact: false, harvest_records_kept: true }, observations: "Riparian buffer strip requires 3m replanting along southern stream.", overall_status: "conditional", gps_lat: -0.1984, gps_lng: 35.4622, photo_document_ids: [], offline_sync_id: null, is_synthetic: true, created_at: NOW, updated_at: NOW },
  ];

  const documents: DocumentRecord[] = [
    { id: "b0000000-0000-4000-8000-000000000001", organization_id: DEMO_ORG_ID, title: "Karatina Ridge Cooperative Certificate of Registration (Synthetic)", category: "cooperative_registration", entity_type: "cooperative", entity_id: coops.nyeriCoffee, storage_path: "synthetic/coop-nyeri-reg.pdf", file_name: "karatina-ridge-registration-synthetic.pdf", mime_type: "application/pdf", file_size_bytes: 245120, access_level: "investor_authorized", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: "2028-01-15", notes: "Synthetic governance registration record.", uploaded_by: DEMO_USERS.orgAdmin, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000002", organization_id: DEMO_ORG_ID, title: "Karatina Ridge Annual Governance & Audit Filing (Synthetic)", category: "certification", entity_type: "cooperative", entity_id: coops.nyeriCoffee, storage_path: "synthetic/coop-nyeri-audit.pdf", file_name: "karatina-ridge-governance-2026.pdf", mime_type: "application/pdf", file_size_bytes: 412000, access_level: "investor_authorized", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: "2027-06-30", notes: "Verified annual filing.", uploaded_by: DEMO_USERS.orgAdmin, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000003", organization_id: DEMO_ORG_ID, title: "Maraba Terrace RCA Cooperative Registration (Synthetic)", category: "cooperative_registration", entity_type: "cooperative", entity_id: coops.huyeCoffee, storage_path: "synthetic/coop-huye-reg.pdf", file_name: "maraba-terrace-rca-reg.pdf", mime_type: "application/pdf", file_size_bytes: 198400, access_level: "investor_authorized", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: "2028-05-01", notes: "Synthetic Rwanda Cooperative Agency certificate.", uploaded_by: DEMO_USERS.orgAdmin, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000004", organization_id: DEMO_ORG_ID, title: "Kipkelion Highland Society Bylaws & Registry (Synthetic)", category: "cooperative_registration", entity_type: "cooperative", entity_id: coops.kerichoTea, storage_path: "synthetic/coop-kericho-reg.pdf", file_name: "kipkelion-bylaws-synthetic.pdf", mime_type: "application/pdf", file_size_bytes: 310400, access_level: "investor_authorized", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: "2027-01-15", notes: "Expiring renewal reminder within 30 days.", uploaded_by: DEMO_USERS.coopManager, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000005", organization_id: DEMO_ORG_ID, title: "Batch SYN-BCH-KE-2026-001 Weighbridge & Delivery Manifest", category: "harvest_record", entity_type: "batch", entity_id: batchIds[0], storage_path: "synthetic/batch-001-weighbridge.pdf", file_name: "batch-ke-001-manifest.pdf", mime_type: "application/pdf", file_size_bytes: 156200, access_level: "public_restricted", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: null, notes: "Linked to traceability delivery event.", uploaded_by: DEMO_USERS.opsManager, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000006", organization_id: DEMO_ORG_ID, title: "Wanjiru Mwangi National ID Verification Scan (Synthetic PII)", category: "farmer_id", entity_type: "farmer", entity_id: farmerIds[0], storage_path: "synthetic/farmer-001-id.pdf", file_name: "farmer-syn-ke-001-id.pdf", mime_type: "application/pdf", file_size_bytes: 94200, access_level: "internal", review_status: "approved", reviewed_by: DEMO_USERS.opsManager, reviewed_at: NOW, expiry_date: "2030-01-01", notes: "Restricted internal identity record; hidden from investor role.", uploaded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
    { id: "b0000000-0000-4000-8000-000000000007", organization_id: DEMO_ORG_ID, title: "Rulindo Chili Packhouse Pending Registration Filing", category: "cooperative_registration", entity_type: "cooperative", entity_id: coops.rulindoHort, storage_path: "synthetic/coop-rulindo-pending.pdf", file_name: "rulindo-pending-filing.pdf", mime_type: "application/pdf", file_size_bytes: 182900, access_level: "cooperative", review_status: "pending", reviewed_by: null, reviewed_at: null, expiry_date: null, notes: "Awaiting compliance officer review.", uploaded_by: DEMO_USERS.fieldOfficer, is_synthetic: true, created_at: NOW, updated_at: NOW },
  ];

  const investment_opportunities: InvestmentOpportunity[] = [
    {
      id: "c0000000-0000-4000-8000-000000000001",
      organization_id: DEMO_ORG_ID,
      cooperative_id: coops.nyeriCoffee,
      title: "Nyeri Arabica Wet-Mill Working Capital & Traceability Facility (Synthetic)",
      summary:
        "Working capital facility to support cherry advance payments and solar drying expansion across verified smallholder growers in Nyeri and Kirinyaga.",
      country_id: COUNTRY_IDS.KE,
      primary_crop: "Coffee",
      target_season: "2026-2027 Main",
      status: "open_for_review",
      verified_farmer_count: 2,
      estimated_production_kg: 7950,
      documented_hectares: Number((farms[0].area_ha + farms[1].area_ha + farms[2].area_ha).toFixed(2)),
      data_disclosure_notes:
        "Farmer-level PII masked. Boundary polygons available for 100% of registered Nyeri cohort plots in this synthetic sample.",
      is_synthetic: true,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: "c0000000-0000-4000-8000-000000000002",
      organization_id: DEMO_ORG_ID,
      cooperative_id: coops.huyeCoffee,
      title: "Huye Specialty Bourbon Aggregation & Export Corridor (Synthetic)",
      summary:
        "Pre-export seasonal aggregation profile covering Southern Province washing stations with documented chain-of-custody events.",
      country_id: COUNTRY_IDS.RW,
      primary_crop: "Coffee",
      target_season: "2026 Season B",
      status: "under_diligence",
      verified_farmer_count: 3,
      estimated_production_kg: 6150,
      documented_hectares: Number((farms[5].area_ha + farms[6].area_ha + farms[7].area_ha).toFixed(2)),
      data_disclosure_notes:
        "Harvest weighbridge proof is partially pending for 1 lot; boundary polygons complete for all 3 plots.",
      is_synthetic: true,
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: "c0000000-0000-4000-8000-000000000003",
      organization_id: DEMO_ORG_ID,
      cooperative_id: coops.rulindoHort,
      title: "Rulindo Dehydrated Bird's Eye Chili Cold-Chain Pilot (Synthetic)",
      summary:
        "Early-stage horticulture cooperative transitioning from manual field logs to GPS-anchored boundary and harvest verification.",
      country_id: COUNTRY_IDS.RW,
      primary_crop: "Chilies",
      target_season: "2026-2027 Season A",
      status: "draft",
      verified_farmer_count: 0,
      estimated_production_kg: 8050,
      documented_hectares: 0,
      data_disclosure_notes:
        "Missing boundary polygons and approved governance docs; flagged as incomplete evidence.",
      is_synthetic: true,
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const due_diligence_assessments: DueDiligenceAssessment[] = [
    {
      id: "d0000000-0000-4000-8000-000000000001",
      ...calculateCooperativeDueDiligence({
        organizationId: DEMO_ORG_ID,
        cooperative: cooperatives[0],
        opportunityId: investment_opportunities[0].id,
        assessorId: DEMO_USERS.opsManager,
        farmers,
        farms,
        boundaries: farm_boundaries,
        production: production_records,
        batches: harvest_batches,
        events: traceability_events,
        inspections,
        documents,
      }),
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: "d0000000-0000-4000-8000-000000000002",
      ...calculateCooperativeDueDiligence({
        organizationId: DEMO_ORG_ID,
        cooperative: cooperatives[2],
        opportunityId: investment_opportunities[1].id,
        assessorId: DEMO_USERS.opsManager,
        farmers,
        farms,
        boundaries: farm_boundaries,
        production: production_records,
        batches: harvest_batches,
        events: traceability_events,
        inspections,
        documents,
      }),
      created_at: NOW,
      updated_at: NOW,
    },
    {
      id: "d0000000-0000-4000-8000-000000000003",
      ...calculateCooperativeDueDiligence({
        organizationId: DEMO_ORG_ID,
        cooperative: cooperatives[3],
        opportunityId: investment_opportunities[2].id,
        assessorId: DEMO_USERS.opsManager,
        farmers,
        farms,
        boundaries: farm_boundaries,
        production: production_records,
        batches: harvest_batches,
        events: traceability_events,
        inspections,
        documents,
      }),
      created_at: NOW,
      updated_at: NOW,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "e0000000-0000-4000-8000-000000000001",
      organization_id: DEMO_ORG_ID,
      recipient_profile_id: null,
      title: "Document Expiry Approaching",
      message: "Kipkelion Highland Society Bylaws expires on 2027-01-15. Upload renewed cooperative filing.",
      category: "document_expiry",
      link_href: "/documents",
      is_read: false,
      created_at: NOW,
    },
    {
      id: "e0000000-0000-4000-8000-000000000002",
      organization_id: DEMO_ORG_ID,
      recipient_profile_id: null,
      title: "Offline Field Visit Pending Sync",
      message: "1 onboarding field visit in Rulindo (OFFLINE-VISIT-004) awaits boundary reconciliation.",
      category: "field_ops",
      link_href: "/field-ops",
      is_read: false,
      created_at: NOW,
    },
    {
      id: "e0000000-0000-4000-8000-000000000003",
      organization_id: DEMO_ORG_ID,
      recipient_profile_id: null,
      title: "Batch Traceability Delivered",
      message: "Batch SYN-BCH-KE-2026-001 completed 4 verified chain-of-custody stages to Nairobi Export Hub.",
      category: "traceability",
      link_href: "/traceability",
      is_read: true,
      created_at: "2026-11-18T17:00:00.000Z",
    },
  ];

  const audit_logs: AuditLog[] = [
    {
      id: "f0000000-0000-4000-8000-000000000001",
      organization_id: DEMO_ORG_ID,
      actor_profile_id: DEMO_USERS.opsManager,
      actor_email: "operations@agritrace-demo.org",
      actor_role: "operations_manager",
      action: "DUE_DILIGENCE_GENERATED",
      entity_type: "due_diligence_assessment",
      entity_id: due_diligence_assessments[0].id,
      summary: "Generated synthetic due diligence assessment for Karatina Ridge Coffee Growers Cooperative.",
      metadata_json: { completeness_pct: due_diligence_assessments[0].overall_completeness_pct },
      created_at: NOW,
    },
    {
      id: "f0000000-0000-4000-8000-000000000002",
      organization_id: DEMO_ORG_ID,
      actor_profile_id: DEMO_USERS.opsManager,
      actor_email: "operations@agritrace-demo.org",
      actor_role: "operations_manager",
      action: "BATCH_DELIVERY_VERIFIED",
      entity_type: "harvest_batch",
      entity_id: batchIds[0],
      summary: "Verified delivery event for batch SYN-BCH-KE-2026-001 (5,980 kg net dry parchment).",
      metadata_json: { batch_code: "SYN-BCH-KE-2026-001" },
      created_at: "2026-11-18T16:46:00.000Z",
    },
    {
      id: "f0000000-0000-4000-8000-000000000003",
      organization_id: DEMO_ORG_ID,
      actor_profile_id: DEMO_USERS.fieldOfficer,
      actor_email: "field@agritrace-demo.org",
      actor_role: "field_officer",
      action: "BOUNDARIES_DIGITIZED",
      entity_type: "farm_boundary",
      entity_id: farm_boundaries[0].id,
      summary: "Captured 8 GeoJSON farm boundary polygons across Kenya and Rwanda synthetic cohorts.",
      metadata_json: { count: 8 },
      created_at: "2026-10-12T10:30:00.000Z",
    },
  ];

  return {
    ...base,
    cooperatives,
    farmers,
    farms,
    farm_boundaries,
    crops,
    production_records,
    harvest_batches,
    traceability_events,
    field_visits,
    inspections,
    documents,
    investment_opportunities,
    due_diligence_assessments,
    notifications,
    audit_logs,
  };
}
