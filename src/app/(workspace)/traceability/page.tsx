"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  QrCode,
  Route,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { generateBatchQrDataUrl } from "@/lib/reports/qr";
import type {
  HarvestBatch,
  TraceabilityEventType,
  TraceabilityVerificationState,
} from "@/types/domain";
import { formatDate, formatNumber } from "@/lib/utils";

export default function TraceabilityPage() {
  const { snapshot, loading, error, refresh, can, session } = useWorkspace();
  const { notify } = useToast();

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [qrBatch, setQrBatch] = useState<HarvestBatch | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Batch form
  const [batchCode, setBatchCode] = useState("");
  const [cropType, setCropType] = useState("Coffee");
  const [coopId, setCoopId] = useState("");
  const [farmId, setFarmId] = useState("");
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [quantityKg, setQuantityKg] = useState("2500");
  const [collectionPoint, setCollectionPoint] = useState("");
  const [processingFacility, setProcessingFacility] = useState("");

  // Event form
  const [eventType, setEventType] = useState<TraceabilityEventType>("collection");
  const [locationName, setLocationName] = useState("");
  const [actorName, setActorName] = useState("");
  const [eventQtyKg, setEventQtyKg] = useState("2500");
  const [verificationState, setVerificationState] =
    useState<TraceabilityVerificationState>("field_confirmed");
  const [eventNotes, setEventNotes] = useState("");

  useEffect(() => {
    if (!qrBatch) return;
    let active = true;
    generateBatchQrDataUrl(qrBatch.qr_token)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [qrBatch]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const activeBatch =
    snapshot.batches.find((b) => b.id === selectedBatchId) ??
    snapshot.batches[0] ??
    null;

  const batchEvents = activeBatch
    ? snapshot.events
        .filter((e) => e.batch_id === activeBatch.id)
        .sort((a, b) => a.event_timestamp.localeCompare(b.event_timestamp))
    : [];

  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));

  const openBatchModal = () => {
    setBatchCode(`BCH-${Date.now().toString().slice(-5)}`);
    setCropType("Coffee");
    setCoopId(snapshot.cooperatives[0]?.id ?? "");
    setFarmId(snapshot.farms[0]?.id ?? "");
    setCollectionPoint("");
    setProcessingFacility("");
    setBatchModalOpen(true);
  };

  const openEventModal = () => {
    if (!activeBatch) return;
    setEventType("collection");
    setLocationName(activeBatch.collection_point);
    setActorName(session?.fullName ?? "Operations Officer");
    setEventQtyKg(String(activeBatch.quantity_kg));
    setVerificationState("field_confirmed");
    setEventNotes("");
    setEventModalOpen(true);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const farm = snapshot.farms.find((f) => f.id === farmId);
      const res = await fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_code: batchCode,
          crop_type: cropType,
          cooperative_id: coopId || null,
          farm_id: farm?.id ?? null,
          farmer_id: farm?.farmer_id ?? null,
          harvest_date: harvestDate,
          quantity_kg: Number(quantityKg),
          collection_point: collectionPoint,
          processing_facility: processingFacility || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to create harvest batch.");
      await refresh();
      setSelectedBatchId(body.data.id);
      setBatchModalOpen(false);
      notify({
        kind: "success",
        title: "Harvest batch created",
        description: `QR token ${body.data.qr_token} generated.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Batch creation failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch) return;
    setSaving(true);
    try {
      const res = await fetch("/api/traceability-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_id: activeBatch.id,
          event_type: eventType,
          location_name: locationName,
          actor_name: actorName,
          quantity_kg: Number(eventQtyKg),
          verification_state: verificationState,
          notes: eventNotes || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to record event.");
      await refresh();
      setEventModalOpen(false);
      notify({
        kind: "success",
        title: "Chain-of-custody event added",
        description: `Batch ${activeBatch.batch_code} updated.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Event logging failed",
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
          <h1 className="text-2xl font-semibold tracking-tight text-[#142A36]">
            Supply Chain Traceability
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Batch-level chain-of-custody from harvest registration through delivery with restricted public QR verification.
          </p>
        </div>
        {can("write_traceability") && (
          <Button size="sm" onClick={openBatchModal}>
            <Plus className="h-3.5 w-3.5" />
            Create Harvest Batch
          </Button>
        )}
      </div>

      {snapshot.batches.length === 0 ? (
        <EmptyState
          icon={<Route className="h-5 w-5" />}
          title="No Harvest Batches Tracked"
          description="Create a harvest batch to track collection, processing, storage, transportation, and QR verification."
          actionLabel={can("write_traceability") ? "Create Harvest Batch" : undefined}
          onAction={openBatchModal}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            {snapshot.batches.map((batch) => {
              const selected = activeBatch?.id === batch.id;
              return (
                <Card
                  key={batch.id}
                  className={`cursor-pointer transition-colors ${
                    selected ? "border-[#123C32] ring-1 ring-[#123C32]/30" : "hover:bg-white"
                  }`}
                  onClick={() => setSelectedBatchId(batch.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs font-semibold text-[#123C32]">
                          {batch.batch_code}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#142A36]">
                          {batch.crop_type} &bull; {formatNumber(batch.quantity_kg)} {batch.unit}
                        </div>
                      </div>
                      <Badge tone={statusToTone(batch.verification_status)}>
                        {batch.verification_status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <div className="mt-2 text-xs text-[#546974]">
                      {batch.cooperative_id
                        ? (coopMap.get(batch.cooperative_id) ?? "Cooperative")
                        : "Direct Farm"}{" "}
                      &bull; {batch.collection_point}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EEF3EF] pt-2.5 text-[11px]">
                      <Badge tone="neutral">{batch.current_status.replaceAll("_", " ")}</Badge>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setQrBatch(batch);
                        }}
                        className="inline-flex items-center gap-1 font-medium text-[#123C32] hover:underline"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR Verification
                      </button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {activeBatch && (
              <Card>
                <CardHeader>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{activeBatch.batch_code} — Chain of Custody</CardTitle>
                      <Badge tone={statusToTone(activeBatch.verification_status)}>
                        {activeBatch.verification_status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <CardDescription>
                      Harvested {formatDate(activeBatch.harvest_date)} &bull; Facility:{" "}
                      {activeBatch.processing_facility ?? "Pending assignment"}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setQrBatch(activeBatch)}>
                      <QrCode className="h-3.5 w-3.5" />
                      QR Code
                    </Button>
                    {can("write_traceability") && (
                      <Button size="sm" onClick={openEventModal}>
                        <Plus className="h-3.5 w-3.5" />
                        Log Event
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {batchEvents.length === 0 ? (
                    <p className="text-xs text-[#546974]">
                      No traceability events logged for this batch yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {batchEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-start gap-3 rounded-lg border border-[#E9EEEA] bg-[#F7F9F7] p-3.5 text-xs"
                        >
                          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white border border-[#DCE4DE]">
                            {ev.verification_state === "unverified" ? (
                              <Clock className="h-3.5 w-3.5 text-amber-600" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#4E9B70]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold capitalize text-[#142A36]">
                                {ev.event_type.replaceAll("_", " ")}
                              </span>
                              <Badge tone={statusToTone(ev.verification_state)}>
                                {ev.verification_state.replaceAll("_", " ")}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[#546974]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {ev.location_name}
                              </span>
                              <span>{formatNumber(ev.quantity_kg)} kg</span>
                              <span>Actor: {ev.actor_name}</span>
                              <span>{formatDate(ev.event_timestamp)}</span>
                            </div>
                            {ev.notes && <p className="mt-1.5 text-[#142A36]">{ev.notes}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* QR Modal */}
      <Modal
        open={Boolean(qrBatch)}
        onOpenChange={(open) => !open && setQrBatch(null)}
        title={`QR Provenance: ${qrBatch?.batch_code ?? ""}`}
        description="Restricted public verification page omits personal farmer details and preserves unverified status."
        maxWidth="max-w-md"
      >
        {qrBatch && (
          <div className="flex flex-col items-center text-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${qrBatch.batch_code}`}
                className="h-52 w-52 rounded-xl border border-[#DCE4DE] bg-white p-2"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center rounded-xl border border-[#DCE4DE] bg-[#F7F9F7] text-xs text-[#546974]">
                Generating QR...
              </div>
            )}
            <div className="mt-3 text-xs text-[#546974]">
              Token: <span className="font-mono text-[#142A36]">{qrBatch.qr_token}</span>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {qrDataUrl && (
                <a href={qrDataUrl} download={`${qrBatch.batch_code}-qr.png`}>
                  <Button variant="outline" size="sm">
                    Download PNG
                  </Button>
                </a>
              )}
              <Link href={`/verify/${qrBatch.qr_token}`} target="_blank">
                <Button size="sm">
                  Open Public Verification
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Batch Modal */}
      <Modal
        open={batchModalOpen}
        onOpenChange={setBatchModalOpen}
        title="Create Harvest Batch"
        description="Register a traceable batch with a unique public verification QR token."
      >
        <form onSubmit={handleCreateBatch} className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel required>Batch Code</FieldLabel>
            <Input value={batchCode} onChange={(e) => setBatchCode(e.target.value)} required />
          </div>
          <div>
            <FieldLabel required>Crop Type</FieldLabel>
            <Input value={cropType} onChange={(e) => setCropType(e.target.value)} required />
          </div>
          <div>
            <FieldLabel>Cooperative</FieldLabel>
            <Select value={coopId} onChange={(e) => setCoopId(e.target.value)}>
              <option value="">Select cooperative</option>
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Origin Farm</FieldLabel>
            <Select value={farmId} onChange={(e) => setFarmId(e.target.value)}>
              <option value="">Multiple / Aggregated</option>
              {snapshot.farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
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
            <FieldLabel required>Quantity (kg)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Collection Point</FieldLabel>
            <Input
              value={collectionPoint}
              onChange={(e) => setCollectionPoint(e.target.value)}
              placeholder="e.g. Karatina Buying Center"
              required
            />
          </div>
          <div>
            <FieldLabel>Processing Facility</FieldLabel>
            <Input
              value={processingFacility}
              onChange={(e) => setProcessingFacility(e.target.value)}
              placeholder="e.g. Nyeri Dry Mill"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setBatchModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create Batch"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Traceability Event Modal */}
      <Modal
        open={eventModalOpen}
        onOpenChange={setEventModalOpen}
        title="Record Traceability Event"
        description={`Append a chronological custody milestone to ${activeBatch?.batch_code ?? ""}.`}
      >
        <form onSubmit={handleAddEvent} className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel required>Event Stage</FieldLabel>
            <Select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as TraceabilityEventType)}
            >
              <option value="harvest_registration">Harvest Registration</option>
              <option value="collection">Collection</option>
              <option value="aggregation">Aggregation</option>
              <option value="processing">Processing</option>
              <option value="storage">Storage</option>
              <option value="transportation">Transportation</option>
              <option value="delivery">Delivery</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Verification State</FieldLabel>
            <Select
              value={verificationState}
              onChange={(e) =>
                setVerificationState(e.target.value as TraceabilityVerificationState)
              }
            >
              <option value="unverified">Unverified (Self-reported)</option>
              <option value="field_confirmed">Field Confirmed</option>
              <option value="document_verified">Document Verified</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Location Name</FieldLabel>
            <Input
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              required
            />
          </div>
          <div>
            <FieldLabel required>Responsible Actor</FieldLabel>
            <Input value={actorName} onChange={(e) => setActorName(e.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Quantity (kg)</FieldLabel>
            <Input
              type="number"
              step="0.1"
              value={eventQtyKg}
              onChange={(e) => setEventQtyKg(e.target.value)}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Custody Notes</FieldLabel>
            <Textarea value={eventNotes} onChange={(e) => setEventNotes(e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEventModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Recording..." : "Append Event"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
