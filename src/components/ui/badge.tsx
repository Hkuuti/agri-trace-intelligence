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
  verified:
    "bg-[#E8F6EE] text-[#123C32] border-[#BCE0CA]",
  pending:
    "bg-amber-50/90 text-amber-800 border-amber-200/90",
  unverified:
    "bg-[#EFF3F0] text-[#455A64] border-[#D2DCD5]",
  rejected:
    "bg-red-50/90 text-red-800 border-red-200/90",
  neutral:
    "bg-slate-100/90 text-[#142A36] border-slate-200/90",
  synthetic:
    "bg-[#142A36]/[0.055] text-[#142A36] border-[#142A36]/15",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  verified: "bg-[#4E9B70]",
  pending: "bg-amber-500",
  unverified: "bg-[#788C96]",
  rejected: "bg-red-600",
  neutral: "bg-[#546974]",
  synthetic: "bg-[#123C32]",
};

export function Badge({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight capitalize whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", DOT_CLASSES[tone])}
          aria-hidden="true"
        />
      )}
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
    case "open_for_review":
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
