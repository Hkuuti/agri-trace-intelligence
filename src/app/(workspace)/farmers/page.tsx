"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog, EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import type { Farmer, VerificationStatus } from "@/types/domain";
import { formatDate, formatNumber } from "@/lib/utils";

type SortKey = "full_name" | "farm_size_ha" | "registration_date" | "verification_status";

export default function FarmersPage() {
  const { snapshot, loading, error, refresh, can, session } = useWorkspace();
  const { notify } = useToast();

  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [coopFilter, setCoopFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("registration_date");
  const [sortAsc, setSortAsc] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [farmerCode, setFarmerCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [countryId, setCountryId] = useState("");
  const [regionId, setRegionId] = useState("");
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [cooperativeId, setCooperativeId] = useState("");
  const [farmSizeHa, setFarmSizeHa] = useState("1.5");
  const [primaryCrop, setPrimaryCrop] = useState("Coffee");
  const [registrationDate, setRegistrationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("pending_review");

  const filteredFarmers = useMemo(() => {
    if (!snapshot) return [];
    const q = search.trim().toLowerCase();
    return snapshot.farmers
      .filter((f) => {
        if (countryFilter !== "all" && f.country_id !== countryFilter) return false;
        if (statusFilter !== "all" && f.verification_status !== statusFilter) return false;
        if (coopFilter !== "all" && f.cooperative_id !== coopFilter) return false;
        if (!q) return true;
        return (
          f.full_name.toLowerCase().includes(q) ||
          f.farmer_code.toLowerCase().includes(q) ||
          f.district.toLowerCase().includes(q) ||
          f.village.toLowerCase().includes(q) ||
          f.primary_crop.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortKey === "farm_size_ha") {
          return (a.farm_size_ha - b.farm_size_ha) * dir;
        }
        return a[sortKey].localeCompare(b[sortKey]) * dir;
      });
  }, [snapshot, search, countryFilter, statusFilter, coopFilter, sortKey, sortAsc]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  if (session?.role === "investor") {
    return (
      <Card>
        <CardContent className="py-14 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#123C32]" />
          <h2 className="mt-3 text-base font-semibold text-[#142A36]">
            Private Farmer PII Protected
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#546974]">
            Institutional investor accounts access aggregated cooperative metrics, due diligence
            evidence, and geographic summaries without exposing individual smallholder farmer PII.
          </p>
          <Link href="/investor-intelligence">
            <Button className="mt-4" size="sm">
              Go to Investor Intelligence
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const countryMap = new Map(snapshot.countries.map((c) => [c.id, c.name]));
  const regionMap = new Map(snapshot.regions.map((r) => [r.id, r.name]));
  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));

  const openCreateModal = () => {
    setEditingFarmer(null);
    const defaultCountry = snapshot.countries[0]?.id ?? "";
    setFarmerCode(`FRM-${Date.now().toString().slice(-5)}`);
    setFullName("");
    setPhone("");
    setEmail("");
    setCountryId(defaultCountry);
    setRegionId(snapshot.regions.find((r) => r.country_id === defaultCountry)?.id ?? "");
    setDistrict("");
    setVillage("");
    setCooperativeId(snapshot.cooperatives[0]?.id ?? "");
    setFarmSizeHa("1.25");
    setPrimaryCrop("Coffee");
    setRegistrationDate(new Date().toISOString().slice(0, 10));
    setVerificationStatus("pending_review");
    setModalOpen(true);
  };

  const openEditModal = (farmer: Farmer) => {
    setEditingFarmer(farmer);
    setFarmerCode(farmer.farmer_code);
    setFullName(farmer.full_name);
    setPhone(farmer.phone ?? "");
    setEmail(farmer.email ?? "");
    setCountryId(farmer.country_id);
    setRegionId(farmer.region_id ?? "");
    setDistrict(farmer.district);
    setVillage(farmer.village);
    setCooperativeId(farmer.cooperative_id ?? "");
    setFarmSizeHa(String(farmer.farm_size_ha));
    setPrimaryCrop(farmer.primary_crop);
    setRegistrationDate(farmer.registration_date);
    setVerificationStatus(farmer.verification_status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        farmer_code: farmerCode,
        full_name: fullName,
        phone: phone || null,
        email: email || null,
        country_id: countryId,
        region_id: regionId || null,
        district,
        village,
        cooperative_id: cooperativeId || null,
        farm_size_ha: Number(farmSizeHa),
        primary_crop: primaryCrop,
        registration_date: registrationDate,
        verification_status: verificationStatus,
      };
      const url = editingFarmer ? `/api/farmers/${editingFarmer.id}` : "/api/farmers";
      const method = editingFarmer ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to save farmer.");
      await refresh();
      setModalOpen(false);
      notify({
        kind: "success",
        title: editingFarmer ? "Farmer updated" : "Farmer registered",
        description: `${fullName} (${farmerCode}) saved to registry.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/farmers/${deleteTarget.id}`, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Delete failed.");
      await refresh();
      setDeleteTarget(null);
      notify({
        kind: "success",
        title: "Farmer deleted",
        description: `${deleteTarget.full_name} removed from active registry.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Permission denied",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Farmer Registry
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Manage smallholder profiles, cooperative affiliations, farm acreage, and verification states.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/reports/export?dataset=farmers&format=csv">
            <Button variant="outline" size="sm">
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </a>
          {can("write_farmers") && (
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Register Farmer
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#788C96]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, ID, village, crop..."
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
            <Select value={coopFilter} onChange={(e) => setCoopFilter(e.target.value)}>
              <option value="all">All Cooperatives</option>
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Verification Statuses</option>
              <option value="verified">Verified</option>
              <option value="pending_review">Pending Review</option>
              <option value="unverified">Unverified</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {filteredFarmers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No farmers match the current filters"
          description="Register a farmer or clear search filters to view smallholder profiles."
          actionLabel={can("write_farmers") ? "Register Farmer" : undefined}
          onAction={can("write_farmers") ? openCreateModal : undefined}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                <tr>
                  <th className="px-4 py-3 font-medium">Farmer ID</th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("full_name")}
                      className="inline-flex items-center gap-1 hover:text-[#142A36] cursor-pointer"
                    >
                      Full Name <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Cooperative</th>
                  <th className="px-4 py-3 font-medium">Crop</th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("farm_size_ha")}
                      className="inline-flex items-center gap-1 hover:text-[#142A36] cursor-pointer"
                    >
                      Farm Size <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("registration_date")}
                      className="inline-flex items-center gap-1 hover:text-[#142A36] cursor-pointer"
                    >
                      Registered <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {filteredFarmers.map((farmer) => (
                  <tr key={farmer.id} className="hover:bg-[#F7F9F7]">
                    <td className="px-4 py-3 font-mono text-[11px] text-[#123C32]">
                      {farmer.farmer_code}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/farmers/${farmer.id}`}
                        className="font-semibold text-[#142A36] hover:text-[#123C32] hover:underline"
                      >
                        {farmer.full_name}
                      </Link>
                      <div className="text-[11px] text-[#546974]">{farmer.phone ?? "No phone"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        {farmer.village}, {farmer.district}
                      </div>
                      <div className="text-[11px] text-[#546974]">
                        {farmer.region_id ? regionMap.get(farmer.region_id) : ""} &bull;{" "}
                        {countryMap.get(farmer.country_id)}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[190px] truncate">
                      {farmer.cooperative_id
                        ? (coopMap.get(farmer.cooperative_id) ?? "Unassigned")
                        : "Independent"}
                    </td>
                    <td className="px-4 py-3">{farmer.primary_crop}</td>
                    <td className="px-4 py-3">{formatNumber(farmer.farm_size_ha, 2)} ha</td>
                    <td className="px-4 py-3">{formatDate(farmer.registration_date)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={statusToTone(farmer.verification_status)}>
                        {farmer.verification_status.replaceAll("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link href={`/farmers/${farmer.id}`}>
                          <Button variant="ghost" size="sm" aria-label="View farmer profile">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        {can("write_farmers") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(farmer)}
                            aria-label="Edit farmer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {can("delete_farmers") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(farmer)}
                            aria-label="Delete farmer"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-700" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingFarmer ? "Update Farmer Profile" : "Register Smallholder Farmer"}
        description="Store verified geographic coordinates, cooperative membership, and primary commodity details."
      >
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel required>Unique Farmer ID</FieldLabel>
            <Input
              value={farmerCode}
              onChange={(e) => setFarmerCode(e.target.value)}
              required
              disabled={Boolean(editingFarmer)}
            />
          </div>
          <div>
            <FieldLabel required>Full Name</FieldLabel>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Phone Number</FieldLabel>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+2547..." />
          </div>
          <div>
            <FieldLabel>Email Address</FieldLabel>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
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
            <FieldLabel required>Village</FieldLabel>
            <Input value={village} onChange={(e) => setVillage(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Cooperative</FieldLabel>
            <Select value={cooperativeId} onChange={(e) => setCooperativeId(e.target.value)}>
              <option value="">Independent / Unassigned</option>
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Farm Size (Hectares)</FieldLabel>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={farmSizeHa}
              onChange={(e) => setFarmSizeHa(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Primary Crop</FieldLabel>
            <Input value={primaryCrop} onChange={(e) => setPrimaryCrop(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Registration Date</FieldLabel>
            <Input
              type="date"
              value={registrationDate}
              onChange={(e) => setRegistrationDate(e.target.value)}
              required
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
              <option value="rejected">Rejected</option>
            </Select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingFarmer ? "Save Changes" : "Create Farmer"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Farmer Record?"
        description={`Removing ${deleteTarget?.full_name ?? "this farmer"} will also unlink associated plots and production entries in this sandbox.`}
        confirmLabel="Delete Farmer"
        destructive
        busy={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
