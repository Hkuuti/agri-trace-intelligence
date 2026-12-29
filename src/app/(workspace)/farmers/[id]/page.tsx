"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2, FileText, MapPin, Sprout, Tractor } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { formatDate, formatNumber } from "@/lib/utils";

export default function FarmerDetailPage() {
  const params = useParams<{ id: string }>();
  const { snapshot, loading, error, refresh } = useWorkspace();

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const farmer = snapshot.farmers.find((f) => f.id === params.id);
  if (!farmer) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <h2 className="text-base font-semibold text-[#142A36]">Farmer profile not found</h2>
          <Link href="/farmers">
            <Button variant="outline" size="sm" className="mt-4">
              Back to Farmer Registry
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const country = snapshot.countries.find((c) => c.id === farmer.country_id);
  const region = snapshot.regions.find((r) => r.id === farmer.region_id);
  const coop = snapshot.cooperatives.find((c) => c.id === farmer.cooperative_id);
  const farms = snapshot.farms.filter((f) => f.farmer_id === farmer.id);
  const crops = snapshot.crops.filter((c) => c.farmer_id === farmer.id);
  const production = snapshot.production.filter((p) => p.farmer_id === farmer.id);
  const inspections = snapshot.inspections.filter((i) => i.farmer_id === farmer.id);
  const documents = snapshot.documents.filter(
    (d) =>
      (d.entity_type === "farmer" && d.entity_id === farmer.id) ||
      (d.entity_type === "farm" && farms.some((fm) => fm.id === d.entity_id))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/farmers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123C32] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Farmer Registry
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-[#142A36]">{farmer.full_name}</h1>
            <Badge tone={statusToTone(farmer.verification_status)}>
              {farmer.verification_status.replaceAll("_", " ")}
            </Badge>
            {farmer.is_synthetic && <Badge tone="synthetic">Synthetic Demo Record</Badge>}
          </div>
          <p className="mt-1 text-xs text-[#546974]">
            ID: <span className="font-mono">{farmer.farmer_code}</span> &bull; Registered{" "}
            {formatDate(farmer.registration_date)}
          </p>
        </div>
        <Link href="/map">
          <Button variant="outline" size="sm">
            <MapPin className="h-3.5 w-3.5" />
            Inspect Farm Polygons
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Location</div>
            <div className="mt-1 text-sm font-semibold text-[#142A36]">
              {farmer.village}, {farmer.district}
            </div>
            <div className="text-[11px] text-[#546974]">
              {region?.name ?? ""} &bull; {country?.name ?? ""}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Cooperative</div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#142A36]">
              <Building2 className="h-4 w-4 text-[#4E9B70]" />
              {coop?.name ?? "Independent"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Registered Acreage &amp; Crop</div>
            <div className="mt-1 text-sm font-semibold text-[#142A36]">
              {formatNumber(farmer.farm_size_ha, 2)} ha &bull; {farmer.primary_crop}
            </div>
            <div className="text-[11px] text-[#546974]">{farms.length} linked farm plots</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Recorded Production</div>
            <div className="mt-1 text-sm font-semibold text-[#142A36]">
              {formatNumber(production.reduce((s, p) => s + p.normalized_kg, 0))} kg
            </div>
            <div className="text-[11px] text-[#546974]">
              {inspections.length} field inspections
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#4E9B70]" />
              Associated Farms &amp; Boundaries
            </CardTitle>
          </CardHeader>
          <CardContent>
            {farms.length === 0 ? (
              <p className="text-xs text-[#546974]">No farm plots associated yet.</p>
            ) : (
              <div className="space-y-3">
                {farms.map((farm) => {
                  const boundary = snapshot.boundaries.find((b) => b.farm_id === farm.id);
                  return (
                    <div
                      key={farm.id}
                      className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#142A36]">{farm.name}</span>
                        <Badge tone={boundary ? "verified" : "pending"}>
                          {boundary ? "Polygon Mapped" : "Point Only"}
                        </Badge>
                      </div>
                      <div className="mt-1 text-[#546974]">
                        GPS: {farm.latitude.toFixed(4)}, {farm.longitude.toFixed(4)} &bull; Area:{" "}
                        {formatNumber(farm.area_ha, 2)} ha &bull; Tenure: {farm.land_tenure_type}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sprout className="h-4 w-4 text-[#4E9B70]" />
              Crops &amp; Production History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {crops.length === 0 && production.length === 0 ? (
              <p className="text-xs text-[#546974]">No crop or production entries logged yet.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {crops.map((c) => (
                  <div key={c.id} className="rounded-lg border border-[#E9EEEA] p-3">
                    <div className="flex items-center justify-between font-semibold text-[#142A36]">
                      <span>
                        {c.crop_type} ({c.variety ?? "Standard"})
                      </span>
                      <span>{c.season}</span>
                    </div>
                    <div className="mt-1 text-[#546974]">
                      Planted {formatDate(c.planting_date)} &bull; Expected:{" "}
                      {formatNumber(c.expected_yield_kg)} kg &bull; Actual:{" "}
                      {c.actual_yield_kg !== null ? `${formatNumber(c.actual_yield_kg)} kg` : "Pending"}
                    </div>
                  </div>
                ))}
                {production.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg bg-[#F7F9F7] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Tractor className="h-3.5 w-3.5 text-[#123C32]" />
                      <span>
                        {formatDate(p.harvest_date)} &bull; {p.crop_type} ({p.quality_grade})
                      </span>
                    </div>
                    <span className="font-semibold text-[#142A36]">
                      {formatNumber(p.normalized_kg)} kg
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#123C32]" />
            Verification Documents &amp; Field Inspections
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documents.length === 0 && inspections.length === 0 ? (
            <p className="text-xs text-[#546974]">No verification documents or inspections logged.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              {documents.map((doc) => (
                <div key={doc.id} className="rounded-lg border border-[#E9EEEA] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#142A36]">{doc.title}</span>
                    <Badge tone={statusToTone(doc.review_status)}>{doc.review_status}</Badge>
                  </div>
                  <div className="mt-1 text-[#546974]">
                    {doc.category.replaceAll("_", " ")} &bull; {doc.file_name}
                  </div>
                </div>
              ))}
              {inspections.map((ins) => (
                <div key={ins.id} className="rounded-lg border border-[#E9EEEA] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#142A36]">
                      Inspection on {formatDate(ins.inspection_date)}
                    </span>
                    <Badge tone={statusToTone(ins.overall_status)}>{ins.overall_status}</Badge>
                  </div>
                  <p className="mt-1 text-[#546974]">{ins.observations}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
