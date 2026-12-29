import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, MapPin, ShieldAlert, ShieldCheck } from "lucide-react";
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
      <header className="sticky top-0 z-30 border-b border-[#DCE4DE]/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <AgriTraceLogo />
          </Link>
          <Badge tone="verified">
            <ShieldCheck className="h-3 w-3" />
            Public Batch Provenance
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {!batch ? (
          <Card>
            <CardContent className="py-14 text-center">
              <ShieldAlert className="mx-auto h-9 w-9 text-amber-600" />
              <h1 className="mt-3 font-display text-lg font-semibold text-[#142A36]">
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
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <strong>Synthetic Demonstration Record:</strong> This traceability certificate is
                  part of an independent software demonstration and does not represent a real
                  commercial shipment or third-party certification.
                </div>
              </div>
            )}

            <div className="bg-forest-banner rounded-2xl border border-[#123C32]/25 p-6 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9CE3BA]">
                    Restricted Chain-of-Custody Record
                  </div>
                  <h1 className="mt-1 font-mono text-2xl font-semibold tracking-tight text-white">
                    {batch.batch_code}
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusToTone(batch.verification_status)}>
                    {batch.verification_status === "verified"
                      ? "Operator Verified"
                      : batch.verification_status.replaceAll("_", " ")}
                  </Badge>
                  <Badge tone="neutral">{batch.current_status.replaceAll("_", " ")}</Badge>
                </div>
              </div>

              <p className="mt-2 text-xs text-[#C2D6CE]">
                Personal farmer identifiers and exact farm coordinates are omitted from public QR
                summaries for smallholder data protection.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                    Commodity &amp; Volume
                  </div>
                  <div className="mt-1 font-display text-base font-semibold text-white">
                    {batch.crop_type} &bull; {formatNumber(batch.quantity_kg, 1)} {batch.unit}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                    Origin Cooperative
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-white">
                    {batch.cooperative_name ?? "Cooperative Disclosed Upon Request"}
                  </div>
                  <div className="text-[11px] text-[#B8D0C7]">
                    {[batch.district, batch.region_name, batch.country_name]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#9BC0B3]">
                    Harvest &amp; Collection
                  </div>
                  <div className="mt-1 font-display text-base font-semibold text-white">
                    {formatDate(batch.harvest_date)}
                  </div>
                  <div className="text-[11px] text-[#B8D0C7]">{batch.collection_point}</div>
                </div>
              </div>
            </div>

            {batch.verification_status !== "verified" && (
              <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-[#455A64]">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Verification Notice:</strong> This batch is currently marked{" "}
                  <code>{batch.verification_status}</code>. Unverified entries are self-reported
                  operational logs and are not represented as certified or independently audited.
                </span>
              </div>
            )}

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
                  <div className="relative space-y-4 pl-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-[#DCE4DE]">
                    {batch.events.map((ev, index) => (
                      <div
                        key={`${ev.event_type}-${index}`}
                        className="relative flex items-start gap-3.5 rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-3.5"
                      >
                        <div className="-ml-7 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE4DE] bg-white shadow-2xs">
                          {ev.verification_state === "unverified" ? (
                            <Clock className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#4E9B70]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold capitalize text-[#142A36]">
                              {ev.event_type.replaceAll("_", " ")}
                            </span>
                            <Badge tone={statusToTone(ev.verification_state)}>
                              {ev.verification_state.replaceAll("_", " ")}
                            </Badge>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#546974]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#4E9B70]" />
                              {ev.location_name}
                            </span>
                            <span className="font-mono font-medium text-[#142A36]">
                              {formatNumber(ev.quantity_kg, 1)} kg
                            </span>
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
