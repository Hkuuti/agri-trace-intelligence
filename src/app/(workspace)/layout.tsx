"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkspace } from "@/components/providers/workspace-context";
import { ErrorState, LoadingState } from "@/components/ui/states";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { session, loading, error, refresh } = useWorkspace();

  useEffect(() => {
    if (!loading && !session && !error) {
      router.replace("/login");
    }
  }, [loading, session, error, router]);

  if (loading && !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9F7] p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Authenticating AgriTrace workspace..." />
        </div>
      </div>
    );
  }

  if (error && !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9F7] p-6">
        <div className="w-full max-w-md">
          <ErrorState message={error} onRetry={() => void refresh()} />
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <AppShell>{children}</AppShell>;
}
