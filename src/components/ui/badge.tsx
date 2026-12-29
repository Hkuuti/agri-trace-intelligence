import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "verified"
  | "pending"
  | "unverified"
  | "rejected"
  | "neutral"
  | "synthetic";

const TONE_CLASSES: Record<BadgeTone, string> = {
  verified: "bg-[#E6F4EC] text-[#123C32] border-[#BBDCC8]",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  unverified: "bg-[#E9EEEA] text-[#455A64] border-[#CED8D1]",
  rejected: "bg-red-50 text-red-800 border-red-200",
  neutral: "bg-slate-100 text-[#142A36] border-slate-200",
  synthetic: "bg-[#142A36]/5 text-[#142A36] border-[#142A36]/15",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function statusToTone(status: string): BadgeTone {
  switch (status) {
    case "verified":
    case "approved":
    case "passed":
    case "delivered":
    case "completed":
    case "document_verified":
    case "synced":
      return "verified";
    case "pending_review":
    case "pending":
    case "conditional":
    case "in_progress":
    case "under_diligence":
    case "field_confirmed":
    case "pending_sync":
      return "pending";
    case "rejected":
    case "failed":
    case "expired":
    case "conflict":
    case "action_required":
      return "rejected";
    default:
      return "unverified";
  }
}
