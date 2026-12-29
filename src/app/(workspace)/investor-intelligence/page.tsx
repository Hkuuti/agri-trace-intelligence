"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Plus,
  Search,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { computeOverviewMetrics } from "@/lib/domain/calculations";
import { formatNumber } from "@/lib/utils";

export default function InvestorIntelligencePage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create opportunity form
  const [coopId, setCoopId] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [primaryCrop, setPrimaryCrop] = useState("Coffee");
  const [targetSeason, setTargetSeason] = useState("2026-2027 Main");
  const [disclosureNotes, setDisclosureNotes] = useState("");

  const metrics = useMemo(() => {
    if (!snapshot) return null;
    return computeOverviewMetrics({
      farmers: snapshot.farmers,
      cooperatives: snapshot.cooperatives,
      farms: snapshot.farms,
      boundaries: snapshot.boundaries,
      production: snapshot.production,
      batches: snapshot.batches,
      documents: snapshot.documents,
    });
  }, [snapshot]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot || !metrics) return null;

  const countryMap = new Map(snapshot.countries.map((c) => [c.id, c.name]));
  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c]));

  const filteredOpps = snapshot.opportunities.filter((o) => {
    if (countryFilter !== "all" && o.country_id !== countryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.title.toLowerCase().includes(q) ||
      o.primary_crop.toLowerCase().includes(q) ||
      o.summary.toLowerCase().includes(q)
    );
  });

  const openModal = () => {
    const firstCoop = snapshot.cooperatives[0];
    setCoopId(firstCoop?.id ?? "");
    setTitle("");
    setSummary("");
    setPrimaryCrop(firstCoop?.primary_commodity ?? "Coffee");
    setTargetSeason("2026-2027 Main");
    setDisclosureNotes("");
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const coop = coopMap.get(coopId);
    if (!coop) return;
    setSaving(true);
    try {
      const coopFarms = snapshot.farms.filter((f) => f.cooperative_id === coop.id);
      const coopBoundaryFarmIds = new Set(snapshot.boundaries.map((b) => b.farm_id));
      const documentedHa = coopFarms
        .filter((f) => coopBoundaryFarmIds.has(f.id))
        .reduce((s, f) => s + f.area_ha, 0);
      const verifiedFarms = coopFarms.filter((f) => f.verification_status === "verified").length;
      const estimatedProd = snapshot.crops
        .filter((c) => c.cooperative_id === coop.id)
        .reduce((s, c) => s + c.expected_yield_kg, 0);

      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cooperative_id: coop.id,
          title,
          summary,
          country_id: coop.country_id,
          primary_crop: primaryCrop,
          target_season: targetSeason,
          status: "open_for_review",
          verified_farmer_count: verifiedFarms,
          estimated_production_kg: estimatedProd,
          documented_hectares: Number(documentedHa.toFixed(2)),
          data_disclosure_notes: disclosureNotes || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to publish opportunity profile.");
      await refresh();
      setModalOpen(false);
      notify({ kind: "success", title: "Opportunity profile created" });
    } catch (err) {
      notify({
        kind: "error",
        title: "Creation failed",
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
            Investor Intelligence
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Institutional supply-network visibility separating verified evidence, seasonal estimates, and missing documentation.
          </p>
        </div>
        {can("manage_opportunities") && snapshot.cooperatives.length > 0 && (
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" />
            Create Opportunity Profile
          </Button>
        )}
      </div>

      {/* Institutional Data Governance Banner */}
      <div className="bg-forest-banner flex items-start gap-3 rounded-2xl border border-[#123C32]/25 px-5 py-4 text-xs text-[#E3EFEA] shadow-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7ED0A0]" />
        <div className="leading-relaxed">
          <strong className="text-white">Institutional Data Governance Notice:</strong> AgriTrace
          Intelligence reports empirical farm, cooperative, traceability, and document counts. It
          does <strong className="text-[#9CE3BA]">not</strong> fabricate financial returns,
          investment valuations, or credit ratings. Individual farmer PII is omitted from
          institutional views.
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Verified Network Footprint</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {formatNumber(metrics.mappedHectares, 2)} ha
            </div>
            <div className="text-[11px] text-[#546974]">
              {metrics.farmsWithBoundariesCount} of {metrics.mappedFarmsCount} plots polygon-mapped
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Production Capacity (Recorded)</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {formatNumber(metrics.totalProductionKg / 1000, 2)} t
            </div>
            <div className="text-[11px] text-[#546974]">
              Est. expected: {formatNumber(metrics.expectedProductionKg / 1000, 2)} t
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Traceability Coverage</div>
            <div className="mt-1 text-2xl font-semibold text-[#123C32]">
              {metrics.traceableBatchesCount > 0
                ? `${((metrics.verifiedBatchesCount / metrics.traceableBatchesCount) * 100).toFixed(0)}%`
                : "0%"}
            </div>
            <div className="text-[11px] text-[#546974]">
              {metrics.verifiedBatchesCount} of {metrics.traceableBatchesCount} batches verified
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Authorized Documents</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {snapshot.documents.filter((d) => d.review_status === "approved").length}
            </div>
            <div className="text-[11px] text-[#546974]">
              Approved governance &amp; harvest filings
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search Opportunity Profiles */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#788C96]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search opportunity profiles by crop, region, or title..."
                className="pl-9"
              />
            </div>
            <Select value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
              <option value="all">All Countries</option>
              {snapshot.countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {filteredOpps.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No Opportunity Profiles Found"
          description="Create an opportunity profile linked to a verified cooperative to review readiness and evidence."
        />
      ) : (
        <div className="space-y-4">
          {filteredOpps.map((opp) => {
            const coop = coopMap.get(opp.cooperative_id);
            const assessment = snapshot.assessments.find(
              (a) => a.opportunity_id === opp.id || a.cooperative_id === opp.cooperative_id
            );
            return (
              <Card key={opp.id}>
                <CardHeader>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{opp.title}</CardTitle>
                      <Badge tone={statusToTone(opp.status)}>
                        {opp.status.replaceAll("_", " ")}
                      </Badge>
                      {opp.is_synthetic && <Badge tone="synthetic">Synthetic Demo</Badge>}
                    </div>
                    <CardDescription>
                      {coop?.name ?? "Cooperative"} &bull; {countryMap.get(opp.country_id)} &bull;{" "}
                      {opp.primary_crop} &bull; Season: {opp.target_season}
                    </CardDescription>
                  </div>
                  <Link href="/due-diligence">
                    <Button variant="outline" size="sm">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Due Diligence ({assessment ? `${assessment.overall_completeness_pct}%` : "Run"})
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs leading-relaxed text-[#455A64]">{opp.summary}</p>

                  {/* Explicit separation: Verified Facts vs Estimates vs Missing Evidence */}
                  <div className="grid gap-3 md:grid-cols-3 text-xs">
                    <div className="rounded-lg border border-[#BBDCC8] bg-[#E6F4EC]/50 p-3.5">
                      <div className="flex items-center gap-1.5 font-semibold text-[#123C32]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified Operational Facts
                      </div>
                      <ul className="mt-2 space-y-1 text-[#142A36]">
                        <li>Verified Farmers/Plots: {opp.verified_farmer_count}</li>
                        <li>Polygon-Documented Area: {formatNumber(opp.documented_hectares, 2)} ha</li>
                        <li>
                          Cooperative Status: {coop?.verification_status.replaceAll("_", " ") ?? "—"}
                        </li>
                      </ul>
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                        <Info className="h-3.5 w-3.5" />
                        Seasonal Estimates (Non-Guaranteed)
                      </div>
                      <ul className="mt-2 space-y-1 text-amber-950">
                        <li>
                          Est. Production Capacity: {formatNumber(opp.estimated_production_kg)} kg
                        </li>
                        <li>Target Season: {opp.target_season}</li>
                        <li>Financial Return / Valuation: Not computed by platform</li>
                      </ul>
                    </div>

                    <div className="rounded-lg border border-[#DCE4DE] bg-[#F7F9F7] p-3.5">
                      <div className="flex items-center gap-1.5 font-semibold text-[#142A36]">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-700" />
                        Missing / Unverified Evidence
                      </div>
                      <div className="mt-2 space-y-1 text-[#546974]">
                        {assessment && assessment.missing_requirements.length > 0 ? (
                          assessment.missing_requirements.slice(0, 2).map((m, idx) => (
                            <div key={idx}>• {m}</div>
                          ))
                        ) : assessment && assessment.unverified_requirements.length > 0 ? (
                          assessment.unverified_requirements.slice(0, 2).map((u, idx) => (
                            <div key={idx}>• {u}</div>
                          ))
                        ) : (
                          <div>{opp.data_disclosure_notes || "Run due diligence for full gap audit."}</div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Create Agricultural Opportunity Profile"
        description="Aggregate cooperative data into an institutional profile without fabricating financial ratings."
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Cooperative</FieldLabel>
            <Select value={coopId} onChange={(e) => setCoopId(e.target.value)} required>
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Opportunity Title</FieldLabel>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Nyeri Arabica Pre-Export Aggregation Profile"
              required
            />
          </div>
          <div>
            <FieldLabel required>Primary Crop</FieldLabel>
            <Input value={primaryCrop} onChange={(e) => setPrimaryCrop(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Target Season</FieldLabel>
            <Input value={targetSeason} onChange={(e) => setTargetSeason(e.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Operational Summary</FieldLabel>
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe cooperative supply chain scope, processing capacity, and evidence..."
              required
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Data Disclosure Notes</FieldLabel>
            <Textarea
              value={disclosureNotes}
              onChange={(e) => setDisclosureNotes(e.target.value)}
              placeholder="Note any known evidence gaps or pending verifications..."
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Publish Profile"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
