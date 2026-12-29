import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Globe2,
  Layers,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Button } from "@/components/ui/button";
import { Terrain3DShowcase } from "@/components/visuals/terrain-3d-showcase";

const CAPABILITIES = [
  {
    icon: Building2,
    tag: "Registry & Governance",
    title: "Cooperative & Farmer Networks",
    description:
      "Structured smallholder registries, cooperative society profiles, verification coverage tracking, and regional disaggregation.",
  },
  {
    icon: MapPin,
    tag: "WGS84 Spatial Engine",
    title: "Geospatial Farm Boundaries",
    description:
      "Interactive OpenStreetMap & Leaflet mapping with click-to-draw GeoJSON polygon digitization and Turf.js geodesic hectare calculation.",
  },
  {
    icon: QrCode,
    tag: "Chain of Custody",
    title: "Batch Traceability & QR",
    description:
      "Chronological harvest-to-delivery custody events with restricted public verification pages that mask private farmer PII.",
  },
  {
    icon: Sprout,
    tag: "Agronomic Telemetry",
    title: "Crop & Yield Intelligence",
    description:
      "Track coffee, cocoa, cassava, chilies, maize, tea, and custom crops with multi-unit normalization and seasonal yield variance.",
  },
  {
    icon: ClipboardCheck,
    tag: "Evidence Readiness",
    title: "Transparent Due Diligence",
    description:
      "8-dimension data completeness scoring showing verified facts, estimates, and missing evidence without fabricated credit ratings.",
  },
  {
    icon: FileSpreadsheet,
    tag: "Audit-Grade Exports",
    title: "PDF & CSV Reporting",
    description:
      "Generate executive PDF briefings and structured CSV exports directly from database records with provenance timestamps.",
  },
];

const PIPELINE_STEPS = [
  "Cooperative Onboarding",
  "Farmer Registration",
  "Polygon Mapping",
  "Production & Batches",
  "Evidence Review",
  "Due Diligence & Export",
];

export default function HomePage() {
  return (
    <div className="bg-canvas-ambient min-h-screen text-[#142A36]">
      {/* Sticky Frosted Header */}
      <header className="sticky top-0 z-40 border-b border-[#DCE4DE]/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <AgriTraceLogo />
          <nav className="hidden items-center gap-7 text-xs font-medium text-[#455A64] md:flex">
            <a href="#capabilities" className="transition-colors hover:text-[#123C32]">
              Capabilities
            </a>
            <a href="#architecture" className="transition-colors hover:text-[#123C32]">
              Architecture
            </a>
            <Link
              href="/verify/SYN-QR-NYERI-COFFEE-001"
              className="transition-colors hover:text-[#123C32]"
            >
              Public QR Provenance
            </Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="hidden sm:inline-flex">
              <Button variant="outline" size="sm">
                Role Demo
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="primary" size="sm">
                Open Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Executive 3D Hero Section */}
      <section className="bg-forest-banner relative overflow-hidden border-b border-[#123C32]/30 text-[#F7F9F7]">
        <div className="pointer-events-none absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-[#4E9B70]/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4E9B70]/45 bg-[#4E9B70]/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#A2E6BF] shadow-[0_6px_18px_-6px_rgba(78,155,112,0.45)]">
              <Globe2 className="h-3.5 w-3.5" />
              Sub-Saharan Africa 3D Spatial Intelligence
            </div>
            <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.06]">
              Agricultural Intelligence.{" "}
              <span className="bg-gradient-to-r from-[#8CE0B0] to-[#4E9B70] bg-clip-text text-transparent">
                Traceable Supply Chains.
              </span>{" "}
              Investable Impact.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C9D8D2]">
              Unify smallholder farmer registries, cooperative governance, WGS84 polygon mapping,
              batch-level chain of custody, and transparent 8-dimension due diligence in one
              role-governed 3D spatial platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login">
                <Button variant="accent" size="lg">
                  Launch Enterprise Workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/verify/SYN-QR-NYERI-COFFEE-001">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/25 border-b-white/35 bg-white/10 text-white hover:bg-white/20 hover:border-white/40"
                >
                  <QrCode className="h-4 w-4" />
                  Inspect QR Provenance
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-6 text-xs text-[#A8C5BA]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#7ED0A0]" />
                20-Table PostgreSQL + RLS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#7ED0A0]" />
                7-Role RBAC &amp; PII Isolation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#7ED0A0]" />
                Synthetic Kenya &amp; Rwanda Demo
              </span>
            </div>
          </div>

          {/* Interactive 3D Isometric Spatial Diorama */}
          <div className="lg:col-span-6">
            <Terrain3DShowcase />
          </div>
        </div>
      </section>

      {/* End-to-End Operational Strip */}
      <section className="border-b border-[#DCE4DE] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#546974]">
              End-to-End Operational Workflow
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {PIPELINE_STEPS.map((step, i) => (
                <div key={step} className="inline-flex items-center gap-2 text-xs">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-b from-[#174A3E] to-[#123C32] font-mono text-[10px] font-semibold text-white shadow-xs">
                    {i + 1}
                  </span>
                  <span className="font-medium text-[#142A36]">{step}</span>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <span className="hidden text-[#A7B8AE] sm:inline">/</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Volumetric 3D Capabilities Bento Grid */}
      <section id="capabilities" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#4E9B70]">
            Platform Capabilities
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#142A36] sm:text-3xl">
            Built for Operational Rigor and Institutional Transparency
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#546974]">
            Every KPI, boundary polygon, batch event, and due diligence score derives directly from
            normalized database records with strict separation between verified facts, seasonal
            estimates, and missing documentation.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="surface-card surface-card-interactive relative overflow-hidden rounded-2xl p-6"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#123C32] via-[#4E9B70] to-transparent opacity-80" />
                <div className="flex items-center justify-between">
                  <div className="icon-cube-3d flex h-11 w-11 items-center justify-center rounded-xl text-[#123C32]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-[#DCE4DE] bg-[#F7F9F7] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#455A64]">
                    {cap.tag}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-[15px] font-semibold text-[#142A36]">
                  {cap.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#546974]">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security & Architecture Callout */}
      <section id="architecture" className="border-t border-[#DCE4DE] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <h3 className="font-display text-lg font-semibold text-[#142A36]">
              Database-Backed Multi-Tenant Authorization &amp; Investor PII Protection
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#546974]">
              Enforces PostgreSQL Row Level Security across 20 normalized tables, masks private
              farmer records from investor views, and restricts public QR routes to sanitized
              supply-chain provenance summaries.
            </p>
          </div>
          <Link href="/login">
            <Button variant="primary" size="lg">
              Evaluate Role Personas
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#DCE4DE] bg-[#F2F6F3]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#546974] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <strong className="text-[#142A36]">AgriTrace Intelligence</strong> — Independent
            Agricultural Intelligence &amp; Supply Chain Management Software.
          </div>
          <div>
            Demonstration records are strictly synthetic and do not represent any real farmer network.
          </div>
        </div>
      </footer>
    </div>
  );
}
