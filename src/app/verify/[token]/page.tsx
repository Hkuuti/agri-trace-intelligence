import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, MapPin, ShieldAlert } from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Badge, statusToTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicBatchByToken } from "@/lib/data/repository";
import { formatDate, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicVerifyBatchPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const batch = await getPublicBatchByToken(token);

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#142A36]">
      <header className="border-b border-[#DCE4DE] bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <AgriTraceLogo />
          </Link>
          <Badge tone="neutral">Public Batch Provenance</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {!batch ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
              <h1 className="mt-3 text-lg font-semibold text-[#142A36]">
                Batch Verification Token Not Found
              </h1>
              <p className="mt-2 text-sm text-[#546974]">
                The requested QR verification reference (<code>{token}</code>) does not exist or
                public sharing has been restricted by the cooperative operator.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {batch.is_synthetic && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong>Synthetic Demonstration Record:</strong> This traceability record is
                  part of an independent software demonstration and does not represent a real
                  commercial shipment or third-party certification.
                </div>
              </div>
            )}

            <Card>
              <CardHeader>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg">{batch.batch_code}</CardTitle>
                    <Badge tone={statusToTone(batch.verification_status)}>
                      {batch.verification_status === "verified"
                        ? "Operator Verified"
                        : batch.verification_status.replaceAll("_", " ")}
                    </Badge>
                    <Badge tone="neutral">{batch.current_status.replaceAll("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#546974]">
                    Restricted public provenance summary — personal farmer identifiers are omitted
                    for data protection.
                  </p>
                </div>
              </CardHeader>
              <CardContent>
                {batch.verification_status !== "verified" && (
                  <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-[#455A64]">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>Verification Notice:</strong> This batch is currently marked{" "}
                      <code>{batch.verification_status}</code>. Unverified entries are self-reported
                      operational logs and are not represented as certified or independently audited.
                    </span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-[#F7F9F7] p-3.5 border border-[#E9EEEA]">
                    <div className="text-[11px] text-[#546974]">Commodity &amp; Volume</div>
                    <div className="mt-1 text-sm font-semibold text-[#142A36]">
                      {batch.crop_type} &bull; {formatNumber(batch.quantity_kg, 1)} {batch.unit}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F7F9F7] p-3.5 border border-[#E9EEEA]">
                    <div className="text-[11px] text-[#546974]">Origin Cooperative</div>
                    <div className="mt-1 text-sm font-semibold text-[#142A36]">
                      {batch.cooperative_name ?? "Cooperative Disclosed Upon Request"}
                    </div>
                    <div className="text-[11px] text-[#546974]">
                      {[batch.district, batch.region_name, batch.country_name]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F7F9F7] p-3.5 border border-[#E9EEEA]">
                    <div className="text-[11px] text-[#546974]">Harvest &amp; Collection</div>
                    <div className="mt-1 text-sm font-semibold text-[#142A36]">
                      {formatDate(batch.harvest_date)}
                    </div>
                    <div className="text-[11px] text-[#546974]">{batch.collection_point}</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Chronological Chain-of-Custody Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                {batch.events.length === 0 ? (
                  <p className="text-xs text-[#546974]">
                    No traceability events recorded for this batch yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {batch.events.map((ev, index) => (
                      <div
                        key={`${ev.event_type}-${index}`}
                        className="flex items-start gap-3 rounded-lg border border-[#E9EEEA] p-3.5"
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9EEEA] text-[#123C32]">
                          {ev.verification_state === "unverified" ? (
                            <Clock className="h-3.5 w-3.5 text-amber-700" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#4E9B70]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold capitalize text-[#142A36]">
                              {ev.event_type.replaceAll("_", " ")}
                            </span>
                            <Badge tone={statusToTone(ev.verification_state)}>
                              {ev.verification_state.replaceAll("_", " ")}
                            </Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#546974]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {ev.location_name}
                            </span>
                            <span>{formatNumber(ev.quantity_kg, 1)} kg</span>
                            <span>{formatDate(ev.event_timestamp)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
