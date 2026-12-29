"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";

interface ToastEntry {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastEntry, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastEntry, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2.5">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-[#D4DFD7] bg-white/95 p-4 shadow-[0_14px_38px_-10px_rgba(20,42,54,0.22)] backdrop-blur-md"
          >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F7F9F7] border border-[#E9EEEA]">
              {t.kind === "success" && (
                <CheckCircle2 className="h-4 w-4 text-[#4E9B70]" />
              )}
              {t.kind === "error" && (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              {t.kind === "info" && (
                <Info className="h-4 w-4 text-[#123C32]" />
              )}
            </div>
            <div className="flex-1 text-xs">
              <div className="font-semibold text-[#142A36]">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 leading-relaxed text-[#546974]">{t.description}</div>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="rounded-md p-1 text-[#788C96] hover:bg-[#F7F9F7] hover:text-[#142A36] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
