import { describe, expect, it } from "vitest";
import {
  buildPolygonFromLatLngPoints,
  computePolygonMetrics,
} from "@/lib/geo/polygon-utils";
import {
  calculateCooperativeDueDiligence,
  computeOverviewMetrics,
  normalizeProductionToKg,
} from "@/lib/domain/calculations";
import { createSyntheticDemoState } from "@/lib/data/synthetic-seed";

describe("Geospatial Polygon Calculations", () => {
  it("closes an open lat/lng vertex ring and calculates positive geodesic area & perimeter", () => {
    const polygon = buildPolygonFromLatLngPoints([
      { lat: -0.479, lng: 37.121 },
      { lat: -0.479, lng: 37.123 },
      { lat: -0.477, lng: 37.123 },
      { lat: -0.477, lng: 37.121 },
    ]);

    expect(polygon.coordinates[0].length).toBe(5);
    const metrics = computePolygonMetrics(polygon);
    expect(metrics.calculated_area_ha).toBeGreaterThan(4);
    expect(metrics.calculated_area_ha).toBeLessThan(6);
    expect(metrics.perimeter_m).toBeGreaterThan(800);
    expect(metrics.centroid_lat).toBeCloseTo(-0.478, 2);
  });

  it("rejects fewer than 3 vertices", () => {
    expect(() =>
      buildPolygonFromLatLngPoints([
        { lat: -0.479, lng: 37.121 },
        { lat: -0.479, lng: 37.123 },
      ])
    ).toThrow(/at least 3/);
  });
});

describe("Production & Due Diligence Calculations", () => {
  it("normalizes kg, metric_tons, and bags_60kg consistently", () => {
    expect(normalizeProductionToKg(250, "kg")).toBe(250);
    expect(normalizeProductionToKg(2.5, "metric_tons")).toBe(2500);
    expect(normalizeProductionToKg(10, "bags_60kg")).toBe(600);
  });

  it("computes overview metrics and due diligence completeness transparently", () => {
    const seed = createSyntheticDemoState();
    const overview = computeOverviewMetrics({
      farmers: seed.farmers,
      cooperatives: seed.cooperatives,
      farms: seed.farms,
      boundaries: seed.farm_boundaries,
      production: seed.production_records,
      batches: seed.harvest_batches,
      documents: seed.documents,
    });

    expect(overview.registeredFarmers).toBe(10);
    expect(overview.cooperativesCount).toBe(4);
    expect(overview.mappedFarmsCount).toBe(10);
    expect(overview.farmsWithBoundariesCount).toBe(8);
    expect(overview.totalProductionKg).toBeGreaterThan(20000);

    const rulindo = seed.cooperatives[3];
    const dd = calculateCooperativeDueDiligence({
      organizationId: rulindo.organization_id,
      cooperative: rulindo,
      opportunityId: null,
      assessorId: null,
      farmers: seed.farmers,
      farms: seed.farms,
      boundaries: seed.farm_boundaries,
      production: seed.production_records,
      batches: seed.harvest_batches,
      events: seed.traceability_events,
      inspections: seed.inspections,
      documents: seed.documents,
    });

    expect(dd.boundary_availability_score).toBe(0);
    expect(dd.missing_requirements.length).toBeGreaterThan(0);
    expect(dd.methodology_note).toContain("NOT a financial credit rating");
  });
});
