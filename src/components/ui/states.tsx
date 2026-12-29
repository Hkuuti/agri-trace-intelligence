"use client";

import React from "react";
import { AlertTriangle, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function LoadingState({ label = "Synchronizing operational intelligence..." }: { label?: string }) {
  return (
    <div className="surface-card rounded-2xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-5 w-48 animate-pulse rounded-md bg-[#E9EEEA]" />
          <div className="h-3 w-72 animate-pulse rounded-md bg-[#F1F5F2]" />
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-[#546974]">
          <span className="h-2 w-2 animate-ping rounded-full bg-[#4E9B70]" />
          {label}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-xl border border-[#EDF2EE] bg-[#FAFBF9]"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-xl border border-[#EDF2EE] bg-[#FAFBF9]" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-light-grid flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C3D2C8] bg-white px-6 py-14 text-center shadow-[0_1px_2px_rgba(20,42,54,0.03)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DCE4DE] bg-[#F7F9F7] text-[#123C32] shadow-xs">
        {icon ?? <Database className="h-5 w-5" />}
      </div>
      <h4 className="mt-4 font-display text-sm font-semibold text-[#142A36]">{title}</h4>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#546974]">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/75 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-700">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h4 className="mt-3 font-display text-sm font-semibold text-red-950">
        Unable to load module data
      </h4>
      <p className="mt-1 max-w-md text-xs text-red-800">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Retry request
        </Button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => Promise<void> | void;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} maxWidth="max-w-md">
      <p className="text-[13px] leading-relaxed text-[#455A64]">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenChange(false)}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant={destructive ? "destructive" : "primary"}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Processing..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
