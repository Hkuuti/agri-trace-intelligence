import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withAuthenticatedSession } from "@/lib/api/route-helpers";
import { assertPermission } from "@/lib/auth/rbac";
import { getWorkspaceSnapshot } from "@/lib/data/repository";
import {
  buildReportTable,
  renderReportCsv,
  renderReportPdf,
} from "@/lib/reports/exporter";

const querySchema = z.object({
  dataset: z.enum([
    "farmers",
    "cooperatives",
    "crops",
    "production_seasons",
    "harvest_batches",
    "countries",
    "opportunities",
  ]),
  format: z.enum(["csv", "pdf"]).default("csv"),
});

export async function GET(request: NextRequest) {
  return withAuthenticatedSession(async (session) => {
    assertPermission(session.role, "export_reports");
    const params = querySchema.parse({
      dataset: request.nextUrl.searchParams.get("dataset"),
      format: request.nextUrl.searchParams.get("format") ?? "csv",
    });

    const snapshot = await getWorkspaceSnapshot(session);
    const table = buildReportTable(params.dataset, snapshot, session);
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (params.format === "pdf") {
      const pdfBytes = renderReportPdf(table);
      return new NextResponse(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="agritrace-${params.dataset}-${dateStamp}.pdf"`,
        },
      });
    }

    const csv = renderReportCsv(table);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="agritrace-${params.dataset}-${dateStamp}.csv"`,
      },
    });
  });
}
