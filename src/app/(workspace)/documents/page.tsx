"use client";

import React, { useState } from "react";
import { Check, FolderLock, Plus, X } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import type {
  DocumentAccessLevel,
  DocumentCategory,
  DocumentEntityType,
} from "@/types/domain";
import { formatBytes, formatDate } from "@/lib/utils";

export default function DocumentsPage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("cooperative_registration");
  const [entityType, setEntityType] = useState<DocumentEntityType>("cooperative");
  const [entityId, setEntityId] = useState("");
  const [accessLevel, setAccessLevel] = useState<DocumentAccessLevel>("investor_authorized");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const filteredDocs = snapshot.documents.filter(
    (d) => categoryFilter === "all" || d.category === categoryFilter
  );

  const entityOptions = (): Array<{ id: string; label: string }> => {
    switch (entityType) {
      case "cooperative":
        return snapshot.cooperatives.map((c) => ({ id: c.id, label: c.name }));
      case "farmer":
        return snapshot.farmers.map((f) => ({ id: f.id, label: `${f.full_name} (${f.farmer_code})` }));
      case "farm":
        return snapshot.farms.map((f) => ({ id: f.id, label: f.name }));
      case "batch":
        return snapshot.batches.map((b) => ({ id: b.id, label: b.batch_code }));
      case "inspection":
        return snapshot.inspections.map((i) => ({ id: i.id, label: `Inspection ${i.inspection_date}` }));
      case "opportunity":
        return snapshot.opportunities.map((o) => ({ id: o.id, label: o.title }));
    }
  };

  const openModal = () => {
    setTitle("");
    setCategory("cooperative_registration");
    setEntityType("cooperative");
    setEntityId(snapshot.cooperatives[0]?.id ?? "");
    setAccessLevel("investor_authorized");
    setExpiryDate("");
    setNotes("");
    setFile(null);
    setModalOpen(true);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entityId) {
      notify({ kind: "error", title: "Select a linked entity" });
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", title);
      fd.append("category", category);
      fd.append("entity_type", entityType);
      fd.append("entity_id", entityId);
      fd.append("access_level", accessLevel);
      if (expiryDate) fd.append("expiry_date", expiryDate);
      if (notes) fd.append("notes", notes);
      if (file) fd.append("file", file);

      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Upload failed.");
      await refresh();
      setModalOpen(false);
      notify({
        kind: "success",
        title: "Document uploaded",
        description: `"${title}" queued for compliance review.`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (docId: string, reviewStatus: "approved" | "rejected") => {
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review_status: reviewStatus }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Review failed.");
      await refresh();
      notify({
        kind: "success",
        title: `Document ${reviewStatus}`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Review action failed",
        description: err instanceof Error ? err.message : "Permission error",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Document Management
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Access-controlled storage for cooperative registrations, farmer IDs, certifications, and harvest records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-48"
          >
            <option value="all">All Categories</option>
            <option value="cooperative_registration">Cooperative Registration</option>
            <option value="farmer_id">Farmer ID</option>
            <option value="farm_documentation">Farm Documentation</option>
            <option value="certification">Certification</option>
            <option value="inspection_report">Inspection Report</option>
            <option value="harvest_record">Harvest Record</option>
            <option value="field_photo">Field Photo</option>
          </Select>
          {can("upload_documents") && (
            <Button size="sm" onClick={openModal}>
              <Plus className="h-3.5 w-3.5" />
              Upload Document
            </Button>
          )}
        </div>
      </div>

      {filteredDocs.length === 0 ? (
        <EmptyState
          icon={<FolderLock className="h-5 w-5" />}
          title="No Documents Available"
          description="Upload cooperative registration filings, certifications, or harvest weighbridge records."
          actionLabel={can("upload_documents") ? "Upload Document" : undefined}
          onAction={openModal}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                <tr>
                  <th className="px-4 py-3 font-medium">Document Title</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Access Scope</th>
                  <th className="px-4 py-3 font-medium">Expiry</th>
                  <th className="px-4 py-3 font-medium">Review Status</th>
                  {can("review_documents") && (
                    <th className="px-4 py-3 font-medium text-right">Review Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#F7F9F7]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#142A36]">{doc.title}</div>
                      <div className="text-[11px] text-[#546974]">
                        {doc.file_name} &bull; {formatBytes(doc.file_size_bytes)} &bull; Linked:{" "}
                        {doc.entity_type}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize">{doc.category.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{doc.access_level.replaceAll("_", " ")}</Badge>
                    </td>
                    <td className="px-4 py-3">{formatDate(doc.expiry_date)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={statusToTone(doc.review_status)}>{doc.review_status}</Badge>
                    </td>
                    {can("review_documents") && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReview(doc.id, "approved")}
                            disabled={doc.review_status === "approved"}
                          >
                            <Check className="h-3.5 w-3.5 text-[#4E9B70]" />
                            Approve
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReview(doc.id, "rejected")}
                            disabled={doc.review_status === "rejected"}
                          >
                            <X className="h-3.5 w-3.5 text-red-700" />
                          </Button>
                        </div>
                      </td>
                    )}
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
        title="Upload Compliance or Operational Document"
        description="Attach evidence files with access control scope and optional expiry tracking."
      >
        <form onSubmit={handleUpload} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FieldLabel required>Document Title</FieldLabel>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Cooperative Annual Audit Certificate 2026"
              required
            />
          </div>
          <div>
            <FieldLabel required>Category</FieldLabel>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            >
              <option value="cooperative_registration">Cooperative Registration</option>
              <option value="certification">Certification</option>
              <option value="harvest_record">Harvest Record</option>
              <option value="inspection_report">Inspection Report</option>
              <option value="farm_documentation">Farm Documentation</option>
              <option value="farmer_id">Farmer ID (Internal PII)</option>
              <option value="field_photo">Field Photo</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Access Level</FieldLabel>
            <Select
              value={accessLevel}
              onChange={(e) => setAccessLevel(e.target.value as DocumentAccessLevel)}
            >
              <option value="internal">Internal Only</option>
              <option value="cooperative">Cooperative Scope</option>
              <option value="investor_authorized">Investor Authorized</option>
              <option value="public_restricted">Public Restricted</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Linked Entity Type</FieldLabel>
            <Select
              value={entityType}
              onChange={(e) => {
                const nextType = e.target.value as DocumentEntityType;
                setEntityType(nextType);
                setEntityId("");
              }}
            >
              <option value="cooperative">Cooperative</option>
              <option value="farmer">Farmer</option>
              <option value="farm">Farm</option>
              <option value="batch">Harvest Batch</option>
              <option value="inspection">Inspection</option>
              <option value="opportunity">Opportunity</option>
            </Select>
          </div>
          <div>
            <FieldLabel required>Linked Record</FieldLabel>
            <Select value={entityId} onChange={(e) => setEntityId(e.target.value)} required>
              <option value="">Select record</option>
              {entityOptions().map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Expiry Date (Optional)</FieldLabel>
            <Input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel>File Attachment (PDF, PNG, JPG, CSV)</FieldLabel>
            <Input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Notes</FieldLabel>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Uploading..." : "Upload Document"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
