import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  resetLocalDb,
  setLocalDataDirForTesting,
} from "@/lib/data/local-store";
import {
  addTraceabilityEvent,
  createCooperative,
  createCropRecord,
  createFarm,
  createFarmer,
  createHarvestBatch,
  createInspection,
  createOpportunity,
  createProductionRecord,
  getPublicBatchByToken,
  getWorkspaceSnapshot,
  reviewDocumentRecord,
  runDueDiligenceAssessment,
  uploadDocumentRecord,
  upsertFarmBoundary,
} from "@/lib/data/repository";
import {
  COUNTRY_IDS,
  DEMO_ORG_ID,
  DEMO_USERS,
  REGION_IDS,
} from "@/lib/data/synthetic-seed";
import {
  buildReportTable,
  renderReportCsv,
  renderReportPdf,
} from "@/lib/reports/exporter";
import type { AuthSession } from "@/types/domain";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agritrace-e2e-"));

const adminSession: AuthSession = {
  userId: DEMO_USERS.superAdmin,
  email: "admin@agritrace-demo.org",
  fullName: "Amara Ochieng",
  organizationId: DEMO_ORG_ID,
  organizationName: "East Africa Smallholder Traceability Network",
  role: "super_admin",
  mode: "local_sandbox",
};

const investorSession: AuthSession = {
  userId: DEMO_USERS.investor,
  email: "investor@agritrace-demo.org",
  fullName: "Claire Moreau",
  organizationId: DEMO_ORG_ID,
  organizationName: "East Africa Smallholder Traceability Network",
  role: "investor",
  mode: "local_sandbox",
};

