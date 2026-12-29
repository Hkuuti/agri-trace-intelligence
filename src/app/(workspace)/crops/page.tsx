"use client";

import React, { useMemo, useState } from "react";
import { Plus, Sprout } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { summarizeCrops } from "@/lib/domain/calculations";
import type { CropCondition } from "@/types/domain";
import { formatDate, formatNumber } from "@/lib/utils";

const STANDARD_CROPS = ["Coffee", "Cocoa", "Cassava", "Chilies", "Maize", "Tea", "Custom"];

export default function CropsPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [cropFilter, setCropFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [farmId, setFarmId] = useState("");
  const [cropChoice, setCropChoice] = useState("Coffee");
  const [customCrop, setCustomCrop] = useState("");
  const [variety, setVariety] = useState("");
  const [season, setSeason] = useState("2026 Main");
  const [plantingDate, setPlantingDate] = useState("2026-03-15");
  const [expectedHarvestDate, setExpectedHarvestDate] = useState("2026-11-15");
  const [cultivatedAreaHa, setCultivatedAreaHa] = useState("1.2");
  const [expectedYieldKg, setExpectedYieldKg] = useState("2000");
  const [actualYieldKg, setActualYieldKg] = useState("");
  const [condition, setCondition] = useState<CropCondition>("good");
  const [notes, setNotes] = useState("");

  const summaries = useMemo(() => {
    if (!snapshot) return [];
    return summarizeCrops(snapshot.crops);
  }, [snapshot]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const farmMap = new Map(snapshot.farms.map((f) => [f.id, f]));
  const filteredCrops = snapshot.crops.filter(
    (c) => cropFilter === "all" || c.crop_type === cropFilter
  );

  const openModal = () => {
    setFarmId(snapshot.farms[0]?.id ?? "");
    setCropChoice("Coffee");
    setCustomCrop("");
    setVariety("");
    setSeason("2026 Main");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const farm = farmMap.get(farmId);
    if (!farm) {
      notify({ kind: "error", title: "Select a valid farm plot" });
      return;
    }
    const cropType = cropChoice === "Custom" ? customCrop.trim() : cropChoice;
    if (!cropType) {
      notify({ kind: "error", title: "Enter a crop name" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/crops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farm_id: farm.id,
          farmer_id: farm.farmer_id,
          cooperative_id: farm.cooperative_id,
          crop_type: cropType,
          variety: variety || null,
          season,
          planting_date: plantingDate,
          expected_harvest_date: expectedHarvestDate || null,
          cultivated_area_ha: Number(cultivatedAreaHa),
          expected_yield_kg: Number(expectedYieldKg),
          actual_yield_kg: actualYieldKg ? Number(actualYieldKg) : null,
          crop_condition: condition,
          notes: notes || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Failed to register crop.");
      await refresh();
      setModalOpen(false);
      notify({
        kind: "success",
        title: "Crop registered",
        description: `${cropType} (${season}) recorded for ${farm.name}.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Crop registration failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Crop Intelligence
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Agronomic tracking across coffee, cocoa, cassava, chilies, maize, tea, and custom crops.
          </p>
        </div>
        {can("write_crops") && snapshot.farms.length > 0 && (
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" />
            Register Crop Cycle
          </Button>
        )}
      </div>

      {summaries.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summaries.map((s) => (
            <Card key={s.cropType}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#142A36]">{s.cropType}</span>
                  <Badge tone="verified">{s.recordCount} cycles</Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-[#546974]">Area</div>
                    <div className="font-semibold text-[#142A36]">{s.cultivatedAreaHa} ha</div>
                  </div>
                  <div>
                    <div className="text-[#546974]">Expected</div>
                    <div className="font-semibold text-[#142A36]">
                      {formatNumber(s.expectedYieldKg)} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-[#546974]">Actual</div>
                    <div className="font-semibold text-[#123C32]">
                      {formatNumber(s.actualYieldKg)} kg
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Registered Crop Cycles</CardTitle>
            <CardDescription>Planting schedules, cultivated acreage, yields, and crop health</CardDescription>
          </div>
          <Select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">All Crop Types</option>
            {summaries.map((s) => (
              <option key={s.cropType} value={s.cropType}>
                {s.cropType}
              </option>
            ))}
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          {filteredCrops.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Sprout className="h-5 w-5" />}
                title="No Crop Cycles Registered"
                description="Associate a crop variety, planting season, and expected yield with a mapped farm plot."
                actionLabel={can("write_crops") && snapshot.farms.length > 0 ? "Register Crop Cycle" : undefined}
                onAction={openModal}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Crop &amp; Variety</th>
                    <th className="px-4 py-3 font-medium">Farm Plot</th>
                    <th className="px-4 py-3 font-medium">Season</th>
                    <th className="px-4 py-3 font-medium">Planting / Harvest</th>
                    <th className="px-4 py-3 font-medium">Area</th>
                    <th className="px-4 py-3 font-medium">Expected vs Actual</th>
                    <th className="px-4 py-3 font-medium">Condition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EF]">
                  {filteredCrops.map((crop) => {
                    const farm = farmMap.get(crop.farm_id);
                    return (
                      <tr key={crop.id} className="hover:bg-[#F7F9F7]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#142A36]">{crop.crop_type}</div>
                          <div className="text-[11px] text-[#546974]">{crop.variety ?? "Standard"}</div>
                        </td>
                        <td className="px-4 py-3">{farm?.name ?? "Farm Plot"}</td>
                        <td className="px-4 py-3">{crop.season}</td>
                        <td className="px-4 py-3">
                          <div>{formatDate(crop.planting_date)}</div>
                          <div className="text-[11px] text-[#546974]">
                            Harvest: {formatDate(crop.actual_harvest_date ?? crop.expected_harvest_date)}
                          </div>
                        </td>
                        <td className="px-4 py-3">{crop.cultivated_area_ha.toFixed(2)} ha</td>
                        <td className="px-4 py-3">
                          <div>Exp: {formatNumber(crop.expected_yield_kg)} kg</div>
                          <div className="font-medium text-[#123C32]">
                            Act:{" "}
                            {crop.actual_yield_kg !== null
                              ? `${formatNumber(crop.actual_yield_kg)} kg`
                              : "Pending"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={statusToTone(crop.crop_condition === "excellent" ? "verified" : crop.crop_condition === "good" ? "completed" : "pending_review")}>
                            {crop.crop_condition.replaceAll("_", " ")}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Register Crop Cycle"
        description="Track planting dates, cultivated hectares, expected yield, and agronomic condition."
      >
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Farm Plot</FieldLabel>
            <Select value={farmId} onChange={(e) => setFarmId(e.target.value)} required>
              {snapshot.farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.area_ha.toFixed(2)} ha)
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Crop Type</FieldLabel>
            <Select value={cropChoice} onChange={(e) => setCropChoice(e.target.value)}>
              {STANDARD_CROPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          {cropChoice === "Custom" ? (
            <div>
              <FieldLabel required>Custom Crop Name</FieldLabel>
              <Input
                value={customCrop}
                onChange={(e) => setCustomCrop(e.target.value)}
                placeholder="e.g. Macadamia"
                required
              />
            </div>
          ) : (
            <div>
              <FieldLabel>Variety / Cultivar</FieldLabel>
              <Input
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g. SL28 Arabica"
              />
            </div>
          )}
          <div>
            <FieldLabel required>Season</FieldLabel>
            <Input value={season} onChange={(e) => setSeason(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Cultivated Area (ha)</FieldLabel>
            <Input
              type="number"
              step="0.01"
              value={cultivatedAreaHa}
              onChange={(e) => setCultivatedAreaHa(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Planting Date</FieldLabel>
            <Input
              type="date"
              value={plantingDate}
              onChange={(e) => setPlantingDate(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel>Expected Harvest Date</FieldLabel>
            <Input
              type="date"
              value={expectedHarvestDate}
              onChange={(e) => setExpectedHarvestDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel required>Expected Yield (kg)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={expectedYieldKg}
              onChange={(e) => setExpectedYieldKg(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel>Actual Yield (kg, optional)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={actualYieldKg}
              onChange={(e) => setActualYieldKg(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Crop Condition</FieldLabel>
            <Select
              value={condition}
              onChange={(e) => setCondition(e.target.value as CropCondition)}
            >
              <option value="excellent">Excellent</option>
              <option value="good">Good</option>
              <option value="moderate_stress">Moderate Stress</option>
              <option value="poor">Poor</option>
              <option value="harvested">Harvested</option>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Agronomic Notes</FieldLabel>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Crop Cycle"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
