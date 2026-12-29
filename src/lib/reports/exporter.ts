import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { WorkspaceSnapshot } from "@/lib/data/repository";
import type { AuthSession } from "@/types/domain";
import { hasPermission, maskPhone } from "@/lib/auth/rbac";

export type ReportDatasetType =
  | "farmers"
  | "cooperatives"
  | "crops"
  | "production_seasons"
  | "harvest_batches"
  | "countries"
  | "opportunities";

export interface ReportTableData {
  title: string;
  subtitle: string;
  headers: string[];
  rows: string[][];
  provenanceNote: string;
}

export function buildReportTable(
  dataset: ReportDatasetType,
  snapshot: WorkspaceSnapshot,
  session: AuthSession
): ReportTableData {
  const countryById = new Map(snapshot.countries.map((c) => [c.id, c.name]));
  const coopById = new Map(snapshot.cooperatives.map((c) => [c.id, c.name]));
  const farmerById = new Map(snapshot.farmers.map((f) => [f.id, f.full_name]));
  const canViewPii = hasPermission(session.role, "view_farmer_pii");
  const generatedAt = new Date().toISOString();

  const provenanceNote = `Generated ${generatedAt} | Organization: ${session.organizationName} | Role: ${session.role} | Source: ${session.mode === "supabase" ? "PostgreSQL / Supabase" : "Local Sandbox Store"} | Synthetic demo records labeled explicitly.`;

  switch (dataset) {
    case "farmers": {
      if (!hasPermission(session.role, "view_farmers")) {
        return {
          title: "Farmer Network Summary (Restricted View)",
          subtitle: "Aggregated regional counts (individual farmer PII restricted for investor role)",
          headers: ["Cooperative", "Country", "District", "Registered Farmers", "Verified Farmers", "Mapped Area (ha)"],
          rows: snapshot.cooperatives.map((coop) => {
            const farms = snapshot.farms.filter((f) => f.cooperative_id === coop.id);
            const verifiedFarms = farms.filter((f) => f.verification_status === "verified").length;
            const totalHa = farms.reduce((sum, f) => sum + f.area_ha, 0);
            return [
              coop.name,
              countryById.get(coop.country_id) ?? "Unknown",
              coop.district,
              String(farms.length),
              String(verifiedFarms),
              totalHa.toFixed(2),
            ];
          }),
          provenanceNote,
        };
      }
      return {
        title: "Farmer Registry Report",
        subtitle: "Registered smallholder farmers and verification coverage",
        headers: [
          "Farmer Code",
          "Full Name",
          "Phone",
          "Country",
          "District",
          "Cooperative",
          "Primary Crop",
          "Farm Size (ha)",
          "Status",
        ],
        rows: snapshot.farmers.map((f) => [
          f.farmer_code,
          f.full_name,
          canViewPii ? (f.phone ?? "-") : (maskPhone(f.phone) ?? "-"),
          countryById.get(f.country_id) ?? "Unknown",
          f.district,
          f.cooperative_id ? (coopById.get(f.cooperative_id) ?? "Unassigned") : "Unassigned",
          f.primary_crop,
          f.farm_size_ha.toFixed(2),
          f.verification_status,
        ]),
        provenanceNote,
      };
    }

    case "cooperatives":
      return {
        title: "Cooperative Network Report",
        subtitle: "Registered agricultural cooperatives, member reach, and verification status",
        headers: [
          "Registration #",
          "Cooperative Name",
          "Country",
          "District",
          "Commodity",
          "Active Farms",
          "Total Hectares",
          "Status",
        ],
        rows: snapshot.cooperatives.map((c) => {
          const cFarms = snapshot.farms.filter((fm) => fm.cooperative_id === c.id);
          const totalHa = cFarms.reduce((s, fm) => s + fm.area_ha, 0);
          return [
            c.registration_number,
            c.name,
            countryById.get(c.country_id) ?? "Unknown",
            c.district,
            c.primary_commodity,
            String(cFarms.length),
            totalHa.toFixed(2),
            c.verification_status,
          ];
        }),
        provenanceNote,
      };

    case "crops":
      return {
        title: "Crop Intelligence Report",
        subtitle: "Cultivated area, expected yield, and actual yield by crop cycle",
        headers: [
          "Crop Type",
          "Variety",
          "Season",
          "Planting Date",
          "Cultivated Area (ha)",
          "Expected Yield (kg)",
          "Actual Yield (kg)",
          "Condition",
        ],
        rows: snapshot.crops.map((c) => [
          c.crop_type,
          c.variety ?? "-",
          c.season,
          c.planting_date,
          c.cultivated_area_ha.toFixed(2),
          c.expected_yield_kg.toFixed(1),
          c.actual_yield_kg !== null ? c.actual_yield_kg.toFixed(1) : "Pending",
          c.crop_condition,
        ]),
        provenanceNote,
      };

    case "production_seasons": {
      const grouped = new Map<
        string,
        { season: string; crop: string; records: number; actualKg: number; expectedKg: number }
      >();
      for (const rec of snapshot.production) {
        const key = `${rec.season}__${rec.crop_type}`;
        const existing = grouped.get(key) ?? {
          season: rec.season,
          crop: rec.crop_type,
          records: 0,
          actualKg: 0,
          expectedKg: 0,
        };
        existing.records += 1;
        existing.actualKg += rec.normalized_kg;
        existing.expectedKg += rec.expected_quantity_kg;
        grouped.set(key, existing);
      }
      return {
        title: "Production Seasons Performance Report",
        subtitle: "Expected versus actual harvest volumes normalized to kilograms",
        headers: [
          "Season",
          "Crop",
          "Harvest Entries",
          "Expected (kg)",
          "Actual (kg)",
          "Variance (%)",
        ],
        rows: Array.from(grouped.values()).map((row) => {
          const variance =
            row.expectedKg > 0
              ? (((row.actualKg - row.expectedKg) / row.expectedKg) * 100).toFixed(1)
              : "0.0";
          return [
            row.season,
            row.crop,
            String(row.records),
            row.expectedKg.toFixed(1),
            row.actualKg.toFixed(1),
            `${variance}%`,
          ];
        }),
        provenanceNote,
      };
    }

    case "harvest_batches":
      return {
        title: "Supply Chain Harvest Batches Report",
        subtitle: "Batch chain-of-custody status, collection points, and verification state",
        headers: [
          "Batch Code",
          "Crop",
          "Cooperative",
          "Harvest Date",
          "Quantity (kg)",
          "Collection Point",
          "Current Status",
          "Verification",
        ],
        rows: snapshot.batches.map((b) => [
          b.batch_code,
          b.crop_type,
          b.cooperative_id ? (coopById.get(b.cooperative_id) ?? "-") : "-",
          b.harvest_date,
          b.quantity_kg.toFixed(1),
          b.collection_point,
          b.current_status,
          b.verification_status,
        ]),
        provenanceNote,
      };

    case "countries": {
      return {
        title: "Country Exposure & Footprint Report",
        subtitle: "Active cooperatives, mapped farms, hectares, and recorded harvest volume per country",
        headers: [
          "Country",
          "Cooperatives",
          "Mapped Farms",
          "Mapped Area (ha)",
          "Production Volume (kg)",
        ],
        rows: snapshot.countries
          .map((country) => {
            const coops = snapshot.cooperatives.filter((c) => c.country_id === country.id);
            const farms = snapshot.farms.filter((f) => f.country_id === country.id);
            const farmIds = new Set(farms.map((f) => f.id));
            const areaHa = farms.reduce((s, f) => s + f.area_ha, 0);
            const prodKg = snapshot.production
              .filter((p) => farmIds.has(p.farm_id))
              .reduce((s, p) => s + p.normalized_kg, 0);
            return {
              hasActivity: coops.length > 0 || farms.length > 0,
              row: [
                country.name,
                String(coops.length),
                String(farms.length),
                areaHa.toFixed(2),
                prodKg.toFixed(1),
              ],
            };
          })
          .filter((item) => item.hasActivity)
          .map((item) => item.row),
        provenanceNote,
      };
    }

    case "opportunities":
      return {
        title: "Agricultural Opportunity Profiles Report",
        subtitle: "Institutional opportunity pipelines with verified farmer and documented hectare counts",
        headers: [
          "Opportunity Title",
          "Cooperative",
          "Country",
          "Crop",
          "Target Season",
          "Verified Farmers",
          "Documented (ha)",
          "Est. Production (kg)",
          "Status",
        ],
        rows: snapshot.opportunities.map((o) => [
          o.title,
          coopById.get(o.cooperative_id) ?? "-",
          countryById.get(o.country_id) ?? "-",
          o.primary_crop,
          o.target_season,
          String(o.verified_farmer_count),
          o.documented_hectares.toFixed(2),
          o.estimated_production_kg.toFixed(1),
          o.status,
        ]),
        provenanceNote,
      };
  }
  // Keep unused map reference satisfied if needed
  void farmerById;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function renderReportCsv(report: ReportTableData): string {
  const lines = [
    `# ${report.title}`,
    `# ${report.subtitle}`,
    `# ${report.provenanceNote}`,
    report.headers.map(escapeCsvCell).join(","),
    ...report.rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  return lines.join("\r\n");
}

export function renderReportPdf(report: ReportTableData): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  // Brand header bar
  doc.setFillColor(18, 60, 50); // #123C32
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("AgriTrace Intelligence", 40, 28);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(report.title, 40, 46);

  doc.setTextColor(20, 42, 54);
  doc.setFontSize(10);
  doc.text(report.subtitle, 40, 86);

  doc.setFontSize(8);
  doc.setTextColor(90, 105, 100);
  doc.text(report.provenanceNote, 40, 102, {
    maxWidth: doc.internal.pageSize.getWidth() - 80,
  });

  autoTable(doc, {
    startY: 124,
    head: [report.headers],
    body: report.rows.length > 0 ? report.rows : [["No records available for this dataset.", ...Array(Math.max(report.headers.length - 1, 0)).fill("")]],
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [20, 42, 54],
      lineColor: [220, 228, 222],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [18, 60, 50],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [247, 249, 247],
    },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}
