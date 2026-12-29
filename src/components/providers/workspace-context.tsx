"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { hasPermission, type PermissionAction } from "@/lib/auth/rbac";
import type { WorkspaceSnapshot } from "@/lib/data/repository";
import type { AuthSession } from "@/types/domain";

interface WorkspaceContextValue {
  session: AuthSession | null;
  snapshot: WorkspaceSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  can: (action: PermissionAction) => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
    if (!sessionRes.ok) {
      throw new Error("Failed to verify session.");
    }
    const sessionData = await sessionRes.json();
    if (!sessionData.authenticated) {
      return { session: null as AuthSession | null, snapshot: null as WorkspaceSnapshot | null };
    }

    const res = await fetch("/api/workspace", { cache: "no-store" });
    if (res.status === 401) {
      return { session: null as AuthSession | null, snapshot: null as WorkspaceSnapshot | null };
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || "Failed to load workspace.");
    }
    const data = await res.json();
    return {
      session: data.session as AuthSession,
      snapshot: data.snapshot as WorkspaceSnapshot,
    };
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWorkspace();
      setSession(result.session);
      setSnapshot(result.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace.");
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspace]);

  useEffect(() => {
    let active = true;
    fetchWorkspace()
      .then((result) => {
        if (!active) return;
        setSession(result.session);
        setSnapshot(result.snapshot);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load workspace.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchWorkspace]);

  const can = useCallback(
    (action: PermissionAction) => {
      if (!session) return false;
      return hasPermission(session.role, action);
    },
    [session]
  );

  return (
    <WorkspaceContext.Provider
      value={{ session, snapshot, loading, error, refresh, can }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return ctx;
}
