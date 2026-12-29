"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, ClipboardCheck, MapPin, Plus, Users } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import type { VerificationStatus } from "@/types/domain";
import { formatNumber } from "@/lib/utils";

export default function CooperativesPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [countryId, setCountryId] = useState("");
  const [regionId, setRegionId] = useState("");
  const [district, setDistrict] = useState("");
  const [commodity, setCommodity] = useState("Coffee");
  const [memberTarget, setMemberTarget] = useState("200");
  const [establishedYear, setEstablishedYear] = useState("2021");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [latitude, setLatitude] = useState("-0.4832");
  const [longitude, setLongitude] = useState("37.1274");
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("pending_review");

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const countryMap = new Map(snapshot.countries.map((c) => [c.id, c.name]));

  const openModal = () => {
    const defaultCountry = snapshot.countries[0]?.id ?? "";
    setName("");
    setRegNumber(`COOP-${Date.now().toString().slice(-5)}`);
    setCountryId(defaultCountry);
    setRegionId(snapshot.regions.find((r) => r.country_id === defaultCountry)?.id ?? "");
    setDistrict("");
    setCommodity("Coffee");
    setMemberTarget("200");
    setEstablishedYear("2022");
    setContactName("");
    setContactEmail("");
    setLatitude("-0.4832");
    setLongitude("37.1274");
    setVerificationStatus("pending_review");
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/cooperatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          registration_number: regNumber,
          country_id: countryId,
          region_id: regionId || null,
          district,
          primary_commodity: commodity,
          verification_status: verificationStatus,
          member_count_target: Number(memberTarget),
          established_year: Number(establishedYear) || null,
          contact_name: contactName || null,
          contact_email: contactEmail || null,
          latitude: latitude ? Number(latitude) : null,
          longitude: longitude ? Number(longitude) : null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to create cooperative.");
      await refresh();
      setModalOpen(false);
      notify({
        kind: "success",
        title: "Cooperative registered",
        description: `${name} added to the supply network.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Registration failed",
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
            Cooperative Management
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Cooperative governance, member networks, land holdings, and aggregated harvest performance.
          </p>
        </div>
        {can("write_cooperatives") && (
          <Button size="sm" onClick={openModal}>
            <Plus className="h-3.5 w-3.5" />
            Register Cooperative
          </Button>
        )}
      </div>

      {snapshot.cooperatives.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No Cooperatives Registered"
          description="Create an agricultural cooperative society to associate smallholder farmers, farms, and harvest batches."
          actionLabel={can("write_cooperatives") ? "Register Cooperative" : undefined}
          onAction={can("write_cooperatives") ? openModal : undefined}
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {snapshot.cooperatives.map((coop) => {
            const farms = snapshot.farms.filter((f) => f.cooperative_id === coop.id);
            const farmers = snapshot.farmers.filter((f) => f.cooperative_id === coop.id);
            const prodKg = snapshot.production
              .filter((p) => p.cooperative_id === coop.id)
              .reduce((s, p) => s + p.normalized_kg, 0);
            const totalHa = farms.reduce((s, f) => s + f.area_ha, 0);
            const docsCount = snapshot.documents.filter(
              (d) => d.entity_type === "cooperative" && d.entity_id === coop.id
            ).length;
            const latestAssessment = snapshot.assessments.find(
              (a) => a.cooperative_id === coop.id
            );

            return (
              <Card key={coop.id} interactive>
                <CardHeader>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-[15px]">{coop.name}</CardTitle>
                      <Badge tone={statusToTone(coop.verification_status)}>
                        {coop.verification_status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <CardDescription>
                      Reg: <span className="font-mono text-[#123C32]">{coop.registration_number}</span>{" "}
                      &bull; {coop.district}, {countryMap.get(coop.country_id)} &bull;{" "}
                      {coop.primary_commodity}
                    </CardDescription>
                  </div>
                  <Link href="/due-diligence">
                    <Button variant="outline" size="sm">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Audit
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                    <div className="rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#5E7682]">
                        Plots / Target
                      </div>
                      <div className="mt-1 flex items-center gap-1 font-mono font-semibold text-[#142A36] tabular-nums">
                        <Users className="h-3.5 w-3.5 text-[#4E9B70]" />
                        {farmers.length || farms.length}/{coop.member_count_target}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#5E7682]">
                        Mapped Land
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#142A36] tabular-nums">
                        {formatNumber(totalHa, 2)} ha
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#5E7682]">
                        Production
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#142A36] tabular-nums">
                        {formatNumber(prodKg)} kg
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#5E7682]">
                        Readiness
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#123C32] tabular-nums">
                        {latestAssessment
                          ? `${latestAssessment.overall_completeness_pct}%`
                          : "Unassessed"}
                      </div>
                    </div>
                  </div>

                  {latestAssessment && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#546974]">
                        <span>8-Dimension Evidence Readiness</span>
                        <span className="font-mono font-semibold text-[#123C32]">
                          {latestAssessment.overall_completeness_pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#E9EEEA]">
                        <div
                          className="h-full rounded-full bg-[#4E9B70]"
                          style={{ width: `${latestAssessment.overall_completeness_pct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2EE] pt-3 text-xs text-[#546974]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#4E9B70]" />
                      <span className="font-mono text-[11px]">
                        {coop.latitude !== null && coop.longitude !== null
                          ? `${coop.latitude.toFixed(4)}, ${coop.longitude.toFixed(4)}`
                          : "Coordinates pending"}
                      </span>
                      &bull; {docsCount} governance docs
                    </span>
                    <span>Contact: {coop.contact_name ?? "Assigned Manager"}</span>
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
        title="Register Agricultural Cooperative"
        description="Onboard a cooperative society to manage farmer networks, farms, and harvest aggregation."
      >
        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Cooperative Name</FieldLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nyamagabe Highland Coffee Society"
              required
            />
          </div>
          <div>
            <FieldLabel required>Registration Number</FieldLabel>
            <Input value={regNumber} onChange={(e) => setRegNumber(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Primary Commodity</FieldLabel>
            <Input value={commodity} onChange={(e) => setCommodity(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Country</FieldLabel>
            <Select
              value={countryId}
              onChange={(e) => {
                setCountryId(e.target.value);
                setRegionId(snapshot.regions.find((r) => r.country_id === e.target.value)?.id ?? "");
              }}
              required
            >
              {snapshot.countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Region</FieldLabel>
            <Select value={regionId} onChange={(e) => setRegionId(e.target.value)}>
              <option value="">Select region</option>
              {snapshot.regions
                .filter((r) => r.country_id === countryId)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>District</FieldLabel>
            <Input value={district} onChange={(e) => setDistrict(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Member Target</FieldLabel>
            <Input
              type="number"
              min="0"
              value={memberTarget}
              onChange={(e) => setMemberTarget(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Hub Latitude</FieldLabel>
            <Input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Hub Longitude</FieldLabel>
            <Input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>Contact Name</FieldLabel>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Established Year</FieldLabel>
            <Input
              type="number"
              min="1900"
              max="2100"
              value={establishedYear}
              onChange={(e) => setEstablishedYear(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Verification Status</FieldLabel>
            <Select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
            >
              <option value="unverified">Unverified</option>
              <option value="pending_review">Pending Review</option>
              <option value="verified">Verified</option>
            </Select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Registering..." : "Create Cooperative"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
