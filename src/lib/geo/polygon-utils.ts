import area from "@turf/area";
import centroid from "@turf/centroid";
import length from "@turf/length";
import type { GeoJsonPolygon } from "@/types/domain";

export interface PolygonMetrics {
  calculated_area_ha: number;
  perimeter_m: number;
  centroid_lat: number;
  centroid_lng: number;
}

export function normalizePolygonRing(ring: number[][]): number[][] {
  if (ring.length < 3) {
    throw new Error("A farm boundary polygon requires at least 3 distinct vertices.");
  }

  const validPoints = ring.filter(
    (pt) =>
      Array.isArray(pt) &&
      pt.length >= 2 &&
      Number.isFinite(pt[0]) &&
      Number.isFinite(pt[1]) &&
      pt[0] >= -180 &&
      pt[0] <= 180 &&
      pt[1] >= -90 &&
      pt[1] <= 90
  );

  if (validPoints.length < 3) {
    throw new Error("Invalid WGS84 coordinates in boundary polygon.");
  }

  const closed = [...validPoints.map(([lng, lat]) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))])];
  const first = closed[0];
  const last = closed[closed.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    closed.push([first[0], first[1]]);
  }

  if (closed.length < 4) {
    throw new Error("Closed polygon ring must contain at least 4 coordinates.");
  }

  return closed;
}

export function buildPolygonFromLatLngPoints(points: Array<{ lat: number; lng: number }>): GeoJsonPolygon {
  const ring = normalizePolygonRing(points.map((p) => [p.lng, p.lat]));
  return {
    type: "Polygon",
    coordinates: [ring],
  };
}

export function validateGeoJsonPolygon(geojson: unknown): GeoJsonPolygon {
  if (!geojson || typeof geojson !== "object") {
    throw new Error("Boundary GeoJSON must be an object.");
  }

  const candidate = geojson as { type?: string; coordinates?: unknown };
  if (candidate.type !== "Polygon" || !Array.isArray(candidate.coordinates) || candidate.coordinates.length === 0) {
    throw new Error("Boundary GeoJSON must be a valid GeoJSON Polygon.");
  }

  const outerRing = candidate.coordinates[0];
  if (!Array.isArray(outerRing)) {
    throw new Error("Polygon outer ring must be an array of [lng, lat] pairs.");
  }

  return {
    type: "Polygon",
    coordinates: [normalizePolygonRing(outerRing as number[][])],
  };
}

export function computePolygonMetrics(polygon: GeoJsonPolygon): PolygonMetrics {
  const validated = validateGeoJsonPolygon(polygon);
  const feature = {
    type: "Feature" as const,
    properties: {},
    geometry: validated,
  };

  const areaSqMeters = area(feature);
  const calculatedAreaHa = Number((areaSqMeters / 10000).toFixed(4));
  if (calculatedAreaHa <= 0) {
    throw new Error("Polygon area must be greater than 0 hectares.");
  }

  const perimeterKm = length(
    {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: validated.coordinates[0],
      },
    },
    { units: "kilometers" }
  );

  const center = centroid(feature);
  const [lng, lat] = center.geometry.coordinates;

  return {
    calculated_area_ha: calculatedAreaHa,
    perimeter_m: Number((perimeterKm * 1000).toFixed(2)),
    centroid_lat: Number(lat.toFixed(6)),
    centroid_lng: Number(lng.toFixed(6)),
  };
}
