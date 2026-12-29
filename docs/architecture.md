# Architecture Overview

## System Architecture

AgriTrace Intelligence is structured as a modular, full-stack Next.js (App Router) application backed by PostgreSQL, Supabase Authentication, and Supabase Storage—with a deterministic file-backed Local Sandbox Mode when external Supabase credentials are omitted.

```mermaid
flowchart LR
    UI["Next.js App Router UI<br/>(React 19 + Tailwind + Leaflet + Recharts)"] --> API["Next.js Route Handlers<br/>(/api/* + Zod Validation + RBAC)"]
    API --> REPO["Domain & Repository Layer<br/>(src/lib/data/repository.ts)"]
    REPO -->|Supabase Configured| SB["Supabase Platform<br/>(PostgreSQL + RLS + Auth + Storage)"]
    REPO -->|Sandbox Fallback| LOCAL["Local Persistent Store<br/>(.agritrace-data/db.json + HMAC Cookie)"]
    PUB["Public QR Route (/verify/[token])"] --> RPC["Sanitized Public Projection<br/>(get_public_batch_verification)"]
    SB --> RPC
    LOCAL --> RPC
```

## Directory Layout

- `src/app/` — Public landing page, `/login`, restricted `/verify/[token]`, API routes under `src/app/api/`, and authenticated workspace modules under `src/app/(workspace)/`.
- `src/components/` — Reusable UI primitives (`ui/`), custom SVG brand assets (`brand/`), workspace shell (`layout/`), Leaflet map component (`maps/`), and client state context (`providers/`).
- `src/lib/auth/` — Role-based permission matrix (`rbac.ts`) and session/cookie management (`session.ts`).
- `src/lib/data/` — Repository abstraction (`repository.ts`), local persistent store (`local-store.ts`), and synthetic Kenya & Rwanda demonstration data (`synthetic-seed.ts`).
- `src/lib/domain/` — Pure business calculations for KPIs, unit normalization, and 8-dimension due diligence readiness (`calculations.ts`).
- `src/lib/geo/` — WGS84 GeoJSON polygon validation and geodesic area/perimeter/centroid computation using Turf.js (`polygon-utils.ts`).
- `src/lib/reports/` — Server-side PDF (`jspdf` + `jspdf-autotable`), CSV, and QR code generators (`exporter.ts`, `qr.ts`).
- `src/lib/validation/` — Zod schemas for all API inputs (`schemas.ts`).
- `supabase/migrations/` — Normalized SQL DDL, RLS policies, triggers, storage rules, and public verification RPC.

## Key Architectural Decisions

1. **Separation of Business Logic and Presentation**: Geospatial math, unit conversions, RBAC permissions, and due diligence formulas live in pure TypeScript modules (`src/lib/`), making them independently testable without browser rendering.
2. **Defense-in-Depth Authorization**: Every API route enforces `requireSession()` and `assertPermission()` on the server before reaching either Supabase (which independently enforces PostgreSQL RLS) or the local store.
3. **Offline-First Field Operations Readiness**: `field_visits`, `inspections`, and `traceability_events` include `offline_sync_id` and `sync_status` metadata, and the Field Operations module buffers offline drafts in browser storage with idempotent batch synchronization.
4. **Strict Data Provenance**: Investor Intelligence and Due Diligence views explicitly distinguish verified records, seasonal estimates, and missing documentation without fabricating credit ratings or financial returns.
