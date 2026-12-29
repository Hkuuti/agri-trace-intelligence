"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Tractor } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import type { ProductionUnit } from "@/types/domain";
import { formatDate, formatNumber } from "@/lib/utils";

export default function ProductionPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [farmId, setFarmId] = useState("");
  const [cropType, setCropType] = useState("Coffee");
  const [season, setSeason] = useState("2026 Main");
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [quantity, setQuantity] = useState("1500");
  const [unit, setUnit] = useState<ProductionUnit>("kg");
  const [expectedKg, setExpectedKg] = useState("1600");
  const [qualityGrade, setQualityGrade] = useState("Grade A");
  const [moisturePct, setMoisturePct] = useState("11.0");

  const coopAggregation = useMemo(() => {
    if (!snapshot) return [];
    const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));
    const grouped = new Map<
      string,
      { cooperative: string; actualKg: number; expectedKg: number }
    >();
    for (const rec of snapshot.production) {
      const name = rec.cooperative_id
        ? (coopMap.get(rec.cooperative_id) ?? "Independent")
        : "Independent";
      const existing = grouped.get(name) ?? {
        cooperative: name.replace(" (Synthetic)", ""),
        actualKg: 0,
        expectedKg: 0,
      };
      existing.actualKg += rec.normalized_kg;
      existing.expectedKg += rec.expected_quantity_kg;
      grouped.set(name, existing);
    }
    return Array.from(grouped.values());
  }, [snapshot]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const farmMap = new Map(snapshot.farms.map((f) => [f.id, f]));
  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));

  const totalActualKg = snapshot.production.reduce((s, p) => s + p.normalized_kg, 0);
  const totalExpectedKg = snapshot.production.reduce((s, p) => s + p.expected_quantity_kg, 0);
  const attainmentPct =
    totalExpectedKg > 0 ? ((totalActualKg / totalExpectedKg) * 100).toFixed(1) : "0.0";

  const openModal = () => {
    setFarmId(snapshot.farms[0]?.id ?? "");
    setCropType("Coffee");
    setSeason("2026 Main");
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const farm = farmMap.get(farmId);
    if (!farm) {
      notify({ kind: "error", title: "Select a valid farm plot" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cooperative_id: farm.cooperative_id,
          farmer_id: farm.farmer_id,
          farm_id: farm.id,
          crop_type: cropType,
          season,
          harvest_date: harvestDate,
          quantity: Number(quantity),
          unit,
          expected_quantity_kg: Number(expectedKg),
          quality_grade: qualityGrade,
          moisture_pct: moisturePct ? Number(moisturePct) : null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to submit production record.");
      await refresh();
      setModalOpen(false);
      notify({
        kind: "success",
        title: "Production record saved",
        description: `Normalized weight: ${formatNumber(body.data.normalized_kg)} kg.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Submission failed",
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
            Agricultural Production
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Harvest logs with multi-unit normalization (kg, metric tons, 60kg bags) and expected vs. actual variance.
          </p>
        </div>
        {can("write_production") && snapshot.farms.length > 0 && (
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" />
            Submit Production Record
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Recorded Harvest Volume</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {formatNumber(totalActualKg)} kg
            </div>
            <div className="text-[11px] text-[#546974]">
              {(totalActualKg / 1000).toFixed(2)} metric tons across {snapshot.production.length} records
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Expected Target Volume</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {formatNumber(totalExpectedKg)} kg
            </div>
            <div className="text-[11px] text-[#546974]">Baseline seasonal projection</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Yield Attainment</div>
            <div className="mt-1 text-2xl font-semibold text-[#123C32]">{attainmentPct}%</div>
            <div className="text-[11px] text-[#546974]">Actual divided by expected output</div>
          </CardContent>
        </Card>
      </div>

      {snapshot.production.length === 0 ? (
        <EmptyState
          icon={<Tractor className="h-5 w-5" />}
          title="No Production Records Submitted"
          description="Record harvest weights, moisture percentages, and quality grades for registered farms."
          actionLabel={can("write_production") && snapshot.farms.length > 0 ? "Submit Production Record" : undefined}
          onAction={openModal}
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Cooperative Production Aggregation (kg)</CardTitle>
                <CardDescription>Expected vs. actual harvested volume by cooperative</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coopAggregation}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" />
                    <XAxis dataKey="cooperative" tick={{ fontSize: 11, fill: "#546974" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#546974" }} />
                    <Tooltip />
                    <Bar dataKey="expectedKg" name="Expected (kg)" fill="#CBD8CF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="actualKg" name="Actual (kg)" fill="#4E9B70" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Harvest &amp; Production Ledger</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Harvest Date</th>
                      <th className="px-4 py-3 font-medium">Crop &amp; Season</th>
                      <th className="px-4 py-3 font-medium">Cooperative / Farm</th>
                      <th className="px-4 py-3 font-medium">Entered Qty</th>
                      <th className="px-4 py-3 font-medium">Normalized (kg)</th>
                      <th className="px-4 py-3 font-medium">Expected (kg)</th>
                      <th className="px-4 py-3 font-medium">Grade / Moisture</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EF]">
                    {snapshot.production.map((rec) => {
                      const farm = farmMap.get(rec.farm_id);
                      const coop = rec.cooperative_id ? coopMap.get(rec.cooperative_id) : "Independent";
                      return (
                        <tr key={rec.id} className="hover:bg-[#F7F9F7]">
                          <td className="px-4 py-3">{formatDate(rec.harvest_date)}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#142A36]">{rec.crop_type}</div>
                            <div className="text-[11px] text-[#546974]">{rec.season}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div>{farm?.name ?? "Farm Plot"}</div>
                            <div className="text-[11px] text-[#546974]">{coop}</div>
                          </td>
                          <td className="px-4 py-3">
                            {rec.quantity} {rec.unit}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#123C32]">
                            {formatNumber(rec.normalized_kg)} kg
                          </td>
                          <td className="px-4 py-3">{formatNumber(rec.expected_quantity_kg)} kg</td>
                          <td className="px-4 py-3">
                            {rec.quality_grade}{" "}
                            {rec.moisture_pct !== null ? `• ${rec.moisture_pct}%` : ""}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Submit Production Record"
        description="Units are automatically normalized to kilograms for cross-cooperative comparison."
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Farm Plot</FieldLabel>
            <Select value={farmId} onChange={(e) => setFarmId(e.target.value)} required>
              {snapshot.farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Crop Type</FieldLabel>
            <Input value={cropType} onChange={(e) => setCropType(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Season</FieldLabel>
            <Input value={season} onChange={(e) => setSeason(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Harvest Date</FieldLabel>
            <Input
              type="date"
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Quality Grade</FieldLabel>
            <Input value={qualityGrade} onChange={(e) => setQualityGrade(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Quantity</FieldLabel>
            <Input
              type="number"
              step="0.01"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Unit</FieldLabel>
            <Select value={unit} onChange={(e) => setUnit(e.target.value as ProductionUnit)}>
              <option value="kg">Kilograms (kg)</option>
              <option value="metric_tons">Metric Tons (1,000 kg)</option>
              <option value="bags_60kg">60 kg Bags</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Expected Quantity (kg)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={expectedKg}
              onChange={(e) => setExpectedKg(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Moisture (%)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={moisturePct}
              onChange={(e) => setMoisturePct(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Production"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
