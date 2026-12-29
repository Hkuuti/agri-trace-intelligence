"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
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
  Area,
  AreaChart,
} from "recharts";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  MapPin,
  QrCode,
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
      return {
        id: coop.id,
        name: coop.name,
        district: coop.district,
        commodity: coop.primary_commodity,
        status: coop.verification_status,
        farmerCount: farmers.length || farms.length,
        hectares,
        prodKg,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#142A36]">
            Overview Intelligence
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Live operational metrics derived directly from verified and operational database records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/map">
            <Button variant="outline" size="sm">
              <MapPin className="h-3.5 w-3.5" />
              Open Geospatial Map
            </Button>
          </Link>
          <Link href="/due-diligence">
            <Button variant="primary" size="sm">
              Due Diligence Readiness
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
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
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productionByCrop} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" />
                      <XAxis dataKey="crop" tick={{ fontSize: 12, fill: "#546974" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#546974" }} />
                      <Tooltip />
                      <Bar dataKey="expectedKg" name="Expected (kg)" fill="#CBD8CF" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="actualKg" name="Actual (kg)" fill="#123C32" radius={[4, 4, 0, 0]} />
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
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" />
                        <XAxis dataKey="country" tick={{ fontSize: 12, fill: "#546974" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#546974" }} />
                        <Tooltip />
                        <Bar dataKey="hectares" name="Mapped Area (ha)" fill="#4E9B70" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="farms" name="Mapped Farms" fill="#142A36" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={registrationTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E9EEEA" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#546974" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#546974" }} allowDecimals={false} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="farmers"
                          name="Cumulative Farmers"
                          stroke="#123C32"
                          fill="#4E9B70"
                          fillOpacity={0.22}
                          strokeWidth={2}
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
                  <CardTitle>Crop Distribution (Cultivated Hectares)</CardTitle>
                  <CardDescription>Share of mapped agricultural land by crop</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cropDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {cropDistribution.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `${v} ha`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {cropDistribution.map((c, idx) => (
                    <div key={c.name} className="flex items-center justify-between rounded bg-[#F7F9F7] px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 text-[#142A36]">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        {c.name}
                      </span>
                      <span className="font-medium text-[#546974]">{c.value} ha</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Cooperative Performance &amp; Country Exposure</CardTitle>
                  <CardDescription>
                    Registered land, active plots, and recorded production per cooperative
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E9EEEA] bg-[#F7F9F7] text-[#546974]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Cooperative</th>
                        <th className="px-4 py-3 font-medium">Commodity</th>
                        <th className="px-4 py-3 font-medium">Plots</th>
                        <th className="px-4 py-3 font-medium">Hectares</th>
                        <th className="px-4 py-3 font-medium">Production</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3EF]">
                      {cooperativePerformance.map((coop) => (
                        <tr key={coop.id} className="hover:bg-[#F7F9F7]">
                          <td className="px-4 py-3 font-medium text-[#142A36]">
                            <div>{coop.name}</div>
                            <div className="text-[11px] font-normal text-[#546974]">
                              {coop.district}
                            </div>
                          </td>
                          <td className="px-4 py-3">{coop.commodity}</td>
                          <td className="px-4 py-3">{coop.farmerCount}</td>
                          <td className="px-4 py-3">{formatNumber(coop.hectares, 2)} ha</td>
                          <td className="px-4 py-3">{formatNumber(coop.prodKg)} kg</td>
                          <td className="px-4 py-3">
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
                  <CardTitle>Country Distribution</CardTitle>
                  <CardDescription>Active countries with mapped farms and cooperatives</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {countryDistribution.map((c) => (
                    <div
                      key={c.country}
                      className="flex items-center justify-between rounded-lg border border-[#EEF3EF] bg-[#F7F9F7] px-4 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#142A36]">{c.country}</div>
                        <div className="text-[#546974]">
                          {c.cooperatives} cooperatives &bull; {c.farms} farms
                        </div>
                      </div>
                      <div className="text-right font-semibold text-[#123C32]">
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
                  <CardDescription>Latest audit events and traceability updates</CardDescription>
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
                        className="flex items-start justify-between gap-3 border-b border-[#EEF3EF] pb-2.5 last:border-0 last:pb-0 text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#142A36]">{log.summary}</div>
                          <div className="mt-0.5 text-[11px] text-[#546974]">
                            {log.actor_email ?? "System"} &bull; {log.action}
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
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#546974]">{title}</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E9EEEA]">
            {icon}
          </div>
        </div>
        <div className="mt-2.5 text-2xl font-semibold tracking-tight text-[#142A36]">
          {value}
        </div>
        <div className="mt-1 text-[11px] text-[#546974]">{subtitle}</div>
      </CardContent>
    </Card>
  );
}
