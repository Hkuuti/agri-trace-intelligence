"use client";

import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#142A36]/55 backdrop-blur-xs" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[94vw] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[#D4DFD7] bg-white shadow-[0_24px_64px_-16px_rgba(20,42,54,0.35)] focus:outline-none",
            maxWidth
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#EDF2EE] bg-gradient-to-b from-[#FAFBF9] to-white px-6 py-4">
            <div>
              <Dialog.Title className="font-display text-base font-semibold tracking-tight text-[#142A36]">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-xs leading-relaxed text-[#546974]">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close className="rounded-lg border border-transparent p-1.5 text-[#546974] transition-colors hover:border-[#DCE4DE] hover:bg-[#F7F9F7] hover:text-[#142A36] cursor-pointer">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
