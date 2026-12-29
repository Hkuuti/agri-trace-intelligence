"use client";

import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { buildReportTable, type ReportDatasetType } from "@/lib/reports/exporter";

const REPORT_DATASETS: Array<{
  id: ReportDatasetType;
  label: string;
  description: string;
}> = [
  { id: "farmers", label: "Farmers Report", description: "Registered smallholder profiles & verification coverage" },
  { id: "cooperatives", label: "Cooperatives Report", description: "Cooperative societies, acreage, and member reach" },
  { id: "crops", label: "Crops Report", description: "Cultivated areas, expected vs. actual yields, and conditions" },
  { id: "production_seasons", label: "Production Seasons", description: "Seasonal harvest totals and variance percentages" },
  { id: "harvest_batches", label: "Harvest Batches", description: "Batch chain-of-custody status and collection points" },
  { id: "countries", label: "Countries Footprint", description: "Country-level agricultural exposure and acreage" },
  { id: "opportunities", label: "Agricultural Opportunities", description: "Institutional pipeline summaries and readiness" },
];

export default function ReportsPage() {
  const { snapshot, session, loading, error, refresh } = useWorkspace();
  const [selectedDataset, setSelectedDataset] = useState<ReportDatasetType>("cooperatives");

  const previewTable = useMemo(() => {
    if (!snapshot || !session) return null;
    return buildReportTable(selectedDataset, snapshot, session);
  }, [selectedDataset, snapshot, session]);

  if (loading && !snapshot) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void refresh()} />;
  if (!snapshot || !session || !previewTable) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142A36]">
            Reporting &amp; Exports
          </h1>
          <p className="mt-1 text-xs text-[#546974]">
            Generate auditable PDF and CSV exports directly from database records with generation timestamps and provenance metadata.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={`/api/reports/export?dataset=${selectedDataset}&format=csv`}>
            <Button variant="outline" size="sm">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Download CSV
            </Button>
          </a>
          <a href={`/api/reports/export?dataset=${selectedDataset}&format=pdf`}>
            <Button variant="primary" size="sm">
              <FileText className="h-3.5 w-3.5" />
              Download PDF
            </Button>
          </a>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {REPORT_DATASETS.map((ds) => {
          const active = selectedDataset === ds.id;
          return (
            <button
              key={ds.id}
              type="button"
              onClick={() => setSelectedDataset(ds.id)}
              className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                active
                  ? "border-[#123C32] bg-[#E6F4EC]/60 ring-1 ring-[#123C32]/25"
                  : "border-[#DCE4DE] bg-white hover:bg-[#F7F9F7]"
              }`}
            >
              <div className="text-xs font-semibold text-[#142A36]">{ds.label}</div>
              <div className="mt-1 text-[11px] text-[#546974]">{ds.description}</div>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{previewTable.title}</CardTitle>
            <CardDescription>{previewTable.subtitle}</CardDescription>
            <div className="mt-2 rounded-md bg-[#F7F9F7] px-2.5 py-1.5 font-mono text-[10px] text-[#546974] border border-[#E9EEEA]">
              {previewTable.provenanceNote}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a href={`/api/reports/export?dataset=${selectedDataset}&format=csv`}>
              <Button variant="outline" size="sm">
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
            </a>
            <a href={`/api/reports/export?dataset=${selectedDataset}&format=pdf`}>
              <Button variant="primary" size="sm">
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            </a>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EDF2EE] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7682]">
                <tr>
                  {previewTable.headers.map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF]">
                {previewTable.rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={previewTable.headers.length}
                      className="px-4 py-8 text-center text-[#546974]"
                    >
                      No records available in the database for this report yet.
                    </td>
                  </tr>
                ) : (
                  previewTable.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#F7F9F7]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-[#142A36]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
