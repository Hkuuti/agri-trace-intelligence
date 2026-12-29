import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  MapPin,
  QrCode,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { AgriTraceLogo } from "@/components/brand/agritrace-logo";
import { Button } from "@/components/ui/button";

const CAPABILITIES = [
  {
    icon: Building2,
    title: "Cooperative & Farmer Networks",
    description:
      "Structured smallholder farmer registries, cooperative governance profiles, and verification coverage tracking across regions.",
  },
  {
    icon: MapPin,
    title: "Geospatial Farm Boundaries",
    description:
      "Interactive OpenStreetMap & Leaflet mapping with WGS84 GeoJSON polygon digitization, geodesic hectare calculation, and perimeter metrics.",
  },
  {
    icon: QrCode,
    title: "Chain-of-Custody Traceability",
    description:
      "Chronological harvest-to-delivery batch events paired with QR verification pages that protect farmer PII and separate verified vs. unverified evidence.",
  },
  {
    icon: Sprout,
    title: "Crop & Production Intelligence",
    description:
      "Track coffee, cocoa, cassava, chilies, maize, tea, and custom crops with expected versus actual yield analysis across seasons.",
  },
  {
    icon: ClipboardCheck,
    title: "Transparent Due Diligence",
    description:
      "8-dimension data readiness assessments showing completed, unverified, and missing evidence without fabricated credit ratings.",
  },
  {
    icon: ShieldCheck,
    title: "Institutional Controls & Exports",
    description:
      "Role-based access control, PostgreSQL Row Level Security, immutable audit trails, and PDF/CSV provenance reports.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#142A36]">
      <header className="border-b border-[#DCE4DE] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <AgriTraceLogo />
          <div className="flex items-center gap-3">
            <Link
              href="/verify/SYN-QR-NYERI-COFFEE-001"
              className="hidden text-xs font-medium text-[#546974] hover:text-[#123C32] sm:inline"
            >
              Sample QR Verification
            </Link>
            <Link href="/login">
              <Button variant="primary" size="md">
                Open Platform
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="border-b border-[#DCE4DE] bg-gradient-to-b from-[#123C32] to-[#142A36] text-[#F7F9F7]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4E9B70]/40 bg-[#4E9B70]/15 px-3 py-1 text-xs font-medium text-[#AEE3C5]">
              Agricultural Intelligence &amp; Supply Chain Infrastructure
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.12]">
              Agricultural Intelligence. Traceable Supply Chains. Investable Impact.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#C9D8D2] sm:text-lg">
              AgriTrace Intelligence unifies smallholder farmer registration, cooperative governance,
              geospatial boundary mapping, batch traceability, and institutional due diligence for
              agricultural operations across Sub-Saharan Africa.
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
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                >
                  <QrCode className="h-4 w-4" />
                  Inspect Public QR Provenance
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-xs text-[#9BB6AC]">
              Independent product demonstration featuring synthetic Kenya and Rwanda cooperative cohorts.
              No private farmer records are exposed publicly.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-[#142A36] sm:text-2xl">
            Built for Operational Rigor and Institutional Transparency
          </h2>
          <p className="mt-2 text-sm text-[#546974]">
            Every metric, boundary polygon, batch event, and due diligence score derives directly
            from structured database records with strict separation between verified facts, estimates,
            and missing documentation.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-xl border border-[#DCE4DE] bg-white p-6 shadow-[0_1px_2px_rgba(20,42,54,0.04)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E9EEEA] text-[#123C32]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#142A36]">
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

      <footer className="border-t border-[#DCE4DE] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#546974] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <strong className="text-[#142A36]">AgriTrace Intelligence</strong> — Independent
            Agricultural Intelligence &amp; Supply Chain Management Software.
          </div>
          <div>
            Demonstration data is strictly synthetic and does not represent any real farmer network.
          </div>
        </div>
      </footer>
    </div>
  );
}
