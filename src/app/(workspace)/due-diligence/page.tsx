"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  Play,
} from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { formatDate } from "@/lib/utils";

function ReadinessRing({ pct }: { pct: number }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;
  return (
    <div className="icon-cube-3d relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full">
      <svg className="h-20 w-20 -rotate-90 drop-shadow-xs" viewBox="0 0 72 72">
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke="#DCE4DE"
          strokeWidth="6.5"
        />
        <circle
          cx="36"
          cy="36"
          r={radius}
          fill="none"
          stroke={pct >= 80 ? "#4E9B70" : pct >= 55 ? "#123C32" : "#D97706"}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-display text-sm font-semibold text-[#142A36] tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

export default function DueDiligencePage() {
  const { snapshot, loading, error, refresh, can } = useWorkspace();
  const { notify } = useToast();

  const [selectedCoopId, setSelectedCoopId] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot) return null;

  const coopMap = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));
  const activeCoopId = selectedCoopId || snapshot.cooperatives[0]?.id || "";
  const activeAssessment =
    snapshot.assessments.find((a) => a.id === selectedAssessmentId) ??
    snapshot.assessments[0] ??
    null;

  const handleRunAssessment = async () => {
    if (!activeCoopId) return;
    setRunning(true);
    try {
      const opp = snapshot.opportunities.find((o) => o.cooperative_id === activeCoopId);
      const res = await fetch("/api/due-diligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cooperative_id: activeCoopId,
          opportunity_id: opp?.id ?? null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Unable to generate assessment.");
      await refresh();
      setSelectedAssessmentId(body.data.id);
      notify({
        kind: "success",
        title: "Due diligence assessment generated",
        description: `Data completeness: ${body.data.overall_completeness_pct}%`,
      });
    } catch (err) {
      notify({
        kind: "error",
        title: "Assessment failed",
        description: err instanceof Error ? err.message : "Permission or data error",
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Due Diligence &amp; Readiness
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Transparent 8-dimension data completeness audits across farmer registries, boundaries, production, traceability, and inspections.
          </p>
        </div>

        {can("run_due_diligence") && snapshot.cooperatives.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={activeCoopId}
              onChange={(e) => setSelectedCoopId(e.target.value)}
              className="w-64"
            >
              {snapshot.cooperatives.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Button size="sm" onClick={handleRunAssessment} disabled={running}>
              <Play className="h-3.5 w-3.5" />
              {running ? "Evaluating..." : "Run Assessment"}
            </Button>
          </div>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#DCE4DE] bg-white px-4 py-3.5 text-xs text-[#455A64] shadow-2xs">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#123C32]" />
        <div>
          <strong>Methodology Disclosure:</strong> Completeness percentages represent the unweighted
          mean of 8 operational evidence dimensions derived from actual database records. They are{" "}
          <strong>not</strong> investment ratings, credit scores, or third-party certifications.
        </div>
      </div>

      {snapshot.assessments.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No Due Diligence Assessments Generated"
          description="Select a cooperative above and run an assessment to inspect completed, unverified, and missing requirements."
          actionLabel={can("run_due_diligence") && snapshot.cooperatives.length > 0 ? "Run Assessment" : undefined}
          onAction={handleRunAssessment}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            {snapshot.assessments.map((ass) => {
              const active = activeAssessment?.id === ass.id;
              return (
                <Card
                  key={ass.id}
                  interactive
                  onClick={() => setSelectedAssessmentId(ass.id)}
                  className={`cursor-pointer ${
                    active ? "border-[#123C32] ring-2 ring-[#123C32]/15" : ""
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-display text-xs font-semibold text-[#142A36]">
                        {coopMap.get(ass.cooperative_id) ?? "Cooperative"}
                      </div>
                      <Badge tone={statusToTone(ass.status)}>
                        {ass.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="font-display text-2xl font-semibold text-[#123C32] tabular-nums">
                        {ass.overall_completeness_pct}%
                      </span>
                      <span className="text-[11px] text-[#546974]">
                        {formatDate(ass.assessment_date)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E9EEEA]">
                      <div
                        className="h-full rounded-full bg-[#4E9B70]"
                        style={{ width: `${ass.overall_completeness_pct}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="lg:col-span-8 space-y-6">
            {activeAssessment && (
              <>
                <Card>
                  <CardHeader>
                    <div className="max-w-xl">
                      <CardTitle>
                        {coopMap.get(activeAssessment.cooperative_id)} — Evidence Breakdown
                      </CardTitle>
                      <CardDescription>{activeAssessment.methodology_note}</CardDescription>
                    </div>
                    <ReadinessRing pct={activeAssessment.overall_completeness_pct} />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {activeAssessment.checklist_breakdown.map((item) => (
                      <div
                        key={item.dimension}
                        className="rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#142A36]">{item.dimension}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#123C32] tabular-nums">
                              {item.score}%
                            </span>
                            <Badge
                              tone={
                                item.status === "completed"
                                  ? "verified"
                                  : item.status === "missing"
                                    ? "rejected"
                                    : "pending"
                              }
                            >
                              {item.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E9EEEA]">
                          <div
                            className={`h-full rounded-full ${
                              item.status === "completed"
                                ? "bg-[#4E9B70]"
                                : item.status === "missing"
                                  ? "bg-red-500"
                                  : "bg-amber-500"
                            }`}
                            style={{ width: `${item.score}%` }}
                          />
                        </div>
                        <p className="mt-2 text-[#546974]">{item.evidence_summary}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <div className="grid gap-4 md:grid-cols-3 text-xs">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-1.5 text-xs text-[#123C32]">
                        <CheckCircle2 className="h-4 w-4 text-[#4E9B70]" />
                        Completed ({activeAssessment.completed_requirements.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-[#142A36]">
                      {activeAssessment.completed_requirements.length === 0 ? (
                        <p className="text-[#546974]">No dimensions at or above 85% yet.</p>
                      ) : (
                        activeAssessment.completed_requirements.map((item, idx) => (
                          <div key={idx}>• {item}</div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-1.5 text-xs text-amber-900">
                        <Clock className="h-4 w-4 text-amber-600" />
                        Unverified / Partial ({activeAssessment.unverified_requirements.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-[#455A64]">
                      {activeAssessment.unverified_requirements.length === 0 ? (
                        <p className="text-[#546974]">None pending.</p>
                      ) : (
                        activeAssessment.unverified_requirements.map((item, idx) => (
                          <div key={idx}>• {item}</div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-1.5 text-xs text-red-900">
                        <AlertTriangle className="h-4 w-4 text-red-700" />
                        Missing ({activeAssessment.missing_requirements.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-red-900">
                      {activeAssessment.missing_requirements.length === 0 ? (
                        <p className="text-[#546974]">No dimensions completely missing.</p>
                      ) : (
                        activeAssessment.missing_requirements.map((item, idx) => (
                          <div key={idx}>• {item}</div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
