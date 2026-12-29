"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Globe2,
  MapPin,
  QrCode,
  ShieldCheck,
  Sprout,
  Tractor,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { computeOverviewMetrics } from "@/lib/domain/calculations";
import { formatDate, formatNumber } from "@/lib/utils";

const CHART_COLORS = ["#123C32", "#4E9B70", "#142A36", "#7FB798", "#A3C9B4", "#3E6B5C"];

function ExecutiveTooltip({
  active,
  payload,
  label,
  unit = "",
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string;
  unit?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#142A36] px-3.5 py-2.5 text-xs text-white shadow-xl">
      {label && <div className="mb-1.5 font-semibold text-[#9CE3BA]">{label}</div>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#D1E0DB]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || "#4E9B70" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {typeof entry.value === "number" ? formatNumber(entry.value) : entry.value}
              {unit ? ` ${unit}` : ""}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { snapshot, loading, error, refresh, session } = useWorkspace();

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

  const registrationTrends = useMemo(() => {
    if (!snapshot) return [];
    const byMonth = new Map<string, number>();
    const sorted = [...snapshot.farmers].sort((a, b) =>
      a.registration_date.localeCompare(b.registration_date)
    );
    let running = 0;
    for (const f of sorted) {
      const month = f.registration_date.slice(0, 7);
      running += 1;
      byMonth.set(month, running);
    }
    return Array.from(byMonth.entries()).map(([month, cumulative]) => ({
      month,
      farmers: cumulative,
    }));
  }, [snapshot]);

  const productionByCrop = useMemo(() => {
    if (!snapshot) return [];
    const map = new Map<string, { crop: string; actualKg: number; expectedKg: number }>();
    for (const rec of snapshot.production) {
      const curr = map.get(rec.crop_type) ?? {
        crop: rec.crop_type,
        actualKg: 0,
        expectedKg: 0,
      };
      curr.actualKg += rec.normalized_kg;
      curr.expectedKg += rec.expected_quantity_kg;
      map.set(rec.crop_type, curr);
    }
    return Array.from(map.values());
  }, [snapshot]);

  const cropDistribution = useMemo(() => {
    if (!snapshot) return [];
    const map = new Map<string, number>();
    for (const c of snapshot.crops) {
      map.set(c.crop_type, Number(((map.get(c.crop_type) ?? 0) + c.cultivated_area_ha).toFixed(2)));
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [snapshot]);

  const countryDistribution = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.countries
      .map((c) => {
        const farms = snapshot.farms.filter((f) => f.country_id === c.id);
        const coops = snapshot.cooperatives.filter((co) => co.country_id === c.id);
        const hectares = Number(farms.reduce((s, f) => s + f.area_ha, 0).toFixed(2));
        return {
          country: c.name,
          cooperatives: coops.length,
          farms: farms.length,
          hectares,
        };
      })
      .filter((row) => row.cooperatives > 0 || row.farms > 0);
  }, [snapshot]);

  const cooperativePerformance = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.cooperatives.map((coop) => {
      const farms = snapshot.farms.filter((f) => f.cooperative_id === coop.id);
      const farmers = snapshot.farmers.filter((f) => f.cooperative_id === coop.id);
      const prodKg = snapshot.production
        .filter((p) => p.cooperative_id === coop.id)
        .reduce((s, p) => s + p.normalized_kg, 0);
      const hectares = farms.reduce((s, f) => s + f.area_ha, 0);
      const readiness = snapshot.assessments.find((a) => a.cooperative_id === coop.id);
      return {
        id: coop.id,
        name: coop.name,
        district: coop.district,
        commodity: coop.primary_commodity,
        status: coop.verification_status,
        farmerCount: farmers.length || farms.length,
        hectares,
        prodKg,
        readinessPct: readiness?.overall_completeness_pct ?? null,
      };
    });
  }, [snapshot]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot || !metrics) return null;

  const isInvestor = session?.role === "investor";
  const hasData =
    snapshot.cooperatives.length > 0 ||
    snapshot.farms.length > 0 ||
    snapshot.production.length > 0;

  const boundaryCoveragePct =
    metrics.mappedFarmsCount > 0
      ? Math.round((metrics.farmsWithBoundariesCount / metrics.mappedFarmsCount) * 100)
      : 0;

  const batchVerificationPct =
    metrics.traceableBatchesCount > 0
      ? Math.round((metrics.verifiedBatchesCount / metrics.traceableBatchesCount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <div className="bg-forest-banner relative overflow-hidden rounded-2xl border border-[#123C32]/25 p-6 text-white shadow-[0_14px_40px_-18px_rgba(18,60,50,0.55)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9CE3BA]">
              <ShieldCheck className="h-3 w-3" />
              Live Operational Telemetry
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Overview Intelligence
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#C4D7D0]">
              Real-time supply network metrics derived directly from verified and operational database
              records across active cooperatives.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/map">
              <Button
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <MapPin className="h-3.5 w-3.5" />
                Geospatial Map
              </Button>
            </Link>
            <Link href="/due-diligence">
              <Button variant="accent" size="sm">
                Due Diligence Readiness
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] text-[#B0CCC1]">
              <span>Boundary Polygon Coverage</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {boundaryCoveragePct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#4E9B70]"
                style={{ width: `${boundaryCoveragePct}%` }}
              />
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] text-[#B0CCC1]">
              <span>Batch Chain-of-Custody Verification</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {batchVerificationPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#7ED0A0]"
                style={{ width: `${batchVerificationPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
            <div className="flex items-center justify-between text-[11px] text-[#B0CCC1]">
              <span>Documentation Completeness</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {metrics.documentationCompletenessPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-amber-400"
                style={{ width: `${metrics.documentationCompletenessPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 8 Core KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Registered Farmers"
          value={
            isInvestor
              ? `${formatNumber(metrics.mappedFarmsCount)} plots`
              : formatNumber(metrics.registeredFarmers)
          }
          subtitle={
            isInvestor
              ? "Farmer PII restricted for investor view"
              : `${metrics.verifiedFarmers} verified profiles`
          }
          icon={<Users className="h-4 w-4 text-[#123C32]" />}
        />
        <KpiCard
          title="Cooperatives"
          value={formatNumber(metrics.cooperativesCount)}
          subtitle={`${metrics.verifiedCooperativesCount} verified societies`}
          icon={<Building2 className="h-4 w-4 text-[#123C32]" />}
        />
        <KpiCard
          title="Mapped Farms & Area"
          value={`${formatNumber(metrics.mappedHectares, 2)} ha`}
          subtitle={`${metrics.mappedFarmsCount} farms (${metrics.farmsWithBoundariesCount} polygons)`}
          icon={<MapPin className="h-4 w-4 text-[#4E9B70]" />}
        />
        <KpiCard
          title="Agricultural Production"
          value={`${formatNumber(metrics.totalProductionKg / 1000, 2)} t`}
          subtitle={`${formatNumber(metrics.totalProductionKg)} kg recorded`}
          icon={<Tractor className="h-4 w-4 text-[#123C32]" />}
        />
        <KpiCard
          title="Traceable Harvest Batches"
          value={formatNumber(metrics.traceableBatchesCount)}
          subtitle={`${metrics.verifiedBatchesCount} verified chain-of-custody`}
          icon={<QrCode className="h-4 w-4 text-[#123C32]" />}
        />
        <KpiCard
          title="Farmer Verification Coverage"
          value={
            isInvestor
              ? `${formatNumber(
                  metrics.mappedFarmsCount > 0
                    ? (snapshot.farms.filter((f) => f.verification_status === "verified").length /
                        metrics.mappedFarmsCount) *
                        100
                    : 0,
                  1
                )}%`
              : `${metrics.farmerVerificationCoveragePct}%`
          }
          subtitle="Verified vs. total registered"
          icon={<CheckCircle2 className="h-4 w-4 text-[#4E9B70]" />}
        />
        <KpiCard
          title="Documentation Completeness"
          value={`${metrics.documentationCompletenessPct}%`}
          subtitle={`${snapshot.documents.filter((d) => d.review_status === "approved").length} approved documents`}
          icon={<FileCheck2 className="h-4 w-4 text-[#123C32]" />}
        />
        <KpiCard
          title="Active Crop Cycles"
          value={formatNumber(snapshot.crops.length)}
          subtitle={`${cropDistribution.length} tracked commodities`}
          icon={<Sprout className="h-4 w-4 text-[#4E9B70]" />}
        />
      </div>

      {!hasData ? (
        <EmptyState
          title="No Supply Chain Records Yet"
          description="Your organization database is currently empty. Begin by registering an agricultural cooperative, onboarding farmers, and mapping farm boundaries."
          actionLabel="Register First Cooperative"
          onAction={() => {
            router.push("/cooperatives");
          }}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Production Analytics (Expected vs. Actual kg)</CardTitle>
                  <CardDescription>
                    Harvest quantities normalized to kilograms across active commodities
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#546974]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#CBD8CF]" />
                    Expected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#123C32]" />
                    Actual
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productionByCrop} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" vertical={false} />
                      <XAxis dataKey="crop" tick={{ fontSize: 12, fill: "#546974" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#546974" }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ExecutiveTooltip unit="kg" />} cursor={{ fill: "#F7F9F7" }} />
                      <Bar dataKey="expectedKg" name="Expected" fill="#CBD8CF" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="actualKg" name="Actual" fill="#123C32" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>
                    {isInvestor ? "Country Footprint Exposure" : "Farmer Registration Trend"}
                  </CardTitle>
                  <CardDescription>
                    {isInvestor
                      ? "Mapped hectares and cooperative distribution by country"
                      : "Cumulative smallholder farmer onboarding over time"}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  {isInvestor || registrationTrends.length === 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={countryDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" vertical={false} />
                        <XAxis dataKey="country" tick={{ fontSize: 12, fill: "#546974" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#546974" }} axisLine={false} tickLine={false} />
                        <Tooltip content={<ExecutiveTooltip />} cursor={{ fill: "#F7F9F7" }} />
                        <Bar dataKey="hectares" name="Mapped Area (ha)" fill="#4E9B70" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="farms" name="Mapped Farms" fill="#142A36" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={registrationTrends}>
                        <defs>
                          <linearGradient id="farmerAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4E9B70" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#4E9B70" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#546974" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#546974" }} allowDecimals={false} axisLine={false} tickLine={false} />
                        <Tooltip content={<ExecutiveTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="farmers"
                          name="Cumulative Farmers"
                          stroke="#123C32"
                          fill="url(#farmerAreaGrad)"
                          strokeWidth={2.5}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Crop Distribution (Hectares)</CardTitle>
                  <CardDescription>Share of mapped agricultural land by crop</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cropDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={56}
                        outerRadius={84}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {cropDistribution.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<ExecutiveTooltip unit="ha" />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {cropDistribution.map((c, idx) => (
                    <div
                      key={c.name}
                      className="flex items-center justify-between rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] px-2.5 py-2"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-[#142A36]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        {c.name}
                      </span>
                      <span className="font-mono font-semibold text-[#546974] tabular-nums">
                        {c.value} ha
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Cooperative Performance &amp; Readiness</CardTitle>
                  <CardDescription>
                    Registered land, active plots, recorded output, and evidence readiness
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                      <tr>
                        <th className="px-4 py-3">Cooperative</th>
                        <th className="px-4 py-3">Commodity</th>
                        <th className="px-4 py-3">Plots</th>
                        <th className="px-4 py-3">Hectares</th>
                        <th className="px-4 py-3">Production</th>
                        <th className="px-4 py-3">Readiness</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F4F1]">
                      {cooperativePerformance.map((coop) => (
                        <tr key={coop.id} className="transition-colors hover:bg-[#F7F9F7]">
                          <td className="px-4 py-3.5 font-medium text-[#142A36]">
                            <div className="font-semibold">{coop.name}</div>
                            <div className="text-[11px] font-normal text-[#546974]">
                              {coop.district}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">{coop.commodity}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{coop.farmerCount}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">
                            {formatNumber(coop.hectares, 2)} ha
                          </td>
                          <td className="px-4 py-3.5 font-mono font-medium tabular-nums">
                            {formatNumber(coop.prodKg)} kg
                          </td>
                          <td className="px-4 py-3.5">
                            {coop.readinessPct !== null ? (
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#E9EEEA]">
                                  <div
                                    className="h-full rounded-full bg-[#4E9B70]"
                                    style={{ width: `${coop.readinessPct}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[11px] font-semibold text-[#123C32] tabular-nums">
                                  {coop.readinessPct}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-[#788C96]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge tone={statusToTone(coop.status)}>
                              {coop.status.replaceAll("_", " ")}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-[#4E9B70]" />
                    Country Distribution
                  </CardTitle>
                  <CardDescription>Active countries with mapped farms and cooperatives</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {countryDistribution.map((c) => (
                    <div
                      key={c.country}
                      className="flex items-center justify-between rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] px-4 py-3.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#142A36]">{c.country}</div>
                        <div className="mt-0.5 text-[#546974]">
                          {c.cooperatives} cooperatives &bull; {c.farms} farms
                        </div>
                      </div>
                      <div className="text-right font-mono text-sm font-semibold text-[#123C32] tabular-nums">
                        {formatNumber(c.hectares, 2)} ha
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Operational Activities</CardTitle>
                  <CardDescription>Latest immutable audit events and verifications</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {snapshot.auditLogs.length === 0 ? (
                  <p className="text-xs text-[#546974]">
                    Audit log access is restricted or no recent entries are recorded.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {snapshot.auditLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-3 border-b border-[#EDF2EE] pb-3 last:border-0 last:pb-0 text-xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4E9B70]" />
                          <div>
                            <div className="font-medium text-[#142A36]">{log.summary}</div>
                            <div className="mt-0.5 font-mono text-[10px] text-[#546974]">
                              {log.actor_email ?? "System"} &bull; {log.action}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#546974]">
                          {formatDate(log.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <Card interactive className="relative">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#123C32] via-[#4E9B70] to-transparent opacity-80" />
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#5E7682]">
            {title}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DCE4DE] bg-[#F7F9F7] shadow-2xs">
            {icon}
          </div>
        </div>
        <div className="mt-3 font-display text-[26px] font-semibold leading-none tracking-tight text-[#142A36] tabular-nums">
          {value}
        </div>
        <div className="mt-2 text-[11px] text-[#546974]">{subtitle}</div>
      </CardContent>
    </Card>
  );
}