describe("End-to-End 13-Step AgriTrace Workflow", () => {
  beforeAll(() => {
    setLocalDataDirForTesting(tempDir);
    resetLocalDb("empty");
  });

  afterAll(() => {
    setLocalDataDirForTesting(null);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("executes full cooperative -> farmer -> farm -> boundary -> crop -> production -> batch -> event -> doc -> review -> investor -> due diligence -> report workflow", async () => {
    // 1. Administrator creates a cooperative
    const coop = await createCooperative(adminSession, {
      name: "Nyeri Highland E2E Cooperative",
      registration_number: "E2E-COOP-001",
      country_id: COUNTRY_IDS.KE,
      region_id: REGION_IDS.KE_CENTRAL,
      district: "Nyeri",
      primary_commodity: "Coffee",
      verification_status: "verified",
      member_count_target: 150,
      is_synthetic: true,
    });
    expect(coop.id).toBeTruthy();

    // 2. Cooperative registers farmers
    const farmer = await createFarmer(adminSession, {
      cooperative_id: coop.id,
      farmer_code: "E2E-FRM-001",
      full_name: "Grace Njeri (Synthetic)",
      phone: "+254700999888",
      country_id: COUNTRY_IDS.KE,
      region_id: REGION_IDS.KE_CENTRAL,
      district: "Nyeri",
      village: "Othaya",
      farm_size_ha: 1.5,
      primary_crop: "Coffee",
      registration_date: "2026-10-01",
      verification_status: "verified",
      is_synthetic: true,
    });
    expect(farmer.farmer_code).toBe("E2E-FRM-001");

    // 3. Farmer is associated with a farm
    const farm = await createFarm(adminSession, {
      farmer_id: farmer.id,
      cooperative_id: coop.id,
      farm_code: "PLOT-E2E-001",
      name: "Othaya Terrace Plot",
      country_id: COUNTRY_IDS.KE,
      region_id: REGION_IDS.KE_CENTRAL,
      district: "Nyeri",
      village: "Othaya",
      latitude: -0.541,
      longitude: 36.942,
      area_ha: 1.5,
      land_tenure_type: "freehold",
      verification_status: "verified",
      is_synthetic: true,
    });

    // 4. Farm boundary polygon is mapped
    const boundary = await upsertFarmBoundary(adminSession, {
      farm_id: farm.id,
      geojson: {
        type: "Polygon",
        coordinates: [
          [
            [36.941, -0.542],
            [36.943, -0.542],
            [36.943, -0.54],
            [36.941, -0.54],
            [36.941, -0.542],
          ],
        ],
      },
      capture_method: "web_digitized",
    });
    expect(boundary.calculated_area_ha).toBeGreaterThan(4);

    // 5. Crops are registered
    const crop = await createCropRecord(adminSession, {
      farm_id: farm.id,
      farmer_id: farmer.id,
      cooperative_id: coop.id,
      crop_type: "Coffee",
      variety: "SL28",
      season: "2026 Main",
      planting_date: "2024-03-01",
      cultivated_area_ha: boundary.calculated_area_ha,
      expected_yield_kg: 3000,
      actual_yield_kg: 2880,
      crop_condition: "harvested",
      is_synthetic: true,
    });
    expect(crop.crop_type).toBe("Coffee");

    // 6. Production records are submitted (48 bags x 60kg = 2880kg)
    const prod = await createProductionRecord(adminSession, {
      cooperative_id: coop.id,
      farmer_id: farmer.id,
      farm_id: farm.id,
      crop_id: crop.id,
      crop_type: "Coffee",
      season: "2026 Main",
      harvest_date: "2026-11-10",
      quantity: 48,
      unit: "bags_60kg",
      expected_quantity_kg: 3000,
      quality_grade: "AA",
      is_synthetic: true,
    });
    expect(prod.normalized_kg).toBe(2880);

    // 7. Harvest batch is created
    const batch = await createHarvestBatch(adminSession, {
      batch_code: "E2E-BCH-001",
      crop_type: "Coffee",
      cooperative_id: coop.id,
      farmer_id: farmer.id,
      farm_id: farm.id,
      harvest_date: "2026-11-10",
      quantity_kg: 2880,
      unit: "kg",
      collection_point: "Othaya Wet Mill",
      processing_facility: "Nyeri Dry Mill",
      current_status: "harvest_registered",
      verification_status: "verified",
      public_summary_enabled: true,
      is_synthetic: true,
    });
    expect(batch.qr_token).toMatch(/^AT-/);

    // 8. Traceability events are recorded
    await addTraceabilityEvent(adminSession, {
      batch_id: batch.id,
      event_type: "harvest_registration",
      location_name: "Othaya Terrace Plot",
      actor_name: "Field Officer",
      quantity_kg: 2880,
      verification_state: "field_confirmed",
    });
    await addTraceabilityEvent(adminSession, {
      batch_id: batch.id,
      event_type: "delivery",
      location_name: "Nairobi Export Warehouse",
      actor_name: "Operations Manager",
      quantity_kg: 2850,
      verification_state: "document_verified",
    });

    // Public QR view exposes batch timeline without private farmer PII
    const publicBatch = await getPublicBatchByToken(batch.qr_token);
    expect(publicBatch).not.toBeNull();
    expect(publicBatch?.events.length).toBe(2);
    expect(JSON.stringify(publicBatch)).not.toContain("Grace Njeri");

    // 9 & 10. Documents uploaded and reviewed, plus inspection logged
    const doc = await uploadDocumentRecord(
      adminSession,
      {
        title: "Coop Registration Certificate",
        category: "cooperative_registration",
        entity_type: "cooperative",
        entity_id: coop.id,
        access_level: "investor_authorized",
      },
      {
        fileName: "coop-cert.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("synthetic-pdf-content"),
      }
    );
    const reviewedDoc = await reviewDocumentRecord(adminSession, doc.id, {
      review_status: "approved",
    });
    expect(reviewedDoc.review_status).toBe("approved");

    await uploadDocumentRecord(
      adminSession,
      {
        title: "Farmer Private ID",
        category: "farmer_id",
        entity_type: "farmer",
        entity_id: farmer.id,
        access_level: "internal",
      },
      {
        fileName: "id.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("private-id"),
      }
    );

    await createInspection(adminSession, {
      cooperative_id: coop.id,
      farmer_id: farmer.id,
      farm_id: farm.id,
      inspection_date: "2026-11-12",
      checklist_json: { boundary_verified: true },
      observations: "Boundary and harvest logbook confirmed.",
      overall_status: "passed",
      photo_document_ids: [],
      is_synthetic: true,
    });

    // 11. Investor view aggregates authorized data while blocking private farmer PII & internal docs
    const opportunity = await createOpportunity(adminSession, {
      cooperative_id: coop.id,
      title: "Othaya Coffee Export Facility",
      summary: "Verified seasonal aggregation pipeline for Othaya coffee growers.",
      country_id: COUNTRY_IDS.KE,
      primary_crop: "Coffee",
      target_season: "2026 Main",
      status: "open_for_review",
      verified_farmer_count: 1,
      estimated_production_kg: 3000,
      documented_hectares: boundary.calculated_area_ha,
      is_synthetic: true,
    });
    expect(opportunity.id).toBeTruthy();

    const investorSnapshot = await getWorkspaceSnapshot(investorSession);
    expect(investorSnapshot.farmers.length).toBe(0);
    expect(investorSnapshot.documents.some((d) => d.access_level === "internal")).toBe(
      false
    );
    expect(investorSnapshot.opportunities.length).toBe(1);

    // 12. Due diligence assessment generated
    const assessment = await runDueDiligenceAssessment(adminSession, {
      cooperative_id: coop.id,
      opportunity_id: opportunity.id,
    });
    expect(assessment.overall_completeness_pct).toBeGreaterThan(75);
    expect(assessment.farmer_registration_score).toBe(100);
    expect(assessment.boundary_availability_score).toBe(100);
    expect(assessment.traceability_coverage_score).toBe(100);

    // 13. Reports exported (CSV + PDF)
    const adminSnapshot = await getWorkspaceSnapshot(adminSession);
    const reportTable = buildReportTable("cooperatives", adminSnapshot, adminSession);
    const csv = renderReportCsv(reportTable);
    expect(csv).toContain("Nyeri Highland E2E Cooperative");
    expect(csv).toContain("E2E-COOP-001");

    const pdfBytes = renderReportPdf(reportTable);
    expect(pdfBytes.byteLength).toBeGreaterThan(500);
  });
});
