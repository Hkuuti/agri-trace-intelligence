"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Compass,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FolderLock,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  ShieldCheck,
  Sprout,
  Tractor,
  Users,
  X,
} from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast-provider";
import { useWorkspace } from "@/components/providers/workspace-context";
import { ROLE_LABELS } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hiddenForInvestor?: boolean;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Command",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/map", label: "Geospatial Mapping", icon: MapPin },
    ],
  },
  {
    label: "Supply Network",
    items: [
      { href: "/farmers", label: "Farmer Registry", icon: Users, hiddenForInvestor: true },
      { href: "/cooperatives", label: "Cooperatives", icon: Building2 },
      { href: "/crops", label: "Crop Intelligence", icon: Sprout },
      { href: "/production", label: "Production", icon: Tractor },
    ],
  },
  {
    label: "Verification & Ops",
    items: [
      { href: "/traceability", label: "Traceability", icon: QrCode },
      { href: "/field-ops", label: "Field Operations", icon: Compass, hiddenForInvestor: true },
      { href: "/documents", label: "Documents", icon: FolderLock },
    ],
  },
  {
    label: "Institutional",
    items: [
      { href: "/investor-intelligence", label: "Investor Intelligence", icon: BarChart3 },
      { href: "/due-diligence", label: "Due Diligence", icon: ClipboardCheck },
      { href: "/reports", label: "Reports & Exports", icon: FileSpreadsheet },
      { href: "/audit", label: "Security & Audit", icon: ShieldCheck },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, snapshot, refresh, can } = useWorkspace();
  const { notify } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [resetMode, setResetMode] = useState<"empty" | "synthetic_demo" | null>(null);
  const [resetting, setResetting] = useState(false);

  const unreadCount =
    snapshot?.notifications.filter((n) => !n.is_read).length ?? 0;

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleResetSandbox = async () => {
    if (!resetMode) return;
    setResetting(true);
    try {
      const res = await fetch("/api/sandbox/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: resetMode }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Unable to switch dataset mode.");
      }
      await refresh();
      notify({
        kind: "success",
        title:
          resetMode === "empty"
            ? "Empty Database Loaded"
            : "Synthetic Kenya & Rwanda Demo Loaded",
        description:
          resetMode === "empty"
            ? "All tables cleared to verify empty-state architecture."
            : "Restored synthetic demonstration cooperatives, farms, batches, and assessments.",
      });
      setResetMode(null);
    } catch (err) {
      notify({
        kind: "error",
        title: "Dataset switch failed",
        description: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setResetting(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#123C32] text-[#F7F9F7]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
          <AgriTraceLogo darkSurface />
        </Link>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1 text-white/70 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !(item.hiddenForInvestor && session?.role === "investor")
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9BC0B3]">
                {group.label}
              </div>
              <nav className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[#4E9B70]/25 text-white ring-1 ring-[#4E9B70]/50"
                          : "text-[#D4E2DC] hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-[#7ED0A0]" : "text-[#9BC0B3]"
                        )}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/10 p-3 text-xs">
        <div className="rounded-lg bg-[#0D2D25] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-white truncate">
              {session?.fullName ?? "Authenticated User"}
            </span>
            <span className="inline-flex h-2 w-2 rounded-full bg-[#4E9B70]" />
          </div>
          <div className="mt-0.5 text-[11px] text-[#9BC0B3]">
            {session ? ROLE_LABELS[session.role] : "Guest"}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#A8C6BB]">
            <Activity className="h-3 w-3 shrink-0 text-[#4E9B70]" />
            <span>
              {session?.mode === "supabase"
                ? "PostgreSQL + Supabase RLS"
                : "Local Persistent Sandbox"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="mt-2.5 w-full justify-start text-xs text-[#D4E2DC] hover:bg-white/10 hover:text-white px-2"
          >
            <LogOut className="h-3.5 w-3.5" />
            Switch Role / Sign Out
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9F7] text-[#142A36]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#DCE4DE] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#142A36]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DCE4DE] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#DCE4DE] p-2 text-[#142A36] hover:bg-[#E9EEEA] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-[#142A36]">
                  {session?.organizationName ?? "AgriTrace Intelligence Workspace"}
                </span>
                <Badge tone="synthetic" className="hidden sm:inline-flex">
                  Synthetic Demo Dataset
                </Badge>
              </div>
              <p className="hidden text-[11px] text-[#546974] sm:block">
                Independent agricultural intelligence demonstration — Kenya &amp; Rwanda cohorts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {session?.mode === "local_sandbox" && can("manage_organization") && (
              <div className="hidden md:flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setResetMode(
                      (snapshot?.cooperatives.length ?? 0) === 0
                        ? "synthetic_demo"
                        : "empty"
                    )
                  }
                >
                  <Database className="h-3.5 w-3.5 text-[#123C32]" />
                  {(snapshot?.cooperatives.length ?? 0) === 0
                    ? "Load Demo Dataset"
                    : "Test Empty State"}
                </Button>
              </div>
            )}

            <div className="relative">
              <button
                onClick={() => setShowNotifications((v) => !v)}
                className="relative rounded-lg border border-[#DCE4DE] bg-white p-2 text-[#142A36] hover:bg-[#E9EEEA] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4E9B70] px-1 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#DCE4DE] bg-white p-3 shadow-xl z-40">
                  <div className="flex items-center justify-between border-b border-[#E9EEEA] pb-2">
                    <span className="text-xs font-semibold text-[#142A36]">
                      Operational Alerts
                    </span>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-[11px] text-[#546974] hover:text-[#142A36]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                    {(snapshot?.notifications ?? []).length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#546974]">
                        No operational notifications.
                      </p>
                    ) : (
                      snapshot?.notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.link_href || "/dashboard"}
                          onClick={() => setShowNotifications(false)}
                          className="block rounded-lg border border-[#EEF3EF] p-2.5 hover:bg-[#F7F9F7]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#142A36]">
                              {n.title}
                            </span>
                            {!n.is_read && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#4E9B70]" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#546974]">
                            {n.message}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link href="/reports">
              <Button variant="primary" size="sm" className="hidden sm:inline-flex">
                <FileCheck2 className="h-3.5 w-3.5" />
                Export Reports
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>

      <ConfirmDialog
        open={resetMode !== null}
        onOpenChange={(open) => !open && setResetMode(null)}
        title={
          resetMode === "empty"
            ? "Switch to Empty Database?"
            : "Restore Synthetic Demonstration Dataset?"
        }
        description={
          resetMode === "empty"
            ? "This clears current sandbox records so you can inspect empty states and onboard cooperatives from scratch. You can restore the Kenya & Rwanda synthetic dataset at any time."
            : "This restores the synthetic Kenya and Rwanda cooperatives, farmers, farms, polygon boundaries, batches, and due diligence assessments."
        }
        confirmLabel={
          resetMode === "empty" ? "Load Empty State" : "Restore Synthetic Data"
        }
        busy={resetting}
        onConfirm={handleResetSandbox}
      />
    </div>
  );
}
