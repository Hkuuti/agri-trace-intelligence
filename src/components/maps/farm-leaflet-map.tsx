"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Cooperative, Farm, FarmBoundary, Farmer } from "@/types/domain";

interface FarmLeafletMapProps {
  farms: Farm[];
  boundaries: FarmBoundary[];
  cooperatives: Cooperative[];
  farmers: Farmer[];
  selectedFarmId?: string | null;
  drawingMode?: boolean;
  draftPoints?: Array<{ lat: number; lng: number }>;
  onAddDraftPoint?: (pt: { lat: number; lng: number }) => void;
  onSelectFarm?: (farmId: string) => void;
}

export function FarmLeafletMap({
  farms,
  boundaries,
  cooperatives,
  farmers,
  selectedFarmId,
  drawingMode = false,
  draftPoints = [],
  onAddDraftPoint,
  onSelectFarm,
}: FarmLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const drawGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-1.25, 33.8],
      zoom: 6,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    drawGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle map clicks when drawing mode is active
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (!drawingMode || !onAddDraftPoint) return;
      onAddDraftPoint({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };

    map.on("click", handleClick);
    if (containerRef.current) {
      containerRef.current.style.cursor = drawingMode ? "crosshair" : "grab";
    }
    return () => {
      map.off("click", handleClick);
    };
  }, [drawingMode, onAddDraftPoint]);

  // Render farms, boundaries, and cooperatives
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const farmerMap = new Map(farmers.map((f) => [f.id, f.full_name]));
    const coopMap = new Map(cooperatives.map((c) => [c.id, c.name]));
    const boundaryByFarm = new Map(boundaries.map((b) => [b.farm_id, b]));
    const boundsPoints: L.LatLngExpression[] = [];

    // Render cooperative hubs
    for (const coop of cooperatives) {
      if (coop.latitude === null || coop.longitude === null) continue;
      const hubMarker = L.circleMarker([coop.latitude, coop.longitude], {
        radius: 8,
        color: "#142A36",
        weight: 2,
        fillColor: "#142A36",
        fillOpacity: 0.75,
      }).bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;">
          <strong>${coop.name}</strong><br/>
          <span>Cooperative Hub &bull; ${coop.district}</span><br/>
          <span>Commodity: ${coop.primary_commodity}</span>
        </div>`
      );
      hubMarker.addTo(group);
      boundsPoints.push([coop.latitude, coop.longitude]);
    }

    // Render farm boundaries & markers
    for (const farm of farms) {
      const boundary = boundaryByFarm.get(farm.id);
      const isSelected = farm.id === selectedFarmId;
      const farmerName = farmerMap.get(farm.farmer_id) ?? "Assigned Farmer";
      const coopName = farm.cooperative_id
        ? (coopMap.get(farm.cooperative_id) ?? "Independent")
        : "Independent";

      if (boundary) {
        const ringLatLngs = boundary.geojson.coordinates[0].map(
          ([lng, lat]) => [lat, lng] as [number, number]
        );
        const poly = L.polygon(ringLatLngs, {
          color: isSelected ? "#142A36" : "#123C32",
          weight: isSelected ? 3 : 2,
          fillColor: isSelected ? "#4E9B70" : "#4E9B70",
          fillOpacity: isSelected ? 0.45 : 0.28,
        }).bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;">
            <strong>${farm.name}</strong> (${farm.farm_code})<br/>
            <span>Farmer: ${farmerName}</span><br/>
            <span>Cooperative: ${coopName}</span><br/>
            <span>Boundary Area: <strong>${boundary.calculated_area_ha.toFixed(2)} ha</strong></span><br/>
            <span>Perimeter: ${boundary.perimeter_m.toFixed(0)} m</span>
          </div>`
        );
        poly.on("click", () => onSelectFarm?.(farm.id));
        poly.addTo(group);
      }

      const marker = L.circleMarker([farm.latitude, farm.longitude], {
        radius: isSelected ? 7 : 5,
        color: "#FFFFFF",
        weight: 2,
        fillColor: boundary ? "#4E9B70" : "#D97706",
        fillOpacity: 1,
      }).bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;">
          <strong>${farm.name}</strong><br/>
          <span>Farmer: ${farmerName}</span><br/>
          <span>Area: ${farm.area_ha.toFixed(2)} ha &bull; ${boundary ? "Polygon Mapped" : "Point Only"}</span>
        </div>`
      );
      marker.on("click", () => onSelectFarm?.(farm.id));
      marker.addTo(group);
      boundsPoints.push([farm.latitude, farm.longitude]);
    }

    if (selectedFarmId) {
      const target = farms.find((f) => f.id === selectedFarmId);
      if (target) {
        map.setView([target.latitude, target.longitude], 15, { animate: true });
        return;
      }
    }

    if (boundsPoints.length > 0 && !drawingMode) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 14 });
    }
  }, [farms, boundaries, cooperatives, farmers, selectedFarmId, drawingMode, onSelectFarm]);

  // Render active drawing draft polygon
  useEffect(() => {
    const group = drawGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (draftPoints.length === 0) return;

    const latLngs = draftPoints.map((p) => [p.lat, p.lng] as [number, number]);
    if (draftPoints.length >= 3) {
      L.polygon(latLngs, {
        color: "#D97706",
        weight: 2.5,
        dashArray: "5, 5",
        fillColor: "#F59E0B",
        fillOpacity: 0.25,
      }).addTo(group);
    } else if (draftPoints.length === 2) {
      L.polyline(latLngs, { color: "#D97706", weight: 2.5, dashArray: "5, 5" }).addTo(group);
    }

    draftPoints.forEach((pt, idx) => {
      L.circleMarker([pt.lat, pt.lng], {
        radius: 5,
        color: "#142A36",
        weight: 2,
        fillColor: "#F59E0B",
        fillOpacity: 1,
      })
        .bindTooltip(`Vertex ${idx + 1}`)
        .addTo(group);
    });
  }, [draftPoints]);

  return (
    <div
      ref={containerRef}
      className="h-[460px] w-full rounded-xl border border-[#DCE4DE] overflow-hidden bg-[#E9EEEA]"
      aria-label="Interactive geospatial farm map"
    />
  );
}
