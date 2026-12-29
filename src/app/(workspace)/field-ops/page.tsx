"use client";

import React, { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Compass,
  MapPin,
  Plus,
  RefreshCw,
  WifiOff,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import type { InspectionStatus, VisitStatus, VisitType } from "@/types/domain";
import { formatDate } from "@/lib/utils";

interface OfflineVisitDraft {
  offline_sync_id: string;
  farm_id: string;
  visit_type: VisitType;
  scheduled_date: string;
  latitude: number | null;
  longitude: number | null;
  summary: string;
  createdAt: string;
}

const OFFLINE_QUEUE_KEY = "agritrace_offline_visit_queue";

export default function FieldOpsPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineVisitDraft[]>([]);

  // Visit form
  const [visitFarmId, setVisitFarmId] = useState("");
  const [visitType, setVisitType] = useState<VisitType>("routine_monitoring");
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [visitStatus, setVisitStatus] = useState<VisitStatus>("scheduled");
  const [visitLat, setVisitLat] = useState("-0.4785");
  const [visitLng, setVisitLng] = useState("37.1221");
  const [visitSummary, setVisitSummary] = useState("");

  // Inspection form
  const [inspectFarmId, setInspectFarmId] = useState("");
  const [inspectDate, setInspectDate] = useState(new Date().toISOString().slice(0, 10));
  const [overallStatus, setOverallStatus] = useState<InspectionStatus>("passed");
  const [observations, setObservations] = useState("");
  const [boundaryOk, setBoundaryOk] = useState(true);
  const [recordsOk, setRecordsOk] = useState(true);
  const [bufferOk, setBufferOk] = useState(true);
  const [gpsLat, setGpsLat] = useState("-0.4785");
  const [gpsLng, setGpsLng] = useState("37.1221");
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        if (raw) setOfflineQueue(JSON.parse(raw) as OfflineVisitDraft[]);
      } catch {
        // ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const farmMap = new Map(snapshot.farms.map((f) => [f.id, f]));
  const farmerMap = new Map(snapshot.farmers.map((f) => [f.id, f.full_name]));

  const captureBrowserGps = (setterLat: (v: string) => void, setterLng: (v: string) => void) => {
    if (!navigator.geolocation) {
      notify({ kind: "info", title: "Browser geolocation unavailable; enter coordinates manually." });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setterLat(pos.coords.latitude.toFixed(6));
        setterLng(pos.coords.longitude.toFixed(6));
        notify({ kind: "success", title: "GPS coordinates captured" });
      },
      () => {
        notify({ kind: "info", title: "Location permission denied; using manual coordinates." });
      }
    );
  };

  const handleQueueOfflineVisit = () => {
    const farm = farmMap.get(visitFarmId);
    if (!farm) return;
    const draft: OfflineVisitDraft = {
      offline_sync_id: `OFFLINE-${Date.now()}`,
      farm_id: farm.id,
      visit_type: visitType,
      scheduled_date: visitDate,
      latitude: visitLat ? Number(visitLat) : null,
      longitude: visitLng ? Number(visitLng) : null,
      summary: visitSummary || `Offline visit queued for ${farm.name}`,
      createdAt: new Date().toISOString(),
    };
    const next = [draft, ...offlineQueue];
    setOfflineQueue(next);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
    setVisitModalOpen(false);
    notify({
      kind: "info",
      title: "Visit queued for offline sync",
      description: `Stored locally (${draft.offline_sync_id}). Click Sync Pending Queue when online.`,
    });
  };

  const handleSyncOfflineQueue = async () => {
    if (offlineQueue.length === 0) return;
    setSaving(true);
    try {
      for (const item of offlineQueue) {
        const farm = farmMap.get(item.farm_id);
        await fetch("/api/field-visits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cooperative_id: farm?.cooperative_id ?? null,
            farmer_id: farm?.farmer_id ?? null,
            farm_id: item.farm_id,
            visit_type: item.visit_type,
            scheduled_date: item.scheduled_date,
            status: "completed",
            completed_date: item.scheduled_date,
            latitude: item.latitude,
            longitude: item.longitude,
            summary: item.summary,
            offline_sync_id: item.offline_sync_id,
            sync_status: "synced",
          }),
        });
      }
      setOfflineQueue([]);
      localStorage.removeItem(OFFLINE_QUEUE_KEY);
      await refresh();
      notify({
        kind: "success",
        title: "Offline field queue synchronized",
        description: "All locally buffered visits committed to database.",
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Sync failed",
        description: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const farm = farmMap.get(visitFarmId);
    if (!farm) return;
    setSaving(true);
    try {
      const res = await fetch("/api/field-visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cooperative_id: farm.cooperative_id,
          farmer_id: farm.farmer_id,
          farm_id: farm.id,
          visit_type: visitType,
          scheduled_date: visitDate,
          completed_date: visitStatus === "completed" ? visitDate : null,
          status: visitStatus,
          latitude: visitLat ? Number(visitLat) : null,
          longitude: visitLng ? Number(visitLng) : null,
          summary: visitSummary || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to schedule visit.");
      await refresh();
      setVisitModalOpen(false);
      notify({ kind: "success", title: "Field visit saved" });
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

  const handleCreateInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    const farm = farmMap.get(inspectFarmId);
    if (!farm) return;
    setSaving(true);
    try {
      const photoDocIds: string[] = [];
      if (photoFile) {
        const fd = new FormData();
        fd.append("file", photoFile);
        fd.append("title", `Field Photo — ${farm.name} (${inspectDate})`);
        fd.append("category", "field_photo");
        fd.append("entity_type", "farm");
        fd.append("entity_id", farm.id);
        fd.append("access_level", "internal");
        const docRes = await fetch("/api/documents", { method: "POST", body: fd });
        const docBody = await docRes.json();
        if (docRes.ok && docBody.data?.id) {
          photoDocIds.push(docBody.data.id);
        }
      }

      const res = await fetch("/api/inspections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cooperative_id: farm.cooperative_id,
          farmer_id: farm.farmer_id,
          farm_id: farm.id,
          inspection_date: inspectDate,
          checklist_json: {
            boundary_verified: boundaryOk,
            harvest_records_kept: recordsOk,
            water_buffer_intact: bufferOk,
          },
          observations,
          overall_status: overallStatus,
          gps_lat: gpsLat ? Number(gpsLat) : null,
          gps_lng: gpsLng ? Number(gpsLng) : null,
          photo_document_ids: photoDocIds,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Inspection submission failed.");
      await refresh();
      setInspectModalOpen(false);
      setPhotoFile(null);
      notify({
        kind: "success",
        title: "Farm inspection recorded",
        description: photoDocIds.length > 0 ? "Inspection & field photo saved." : "Checklist saved.",
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Inspection failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSaving(false);
    }
  };

  const outstandingTasks = snapshot.fieldVisits.filter(
    (v) => v.status === "scheduled" || v.status === "in_progress"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Field Operations
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Field visits, GPS-tagged inspections, photo evidence uploads, and offline-first sync queue.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {offlineQueue.length > 0 && (
            <Button variant="accent" size="sm" onClick={handleSyncOfflineQueue} disabled={saving}>
              <RefreshCw className="h-3.5 w-3.5" />
              Sync {offlineQueue.length} Offline Draft(s)
            </Button>
          )}
          {can("write_field_ops") && snapshot.farms.length > 0 && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setVisitFarmId(snapshot.farms[0]?.id ?? "");
                  setVisitSummary("");
                  setVisitModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Log Field Visit
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setInspectFarmId(snapshot.farms[0]?.id ?? "");
                  setObservations("");
                  setInspectModalOpen(true);
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Submit Inspection
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Outstanding Field Tasks</div>
            <div className="mt-1 text-2xl font-semibold text-[#142A36]">
              {outstandingTasks.length}
            </div>
            <div className="text-[11px] text-[#546974]">Scheduled or in-progress visits</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Completed Inspections</div>
            <div className="mt-1 text-2xl font-semibold text-[#123C32]">
              {snapshot.inspections.length}
            </div>
            <div className="text-[11px] text-[#546974]">GPS-tagged verification records</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-[#546974]">Offline Sync Queue</div>
            <div className="mt-1 flex items-center gap-2 text-2xl font-semibold text-[#142A36]">
              <WifiOff className="h-5 w-5 text-[#4E9B70]" />
              {offlineQueue.length}
            </div>
            <div className="text-[11px] text-[#546974]">Buffered locally with idempotency IDs</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Field Visits &amp; Sync Status</CardTitle>
              <CardDescription>Scheduled and completed farmer extension visits</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {snapshot.fieldVisits.length === 0 ? (
              <EmptyState
                icon={<Compass className="h-5 w-5" />}
                title="No Field Visits Recorded"
                description="Schedule onboarding or compliance visits for registered farms."
              />
            ) : (
              snapshot.fieldVisits.map((visit) => {
                const farm = visit.farm_id ? farmMap.get(visit.farm_id) : null;
                const farmerName = visit.farmer_id ? farmerMap.get(visit.farmer_id) : null;
                return (
                  <div
                    key={visit.id}
                    className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold capitalize text-[#142A36]">
                        {visit.visit_type.replaceAll("_", " ")} &bull; {farm?.name ?? "Farm"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={statusToTone(visit.sync_status)}>
                          {visit.sync_status.replaceAll("_", " ")}
                        </Badge>
                        <Badge tone={statusToTone(visit.status)}>
                          {visit.status.replaceAll("_", " ")}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-1 text-[#546974]">
                      Farmer: {farmerName ?? "Assigned"} &bull; Date: {formatDate(visit.scheduled_date)}
                    </div>
                    {visit.summary && <p className="mt-1.5 text-[#142A36]">{visit.summary}</p>}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Farm Inspections &amp; Evidence</CardTitle>
              <CardDescription>Checklist outcomes, GPS capture, and photo attachments</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {snapshot.inspections.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No Inspections Logged"
                description="Submit a farm inspection checklist with GPS coordinates and field evidence."
              />
            ) : (
              snapshot.inspections.map((ins) => {
                const farm = ins.farm_id ? farmMap.get(ins.farm_id) : null;
                return (
                  <div
                    key={ins.id}
                    className="rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#142A36]">
                        {farm?.name ?? "Farm Inspection"} ({formatDate(ins.inspection_date)})
                      </span>
                      <Badge tone={statusToTone(ins.overall_status)}>
                        {ins.overall_status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[#142A36]">{ins.observations}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#546974]">
                      {ins.gps_lat !== null && ins.gps_lng !== null && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {ins.gps_lat.toFixed(4)}, {ins.gps_lng.toFixed(4)}
                        </span>
                      )}
                      {ins.photo_document_ids.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#123C32]">
                          <Camera className="h-3 w-3" />
                          {ins.photo_document_ids.length} photo(s) attached
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Visit Modal */}
      <Modal
        open={visitModalOpen}
        onOpenChange={setVisitModalOpen}
        title="Schedule / Log Field Visit"
        description="Save directly or buffer in the offline-first queue for intermittent connectivity."
      >
        <form onSubmit={handleCreateVisit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Target Farm</FieldLabel>
            <Select value={visitFarmId} onChange={(e) => setVisitFarmId(e.target.value)} required>
              {snapshot.farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Visit Type</FieldLabel>
            <Select value={visitType} onChange={(e) => setVisitType(e.target.value as VisitType)}>
              <option value="onboarding">Onboarding</option>
              <option value="routine_monitoring">Routine Monitoring</option>
              <option value="pre_harvest">Pre-Harvest</option>
              <option value="compliance_audit">Compliance Audit</option>
            </Select>
          </div>
          <div>
            <FieldLabel>Status</FieldLabel>
            <Select value={visitStatus} onChange={(e) => setVisitStatus(e.target.value as VisitStatus)}>
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Date</FieldLabel>
            <Input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              required
            />
          </div>
          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => captureBrowserGps(setVisitLat, setVisitLng)}
            >
              <MapPin className="h-3.5 w-3.5" />
              Capture Device GPS
            </Button>
          </div>
          <div>
            <FieldLabel>Latitude</FieldLabel>
            <Input value={visitLat} onChange={(e) => setVisitLat(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Longitude</FieldLabel>
            <Input value={visitLng} onChange={(e) => setVisitLng(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Field Summary</FieldLabel>
            <Textarea value={visitSummary} onChange={(e) => setVisitSummary(e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleQueueOfflineVisit}>
              <WifiOff className="h-3.5 w-3.5" />
              Queue Offline Draft
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Field Visit"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Inspection Modal */}
      <Modal
        open={inspectModalOpen}
        onOpenChange={setInspectModalOpen}
        title="Submit Farm Inspection"
        description="Log compliance checklist, GPS coordinates, and optional field photograph."
      >
        <form onSubmit={handleCreateInspection} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Farm Plot</FieldLabel>
            <Select value={inspectFarmId} onChange={(e) => setInspectFarmId(e.target.value)} required>
              {snapshot.farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel required>Inspection Date</FieldLabel>
            <Input
              type="date"
              value={inspectDate}
              onChange={(e) => setInspectDate(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Overall Result</FieldLabel>
            <Select
              value={overallStatus}
              onChange={(e) => setOverallStatus(e.target.value as InspectionStatus)}
            >
              <option value="passed">Passed</option>
              <option value="conditional">Conditional</option>
              <option value="action_required">Action Required</option>
              <option value="failed">Failed</option>
            </Select>
          </div>
          <div className="sm:col-span-2 space-y-2 rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3 text-xs">
            <div className="font-semibold text-[#142A36]">Verification Checklist</div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={boundaryOk}
                onChange={(e) => setBoundaryOk(e.target.checked)}
              />
              Plot boundary markers match registered GPS polygon
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={recordsOk}
                onChange={(e) => setRecordsOk(e.target.checked)}
              />
              Farmer harvest &amp; input logbook maintained
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={bufferOk}
                onChange={(e) => setBufferOk(e.target.checked)}
              />
              Riparian &amp; conservation buffer zones intact
            </label>
          </div>
          <div>
            <FieldLabel>GPS Latitude</FieldLabel>
            <Input value={gpsLat} onChange={(e) => setGpsLat(e.target.value)} />
          </div>
          <div>
            <FieldLabel>GPS Longitude</FieldLabel>
            <Input value={gpsLng} onChange={(e) => setGpsLng(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Field Photograph (Optional)</FieldLabel>
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Observations</FieldLabel>
            <Textarea
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              required
              placeholder="Document crop health, boundary verification, or corrective actions..."
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setInspectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Submitting..." : "Submit Inspection"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
