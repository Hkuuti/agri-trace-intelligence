"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Layers, MapPin, PencilRuler, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { buildPolygonFromLatLngPoints, computePolygonMetrics } from "@/lib/geo/polygon-utils";
import { formatNumber } from "@/lib/utils";

const FarmLeafletMap = dynamic(
  () => import("@/components/maps/farm-leaflet-map").then((m) => m.FarmLeafletMap),
  { ssr: false, loading: () => <LoadingState label="Loading OpenStreetMap geospatial canvas..." /> }
);

export default function MapPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [countryFilter, setCountryFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [coopFilter, setCoopFilter] = useState("all");
  const [selectedFarmId, setSelectedFarmId] = useState<string | null>(null);

  const [drawingMode, setDrawingMode] = useState(false);
  const [targetFarmId, setTargetFarmId] = useState<string>("");
  const [draftPoints, setDraftPoints] = useState<Array<{ lat: number; lng: number }>>([]);
  const [savingBoundary, setSavingBoundary] = useState(false);

  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [savingFarm, setSavingFarm] = useState(false);
  const [farmerId, setFarmerId] = useState("");
  const [farmCode, setFarmCode] = useState("");
  const [farmName, setFarmName] = useState("");
  const [farmDistrict, setFarmDistrict] = useState("");
  const [farmVillage, setFarmVillage] = useState("");
  const [farmLat, setFarmLat] = useState("-0.4800");
  const [farmLng, setFarmLng] = useState("37.1250");
  const [farmAreaHa, setFarmAreaHa] = useState("1.5");

  const filteredFarms = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.farms.filter((f) => {
      if (countryFilter !== "all" && f.country_id !== countryFilter) return false;
      if (regionFilter !== "all" && f.region_id !== regionFilter) return false;
      if (coopFilter !== "all" && f.cooperative_id !== coopFilter) return false;
      return true;
    });
  }, [snapshot, countryFilter, regionFilter, coopFilter]);

  const draftMetrics = useMemo(() => {
    if (draftPoints.length < 3) return null;
    try {
      const poly = buildPolygonFromLatLngPoints(draftPoints);
      return computePolygonMetrics(poly);
    } catch {
      return null;
    }
  }, [draftPoints]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const farmerMap = new Map(snapshot.farmers.map((f) => [f.id, f.full_name]));
  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));
  const boundaryMap = new Map(snapshot.boundaries.map((b) => [b.farm_id, b]));
  const filteredFarmIds = new Set(filteredFarms.map((f) => f.id));
  const filteredBoundaries = snapshot.boundaries.filter((b) =>
    filteredFarmIds.has(b.farm_id)
  );
  const activeFarm = filteredFarms.find((f) => f.id === selectedFarmId) ?? null;
  const activeBoundary = activeFarm ? boundaryMap.get(activeFarm.id) : null;

  const openFarmModal = () => {
    const firstFarmer = snapshot.farmers[0];
    setFarmerId(firstFarmer?.id ?? "");
    setFarmCode(`FRM-${Date.now().toString().slice(-5)}`);
    setFarmName("");
    setFarmDistrict(firstFarmer?.district ?? "");
    setFarmVillage(firstFarmer?.village ?? "");
    setFarmLat("-0.4800");
    setFarmLng("37.1250");
    setFarmAreaHa("1.5");
    setFarmModalOpen(true);
  };

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    const farmer = snapshot.farmers.find((f) => f.id === farmerId);
    if (!farmer) {
      notify({ kind: "error", title: "Select a farmer first" });
      return;
    }
    setSavingFarm(true);
    try {
      const res = await fetch("/api/farms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmer_id: farmer.id,
          cooperative_id: farmer.cooperative_id,
          farm_code: farmCode,
          name: farmName,
          country_id: farmer.country_id,
          region_id: farmer.region_id,
          district: farmDistrict,
          village: farmVillage,
          latitude: Number(farmLat),
          longitude: Number(farmLng),
          area_ha: Number(farmAreaHa),
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to save farm.");
      await refresh();
      setFarmModalOpen(false);
      setSelectedFarmId(body.data.id);
      notify({
        kind: "success",
        title: "Farm registered",
        description: `${farmName} plotted at ${farmLat}, ${farmLng}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Farm creation failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSavingFarm(false);
    }
  };

  const startDrawing = (farmIdToEdit?: string) => {
    const chosenId = farmIdToEdit || selectedFarmId || filteredFarms[0]?.id || "";
    if (!chosenId) {
      notify({ kind: "info", title: "Register a farm first before mapping its boundary." });
      return;
    }
    setTargetFarmId(chosenId);
    setSelectedFarmId(chosenId);
    setDraftPoints([]);
    setDrawingMode(true);
  };

  const handleSaveBoundary = async () => {
    if (!targetFarmId || draftPoints.length < 3) return;
    setSavingBoundary(true);
    try {
      const geojson = buildPolygonFromLatLngPoints(draftPoints);
      const res = await fetch("/api/boundaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farm_id: targetFarmId,
          geojson,
          capture_method: "web_digitized",
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Boundary save failed.");
      await refresh();
      setDrawingMode(false);
      setDraftPoints([]);
      notify({
        kind: "success",
        title: "Farm boundary saved",
        description: `Calculated geodesic area: ${body.data.calculated_area_ha.toFixed(2)} ha.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Boundary save failed",
        description: err instanceof Error ? err.message : "Invalid polygon",
      });
    } finally {
      setSavingBoundary(false);
    }
  };

  const totalMappedHa = filteredFarms.reduce((s, f) => s + f.area_ha, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Geospatial Farm Mapping
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Interactive OpenStreetMap layers, farm GPS coordinates, GeoJSON boundary polygons, and Turf.js geodesic calculation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can("write_farms") && snapshot.farmers.length > 0 && (
            <Button variant="outline" size="sm" onClick={openFarmModal}>
              <Plus className="h-3.5 w-3.5" />
              Add Farm Plot
            </Button>
          )}
          {can("write_boundaries") && filteredFarms.length > 0 && !drawingMode && (
            <Button size="sm" onClick={() => startDrawing()}>
              <PencilRuler className="h-3.5 w-3.5" />
              Draw Boundary Polygon
            </Button>
          )}
        </div>
      </div>

      {/* Filters & Spatial Telemetry Strip */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <Select
              value={countryFilter}
              onChange={(e) => {
                setCountryFilter(e.target.value);
                setRegionFilter("all");
              }}
            >
              <option value="all">All Countries</option>
              {snapshot.countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
              <option value="all">All Regions</option>
              {snapshot.regions
                .filter((r) => countryFilter === "all" || r.country_id === countryFilter)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </Select>
            <Select value={coopFilter} onChange={(e) => setCoopFilter(e.target.value)}>
              <option value="all">All Cooperatives</option>
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <div className="flex items-center justify-between rounded-xl border border-[#DCE4DE] bg-[#FAFBF9] px-3.5 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#546974]">
                <Layers className="h-3.5 w-3.5 text-[#4E9B70]" />
                Filtered:
              </span>
              <span className="font-mono font-semibold text-[#123C32] tabular-nums">
                {filteredFarms.length} plots &bull; {formatNumber(totalMappedHa, 2)} ha
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {drawingMode && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50/95 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-xs text-amber-950">
            <div className="font-semibold">
              Boundary Digitization Active — Click on the map to add vertices ({draftPoints.length} placed)
            </div>
            <div>
              Target Farm:{" "}
              <select
                value={targetFarmId}
                onChange={(e) => setTargetFarmId(e.target.value)}
                className="ml-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium"
              >
                {filteredFarms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.farm_code})
                  </option>
                ))}
              </select>
              {draftMetrics && (
                <span className="ml-3 font-mono font-semibold text-[#123C32]">
                  Preview: {draftMetrics.calculated_area_ha.toFixed(2)} ha &bull;{" "}
                  {draftMetrics.perimeter_m.toFixed(0)} m perimeter
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDraftPoints((pts) => pts.slice(0, -1))}
              disabled={draftPoints.length === 0}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo Vertex
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDrawingMode(false);
                setDraftPoints([]);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Cancel
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={handleSaveBoundary}
              disabled={!draftMetrics || savingBoundary}
            >
              <Check className="h-3.5 w-3.5" />
              {savingBoundary ? "Saving..." : "Save Boundary"}
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="surface-card p-2 rounded-3xl">
            <div className="console-recessed-3d relative overflow-hidden rounded-2xl border border-[#123C32]/15">
              <FarmLeafletMap
                farms={filteredFarms}
                boundaries={filteredBoundaries}
                cooperatives={snapshot.cooperatives}
                farmers={snapshot.farmers}
                selectedFarmId={selectedFarmId}
                drawingMode={drawingMode}
                draftPoints={draftPoints}
                onAddDraftPoint={(pt) => setDraftPoints((prev) => [...prev, pt])}
                onSelectFarm={(id) => setSelectedFarmId(id)}
              />
              {/* Floating 3D Glass Map Legend */}
              <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl border border-white/25 border-b-2 border-b-black/45 bg-[#142A36]/92 px-3.5 py-2 text-[11px] text-white shadow-[0_14px_30px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4E9B70] ring-1 ring-white shadow-[0_0_8px_#4E9B70]" />
                  Polygon Mapped
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 ring-1 ring-white" />
                  Point Only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#142A36] ring-2 ring-white" />
                  Cooperative Hub
                </span>
              </div>
            </div>
          </div>

          {activeFarm && (
            <Card>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#142A36]">
                      {activeFarm.name}
                    </span>
                    <Badge tone={statusToTone(activeFarm.verification_status)}>
                      {activeFarm.verification_status.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <div className="text-[#546974]">
                    Code: <span className="font-mono">{activeFarm.farm_code}</span> &bull;{" "}
                    {activeFarm.cooperative_id
                      ? (coopMap.get(activeFarm.cooperative_id) ?? "Cooperative")
                      : "Independent"}{" "}
                    &bull; Tenure: {activeFarm.land_tenure_type}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#546974]">Area</div>
                    <div className="font-mono font-semibold text-[#123C32]">
                      {activeFarm.area_ha.toFixed(2)} ha
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#546974]">
                      Perimeter
                    </div>
                    <div className="font-mono font-semibold text-[#142A36]">
                      {activeBoundary ? `${activeBoundary.perimeter_m.toFixed(0)} m` : "—"}
                    </div>
                  </div>
                  {can("write_boundaries") && (
                    <Button size="sm" variant="outline" onClick={() => startDrawing(activeFarm.id)}>
                      <PencilRuler className="h-3.5 w-3.5" />
                      {activeBoundary ? "Redraw" : "Digitize"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-4">
          <Card className="flex h-[460px] flex-col">
            <CardHeader>
              <div>
                <CardTitle>Mapped Plots ({filteredFarms.length})</CardTitle>
                <CardDescription>Select a plot to inspect or digitize boundary</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {filteredFarms.length === 0 ? (
                <EmptyState
                  icon={<MapPin className="h-5 w-5" />}
                  title="No Farm Plots"
                  description="Add a farm plot linked to a registered farmer to begin geospatial mapping."
                />
              ) : (
                filteredFarms.map((farm) => {
                  const boundary = boundaryMap.get(farm.id);
                  const active = selectedFarmId === farm.id;
                  return (
                    <div
                      key={farm.id}
                      onClick={() => setSelectedFarmId(farm.id)}
                      className={`rounded-xl border p-3.5 text-xs transition-all cursor-pointer ${
                        active
                          ? "border-[#123C32] bg-[#E8F6EE]/60 shadow-xs"
                          : "border-[#EDF2EE] bg-[#FAFBF9] hover:border-[#C5D5CA] hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#142A36]">{farm.name}</span>
                        <Badge tone={boundary ? "verified" : statusToTone("pending_review")}>
                          {boundary ? `${boundary.calculated_area_ha.toFixed(2)} ha` : "No Polygon"}
                        </Badge>
                      </div>
                      <div className="mt-1 text-[#546974]">
                        {farmerMap.get(farm.farmer_id) ?? "Farmer"} &bull; {farm.district}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#546974]">
                        <span className="font-mono">
                          {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)}
                        </span>
                        {can("write_boundaries") && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startDrawing(farm.id);
                            }}
                            className="font-semibold text-[#123C32] hover:underline"
                          >
                            {boundary ? "Redraw" : "Digitize"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={farmModalOpen}
        onOpenChange={setFarmModalOpen}
        title="Register Farm Plot"
        description="Associate a GPS-located farm plot with a farmer and cooperative."
      >
        <form onSubmit={handleCreateFarm} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Associated Farmer</FieldLabel>
            <Select value={farmerId} onChange={(e) => setFarmerId(e.target.value)} required>
              {snapshot.farmers.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name} ({f.farmer_code})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Farm Code</FieldLabel>
            <Input value={farmCode} onChange={(e) => setFarmCode(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Plot Name</FieldLabel>
            <Input
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder="e.g. Ridge Terrace Plot B"
              required
            />
          </div>
          <div>
            <FieldLabel required>District</FieldLabel>
            <Input value={farmDistrict} onChange={(e) => setFarmDistrict(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Village</FieldLabel>
            <Input value={farmVillage} onChange={(e) => setFarmVillage(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Latitude (WGS84)</FieldLabel>
            <Input
              type="number"
              step="0.000001"
              value={farmLat}
              onChange={(e) => setFarmLat(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Longitude (WGS84)</FieldLabel>
            <Input
              type="number"
              step="0.000001"
              value={farmLng}
              onChange={(e) => setFarmLng(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Estimated Area (ha)</FieldLabel>
            <Input
              type="number"
              step="0.01"
              value={farmAreaHa}
              onChange={(e) => setFarmAreaHa(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFarmModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingFarm}>
              {savingFarm ? "Saving..." : "Save Farm"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
