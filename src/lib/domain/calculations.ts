import type {
  Cooperative,
  CropRecord,
  DiligenceChecklistItem,
  DocumentRecord,
  DueDiligenceAssessment,
  Farm,
  FarmBoundary,
  Farmer,
  HarvestBatch,
  Inspection,
  ProductionRecord,
  ProductionUnit,
  TraceabilityEvent,
} from "@/types/domain";

export function normalizeProductionToKg(quantity: number, unit: ProductionUnit): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Production quantity must be greater than zero.");
  }
  switch (unit) {
    case "kg":
      return Number(quantity.toFixed(2));
    case "metric_tons":
      return Number((quantity * 1000).toFixed(2));
    case "bags_60kg":
      return Number((quantity * 60).toFixed(2));
  }
}

export interface OverviewMetrics {
  registeredFarmers: number;
  verifiedFarmers: number;
  farmerVerificationCoveragePct: number;
  cooperativesCount: number;
  verifiedCooperativesCount: number;
  mappedFarmsCount: number;
  farmsWithBoundariesCount: number;
  mappedHectares: number;
  totalProductionKg: number;
  expectedProductionKg: number;
  traceableBatchesCount: number;
  verifiedBatchesCount: number;
  documentationCompletenessPct: number;
}

export function computeOverviewMetrics(params: {
  farmers: Farmer[];
  cooperatives: Cooperative[];
  farms: Farm[];
  boundaries: FarmBoundary[];
  production: ProductionRecord[];
  batches: HarvestBatch[];
  documents: DocumentRecord[];
}): OverviewMetrics {
  const { farmers, cooperatives, farms, boundaries, production, batches, documents } = params;

  const registeredFarmers = farmers.length;
  const verifiedFarmers = farmers.filter((f) => f.verification_status === "verified").length;
  const farmerVerificationCoveragePct =
    registeredFarmers > 0 ? Number(((verifiedFarmers / registeredFarmers) * 100).toFixed(1)) : 0;

  const cooperativesCount = cooperatives.length;
  const verifiedCooperativesCount = cooperatives.filter(
    (c) => c.verification_status === "verified"
  ).length;

  const boundaryFarmIds = new Set(boundaries.map((b) => b.farm_id));
  const mappedFarmsCount = farms.length;
  const farmsWithBoundariesCount = farms.filter((f) => boundaryFarmIds.has(f.id)).length;
  const mappedHectares = Number(
    farms
      .reduce((acc, f) => {
        const boundary = boundaries.find((b) => b.farm_id === f.id);
        return acc + (boundary ? boundary.calculated_area_ha : f.area_ha);
      }, 0)
      .toFixed(2)
  );

  const totalProductionKg = Number(
    production.reduce((acc, p) => acc + p.normalized_kg, 0).toFixed(2)
  );
  const expectedProductionKg = Number(
    production.reduce((acc, p) => acc + p.expected_quantity_kg, 0).toFixed(2)
  );

  const traceableBatchesCount = batches.length;
  const verifiedBatchesCount = batches.filter((b) => b.verification_status === "verified").length;

  // Documentation completeness: approved non-expired docs across cooperatives + verified farmers + farms
  const approvedDocs = documents.filter((d) => d.review_status === "approved");
  const expectedCoreDocs = Math.max(cooperativesCount * 2 + registeredFarmers, 0);
  const documentationCompletenessPct =
    expectedCoreDocs > 0
      ? Number(Math.min(100, (approvedDocs.length / expectedCoreDocs) * 100).toFixed(1))
      : 0;

  return {
    registeredFarmers,
    verifiedFarmers,
    farmerVerificationCoveragePct,
    cooperativesCount,
    verifiedCooperativesCount,
    mappedFarmsCount,
    farmsWithBoundariesCount,
    mappedHectares,
    totalProductionKg,
    expectedProductionKg,
    traceableBatchesCount,
    verifiedBatchesCount,
    documentationCompletenessPct,
  };
}

