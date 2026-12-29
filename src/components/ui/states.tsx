"use client";

import React from "react";
import { AlertTriangle, Database, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function LoadingState({ label = "Loading operational intelligence..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCE4DE] bg-white px-6 py-16 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#123C32]" />
      <p className="mt-3 text-sm font-medium text-[#142A36]">{label}</p>
      <p className="mt-1 text-xs text-[#546974]">
        Synchronizing verified supply chain records and spatial layers.
      </p>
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C7D4CB] bg-white/80 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E9EEEA] text-[#123C32]">
        {icon ?? <Database className="h-5 w-5" />}
      </div>
      <h4 className="mt-3 text-sm font-semibold text-[#142A36]">{title}</h4>
      <p className="mt-1 max-w-md text-xs text-[#546974]">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-4">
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/70 px-6 py-10 text-center">
      <AlertTriangle className="h-6 w-6 text-red-700" />
      <h4 className="mt-2 text-sm font-semibold text-red-900">Unable to load module data</h4>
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
      <p className="text-sm text-[#455A64]">{description}</p>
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
