"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  ClipboardCheck,
  Command,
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
  Search,
  ShieldCheck,
  Sprout,
  Tractor,
  Users,
  X,
} from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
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

function getCurrentPageLabel(pathname: string) {
  for (const group of NAV_GROUPS) {
    const found = group.items.find(
      (i) => pathname === i.href || pathname.startsWith(`${i.href}/`)
    );
    if (found) return { group: group.label, label: found.label };
  }
  return { group: "Workspace", label: "Overview" };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, snapshot, refresh, can } = useWorkspace();
  const { notify } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [activeResultIdx, setActiveResultIdx] = useState(0);
  const [resetMode, setResetMode] = useState<"empty" | "synthetic_demo" | null>(null);
  const [resetting, setResetting] = useState(false);

  const unreadCount =
    snapshot?.notifications.filter((n) => !n.is_read).length ?? 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentPageLabel = getCurrentPageLabel(pathname);

  const buildCommandResults = () => {
    const q = commandQuery.trim().toLowerCase();
    const navMatches = NAV_GROUPS.flatMap((g) => g.items)
      .filter((item) => !(item.hiddenForInvestor && session?.role === "investor"))
      .filter((item) => !q || item.label.toLowerCase().includes(q))
      .map((item) => ({
        id: item.href,
        title: item.label,
        subtitle: "Workspace Module",
        href: item.href,
      }));

    if (!snapshot || !q) return navMatches.slice(0, 8);

    const farmerMatches = snapshot.farmers
      .filter(
        (f) =>
          f.full_name.toLowerCase().includes(q) ||
          f.farmer_code.toLowerCase().includes(q) ||
          f.district.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((f) => ({
        id: f.id,
        title: f.full_name,
        subtitle: `Farmer • ${f.farmer_code} • ${f.district}`,
        href: `/farmers/${f.id}`,
      }));

    const batchMatches = snapshot.batches
      .filter(
        (b) =>
          b.batch_code.toLowerCase().includes(q) ||
          b.crop_type.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((b) => ({
        id: b.id,
        title: b.batch_code,
        subtitle: `Batch • ${b.crop_type} • ${b.current_status.replaceAll("_", " ")}`,
        href: `/traceability`,
      }));

    return [...navMatches, ...farmerMatches, ...batchMatches].slice(0, 10);
  };

  const commandResults = buildCommandResults();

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
    <div className="flex h-full flex-col bg-gradient-to-b from-[#123C32] via-[#0E2F27] to-[#142A36] text-[#F7F9F7]">
      <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
        <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
          <AgriTraceLogo darkSurface />
        </Link>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Command Search */}
      <div className="px-3 pt-3.5">
        <button
          type="button"
          onClick={() => {
            setActiveResultIdx(0);
            setCommandOpen(true);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.06] px-3 py-2 text-xs text-[#CBE0D7] shadow-inner transition-all hover:border-[#4E9B70]/60 hover:bg-white/10 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#7ED0A0]" />
            Command jump...
          </span>
          <kbd className="inline-flex items-center gap-0.5 rounded-md border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-[#9BC0B3]">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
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
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#84AE9E]">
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
                        "group relative flex items-center justify-between rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all duration-150",
                        active
                          ? "bg-gradient-to-r from-[#4E9B70]/35 via-[#4E9B70]/20 to-transparent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ring-1 ring-[#4E9B70]/50"
                          : "text-[#CFE0D9] hover:bg-white/[0.07] hover:text-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            active
                              ? "text-[#8CE0B0]"
                              : "text-[#8FB7A8] group-hover:text-[#7ED0A0]"
                          )}
                        />
                        <span>{item.label}</span>
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#7ED0A0] shadow-[0_0_10px_#4E9B70]" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/[0.08] p-3 text-xs">
        <div className="rounded-xl border border-white/12 bg-black/30 p-3 shadow-inner">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-white">
              {session?.fullName ?? "Authenticated User"}
            </span>
            <span className="inline-flex h-2 w-2 rounded-full bg-[#4E9B70] shadow-[0_0_8px_#4E9B70]" />
          </div>
          <div className="mt-0.5 text-[11px] font-medium text-[#8FB7A8]">
            {session ? ROLE_LABELS[session.role] : "Guest"}
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2 py-1.5 text-[10px] text-[#B5D0C6]">
            <Activity className="h-3 w-3 shrink-0 text-[#4E9B70]" />
            <span className="truncate">
              {session?.mode === "supabase"
                ? "PostgreSQL + Supabase RLS"
                : "Local Persistent Sandbox"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="mt-2.5 w-full justify-start rounded-lg px-2 text-xs text-[#D4E2DC] hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Switch Role / Sign Out
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-canvas-ambient flex min-h-screen text-[#142A36]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[264px] shrink-0 border-r border-[#123C32]/15 shadow-[4px_0_24px_-16px_rgba(18,60,50,0.2)] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#142A36]/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[264px] max-w-[85vw]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DCE4DE]/80 bg-white/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-[#DCE4DE] bg-white p-2 text-[#142A36] hover:bg-[#E9EEEA] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#5E7682]">
                <span>{currentPageLabel.group}</span>
                <ChevronRight className="h-3 w-3" />
                <span className="font-semibold text-[#123C32]">{currentPageLabel.label}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="truncate text-xs font-semibold text-[#142A36] sm:text-[13px]">
                  {session?.organizationName ?? "AgriTrace Intelligence Workspace"}
                </span>
                <Badge tone="synthetic" className="hidden md:inline-flex">
                  Synthetic Demo
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveResultIdx(0);
                setCommandOpen(true);
              }}
              className="hidden items-center gap-2 rounded-xl border border-[#D2DDD5] bg-[#FAFBF9] px-3 py-1.5 text-xs text-[#546974] transition-colors hover:border-[#4E9B70] hover:bg-white hover:text-[#142A36] xl:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#4E9B70]" />
              <span>Search network...</span>
              <kbd className="rounded bg-[#E9EEEA] px-1.5 py-0.5 font-mono text-[10px] text-[#142A36]">
                ⌘K
              </kbd>
            </button>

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
                className="relative rounded-xl border border-[#D2DDD5] bg-white p-2 text-[#142A36] shadow-2xs transition-colors hover:bg-[#F1F5F2] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4E9B70] px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-[#D4DFD7] bg-white p-3.5 shadow-[0_18px_48px_-12px_rgba(20,42,54,0.25)]">
                  <div className="flex items-center justify-between border-b border-[#EDF2EE] pb-2.5">
                    <span className="font-display text-xs font-semibold text-[#142A36]">
                      Operational Alerts
                    </span>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-[11px] font-medium text-[#546974] hover:text-[#142A36] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2.5 max-h-72 space-y-2 overflow-y-auto">
                    {(snapshot?.notifications ?? []).length === 0 ? (
                      <p className="py-5 text-center text-xs text-[#546974]">
                        No operational notifications.
                      </p>
                    ) : (
                      snapshot?.notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.link_href || "/dashboard"}
                          onClick={() => setShowNotifications(false)}
                          className="block rounded-xl border border-[#EDF2EE] bg-[#FAFBF9] p-2.5 transition-colors hover:border-[#4E9B70]/40 hover:bg-white"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#142A36]">
                              {n.title}
                            </span>
                            {!n.is_read && (
                              <span className="h-2 w-2 rounded-full bg-[#4E9B70]" />
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#546974]">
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

        <main className="animate-fade-up flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Command Palette Modal with Keyboard Arrow Navigation */}
      <Modal
        open={commandOpen}
        onOpenChange={setCommandOpen}
        title="Quick Workspace Navigation"
        description="Use ↑ / ↓ and Enter to jump to any module, farmer profile, or harvest batch."
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#788C96]" />
            <input
              autoFocus
              value={commandQuery}
              onChange={(e) => {
                setCommandQuery(e.target.value);
                setActiveResultIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveResultIdx((i) => Math.min(i + 1, Math.max(commandResults.length - 1, 0)));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveResultIdx((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter" && commandResults[activeResultIdx]) {
                  e.preventDefault();
                  const chosen = commandResults[activeResultIdx];
                  setCommandOpen(false);
                  setCommandQuery("");
                  router.push(chosen.href);
                }
              }}
              placeholder="Search modules, farmer codes, districts, or batch IDs..."
              className="h-10 w-full rounded-xl border border-[#CFDAD2] bg-[#FAFBF9] pl-10 pr-3 text-sm text-[#142A36] focus:border-[#123C32] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {commandResults.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#546974]">
                No matching modules or records found.
              </p>
            ) : (
              commandResults.map((res, idx) => (
                <button
                  key={`${res.id}-${res.href}`}
                  type="button"
                  onMouseEnter={() => setActiveResultIdx(idx)}
                  onClick={() => {
                    setCommandOpen(false);
                    setCommandQuery("");
                    router.push(res.href);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer",
                    idx === activeResultIdx
                      ? "bg-[#E8F6EE] ring-1 ring-[#4E9B70]/40"
                      : "hover:bg-[#E9EEEA]/70"
                  )}
                >
                  <div>
                    <div className="text-xs font-semibold text-[#142A36]">{res.title}</div>
                    <div className="text-[11px] text-[#546974]">{res.subtitle}</div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-[#788C96]" />
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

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