export function calculateCooperativeDueDiligence(params: {
  organizationId: string;
  cooperative: Cooperative;
  opportunityId: string | null;
  assessorId: string | null;
  farmers: Farmer[];
  farms: Farm[];
  boundaries: FarmBoundary[];
  production: ProductionRecord[];
  batches: HarvestBatch[];
  events: TraceabilityEvent[];
  inspections: Inspection[];
  documents: DocumentRecord[];
}): Omit<DueDiligenceAssessment, "id" | "created_at" | "updated_at"> {
  const {
    organizationId,
    cooperative,
    opportunityId,
    assessorId,
    farmers,
    farms,
    boundaries,
    production,
    batches,
    events,
    inspections,
    documents,
  } = params;

  const coopFarmers = farmers.filter((f) => f.cooperative_id === cooperative.id);
  const coopFarmerIds = new Set(coopFarmers.map((f) => f.id));
  const coopFarms = farms.filter(
    (f) => f.cooperative_id === cooperative.id || coopFarmerIds.has(f.farmer_id)
  );
  const coopFarmIds = new Set(coopFarms.map((f) => f.id));
  const coopBoundaries = boundaries.filter((b) => coopFarmIds.has(b.farm_id));
  const boundaryFarmIds = new Set(coopBoundaries.map((b) => b.farm_id));

  const coopProduction = production.filter(
    (p) => p.cooperative_id === cooperative.id || coopFarmerIds.has(p.farmer_id)
  );
  const coopBatches = batches.filter((b) => b.cooperative_id === cooperative.id);
  const coopBatchIds = new Set(coopBatches.map((b) => b.id));
  const coopEvents = events.filter((e) => coopBatchIds.has(e.batch_id));
  const coopInspections = inspections.filter(
    (i) => i.cooperative_id === cooperative.id || (i.farm_id && coopFarmIds.has(i.farm_id))
  );

  const coopDocs = documents.filter(
    (d) =>
      (d.entity_type === "cooperative" && d.entity_id === cooperative.id) ||
      (d.entity_type === "farmer" && coopFarmerIds.has(d.entity_id)) ||
      (d.entity_type === "farm" && coopFarmIds.has(d.entity_id)) ||
      (d.entity_type === "batch" && coopBatchIds.has(d.entity_id))
  );

  // 1. Farmer registration completeness (verified farmers / total farmers, with minimum baseline)
  const verifiedFarmers = coopFarmers.filter((f) => f.verification_status === "verified").length;
  const farmerRegistrationScore =
    coopFarmers.length > 0 ? Number(((verifiedFarmers / coopFarmers.length) * 100).toFixed(1)) : 0;

  // 2. Cooperative registration & governance documents
  const coopRegDocs = coopDocs.filter(
    (d) =>
      d.entity_type === "cooperative" &&
      (d.category === "cooperative_registration" || d.category === "certification")
  );
  const approvedCoopRegDocs = coopRegDocs.filter((d) => d.review_status === "approved");
  const cooperativeDocsScore =
    approvedCoopRegDocs.length >= 2
      ? 100
      : approvedCoopRegDocs.length === 1
        ? 65
        : coopRegDocs.length > 0
          ? 30
          : 0;

  // 3. Farm GPS location records
  const farmsWithCoords = coopFarms.filter(
    (f) => Number.isFinite(f.latitude) && Number.isFinite(f.longitude)
  ).length;
  const farmLocationScore =
    coopFarms.length > 0 ? Number(((farmsWithCoords / coopFarms.length) * 100).toFixed(1)) : 0;

  // 4. Polygon boundary availability
  const farmsWithBoundary = coopFarms.filter((f) => boundaryFarmIds.has(f.id)).length;
  const boundaryAvailabilityScore =
    coopFarms.length > 0 ? Number(((farmsWithBoundary / coopFarms.length) * 100).toFixed(1)) : 0;

  // 5. Production evidence
  const farmersWithProduction = new Set(coopProduction.map((p) => p.farmer_id)).size;
  const productionEvidenceScore =
    coopFarmers.length > 0
      ? Number(Math.min(100, (farmersWithProduction / coopFarmers.length) * 100).toFixed(1))
      : 0;

  // 6. Harvest documentation (approved harvest_record docs / batches or production)
  const harvestDocs = coopDocs.filter((d) => d.category === "harvest_record");
  const approvedHarvestDocs = harvestDocs.filter((d) => d.review_status === "approved");
  const harvestTarget = Math.max(coopBatches.length, 1);
  const harvestDocsScore =
    coopBatches.length === 0 && harvestDocs.length === 0
      ? 0
      : Number(
          Math.min(
            100,
            ((approvedHarvestDocs.length + (harvestDocs.length - approvedHarvestDocs.length) * 0.35) /
              harvestTarget) *
              100
          ).toFixed(1)
        );

  // 7. Traceability coverage (batches with >=2 chronological events & verified status)
  const batchesWithChain = coopBatches.filter((b) => {
    const bEvents = coopEvents.filter((e) => e.batch_id === b.id);
    return bEvents.length >= 2;
  }).length;
  const traceabilityCoverageScore =
    coopBatches.length > 0
      ? Number(((batchesWithChain / coopBatches.length) * 100).toFixed(1))
      : 0;

  // 8. Inspection records
  const passedInspections = coopInspections.filter(
    (i) => i.overall_status === "passed" || i.overall_status === "conditional"
  ).length;
  const inspectionRecordsScore =
    coopFarms.length > 0
      ? Number(Math.min(100, (passedInspections / coopFarms.length) * 100).toFixed(1))
      : 0;

  const scores = [
    farmerRegistrationScore,
    cooperativeDocsScore,
    farmLocationScore,
    boundaryAvailabilityScore,
    productionEvidenceScore,
    harvestDocsScore,
    traceabilityCoverageScore,
    inspectionRecordsScore,
  ];
  const overallCompletenessPct = Number(
    (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(1)
  );

  const buildStatus = (score: number, hasAnyData: boolean): DiligenceChecklistItem["status"] => {
    if (score >= 85) return "completed";
    if (score > 0) return "partial";
    return hasAnyData ? "unverified" : "missing";
  };

  const checklistBreakdown: DiligenceChecklistItem[] = [
    {
      dimension: "Farmer Registration & Identity Verification",
      score: farmerRegistrationScore,
      status: buildStatus(farmerRegistrationScore, coopFarmers.length > 0),
      evidence_summary: `${verifiedFarmers} of ${coopFarmers.length} registered farmers verified.`,
      verified_count: verifiedFarmers,
      total_count: coopFarmers.length,
    },
    {
      dimension: "Cooperative Registration & Governance Docs",
      score: cooperativeDocsScore,
      status: buildStatus(cooperativeDocsScore, coopRegDocs.length > 0),
      evidence_summary: `${approvedCoopRegDocs.length} approved governance/registration documents (${coopRegDocs.length} total uploaded).`,
      verified_count: approvedCoopRegDocs.length,
      total_count: Math.max(2, coopRegDocs.length),
    },
    {
      dimension: "Farm GPS Location Records",
      score: farmLocationScore,
      status: buildStatus(farmLocationScore, coopFarms.length > 0),
      evidence_summary: `${farmsWithCoords} of ${coopFarms.length} farms include validated GPS coordinates.`,
      verified_count: farmsWithCoords,
      total_count: coopFarms.length,
    },
    {
      dimension: "Farm Boundary Polygon Availability",
      score: boundaryAvailabilityScore,
      status: buildStatus(boundaryAvailabilityScore, coopFarms.length > 0),
      evidence_summary: `${farmsWithBoundary} of ${coopFarms.length} farms have digitized GeoJSON boundary polygons.`,
      verified_count: farmsWithBoundary,
      total_count: coopFarms.length,
    },
    {
      dimension: "Production Evidence Coverage",
      score: productionEvidenceScore,
      status: buildStatus(productionEvidenceScore, coopProduction.length > 0),
      evidence_summary: `${farmersWithProduction} of ${coopFarmers.length} farmers have recorded harvest production entries.`,
      verified_count: farmersWithProduction,
      total_count: coopFarmers.length,
    },
    {
      dimension: "Harvest Documentation & Weighbridge Proof",
      score: harvestDocsScore,
      status: buildStatus(harvestDocsScore, harvestDocs.length > 0),
      evidence_summary: `${approvedHarvestDocs.length} approved harvest documents across ${coopBatches.length} harvest batches.`,
      verified_count: approvedHarvestDocs.length,
      total_count: Math.max(coopBatches.length, 1),
    },
    {
      dimension: "Supply Chain Traceability Coverage",
      score: traceabilityCoverageScore,
      status: buildStatus(traceabilityCoverageScore, coopBatches.length > 0),
      evidence_summary: `${batchesWithChain} of ${coopBatches.length} batches contain multi-stage chain-of-custody events.`,
      verified_count: batchesWithChain,
      total_count: coopBatches.length,
    },
    {
      dimension: "Field Inspection Records",
      score: inspectionRecordsScore,
      status: buildStatus(inspectionRecordsScore, coopInspections.length > 0),
      evidence_summary: `${passedInspections} passed/conditional inspections logged across ${coopFarms.length} farms.`,
      verified_count: passedInspections,
      total_count: coopFarms.length,
    },
  ];

  const completedRequirements: string[] = [];
  const unverifiedRequirements: string[] = [];
  const missingRequirements: string[] = [];

  for (const item of checklistBreakdown) {
    if (item.status === "completed") {
      completedRequirements.push(`${item.dimension}: ${item.evidence_summary}`);
    } else if (item.status === "partial" || item.status === "unverified") {
      unverifiedRequirements.push(`${item.dimension}: ${item.evidence_summary}`);
    } else {
      missingRequirements.push(`${item.dimension}: No supporting records present.`);
    }
  }

  const assessmentStatus: DueDiligenceAssessment["status"] =
    overallCompletenessPct >= 80 && missingRequirements.length === 0
      ? "completed"
      : missingRequirements.length > 0 || overallCompletenessPct < 55
        ? "needs_evidence"
        : "in_progress";

  return {
    organization_id: organizationId,
    cooperative_id: cooperative.id,
    opportunity_id: opportunityId,
    assessor_id: assessorId,
    assessment_date: new Date().toISOString().slice(0, 10),
    status: assessmentStatus,
    farmer_registration_score: farmerRegistrationScore,
    cooperative_docs_score: cooperativeDocsScore,
    farm_location_score: farmLocationScore,
    boundary_availability_score: boundaryAvailabilityScore,
    production_evidence_score: productionEvidenceScore,
    harvest_docs_score: harvestDocsScore,
    traceability_coverage_score: traceabilityCoverageScore,
    inspection_records_score: inspectionRecordsScore,
    overall_completeness_pct: overallCompletenessPct,
    checklist_breakdown: checklistBreakdown,
    missing_requirements: missingRequirements,
    unverified_requirements: unverifiedRequirements,
    completed_requirements: completedRequirements,
    methodology_note:
      "Data readiness metric computed strictly as the unweighted mean across 8 operational evidence dimensions. This completeness indicator is NOT a financial credit rating, investment recommendation, or third-party certification.",
  };
}

export interface CropYieldSummary {
  cropType: string;
  cultivatedAreaHa: number;
  expectedYieldKg: number;
  actualYieldKg: number;
  recordCount: number;
}

export function summarizeCrops(crops: CropRecord[]): CropYieldSummary[] {
  const map = new Map<string, CropYieldSummary>();
  for (const crop of crops) {
    const existing = map.get(crop.crop_type) ?? {
      cropType: crop.crop_type,
      cultivatedAreaHa: 0,
      expectedYieldKg: 0,
      actualYieldKg: 0,
      recordCount: 0,
    };
    existing.cultivatedAreaHa = Number((existing.cultivatedAreaHa + crop.cultivated_area_ha).toFixed(2));
    existing.expectedYieldKg = Number((existing.expectedYieldKg + crop.expected_yield_kg).toFixed(2));
    existing.actualYieldKg = Number(
      (existing.actualYieldKg + (crop.actual_yield_kg ?? 0)).toFixed(2)
    );
    existing.recordCount += 1;
    map.set(crop.crop_type, existing);
  }
  return Array.from(map.values()).sort((a, b) => b.cultivatedAreaHa - a.cultivatedAreaHa);
}
