# Changelog

All notable changes to **AgriTrace Intelligence** are documented in this file.

## [1.0.0] - 2026-12-29

### Added
- **Core Platform & Design System**: Next.js App Router + React 19 + TypeScript + Tailwind CSS v4 with Deep Forest Green (`#123C32`), Dark Navy (`#142A36`), Off-white (`#F7F9F7`), and Accent Green (`#4E9B70`) design tokens, custom SVG logo, and responsive workspace shell.
- **Database & Security**: 20-entity normalized PostgreSQL schema (`supabase/migrations/0001_initial_schema.sql`), multi-tenant Row Level Security policies (`0002_rls_policies.sql`), private Storage bucket rules, and restricted public QR RPC (`0003_storage_and_triggers.sql`).
- **Dual Runtime Persistence**: Full Supabase PostgreSQL/Auth/Storage integration alongside a persistent Local Sandbox Mode (`src/lib/data/local-store.ts`) with HMAC-signed session cookies and synthetic Kenya & Rwanda demonstration cohorts.
- **12 Core Application Modules**:
  - Overview Dashboard with database-derived KPIs and Recharts analytics
  - Farmer Registry (CRUD, search, filter, sort, profile pages, CSV export)
  - Cooperative Management
  - Geospatial Farm Mapping (Leaflet + OpenStreetMap, polygon digitization, Turf.js area/perimeter calculation)
  - Crop Intelligence (Coffee, Cocoa, Cassava, Chilies, Maize, Tea, and custom crops)
  - Agricultural Production (kg, metric tons, 60kg bags normalization + expected vs. actual variance)
  - Supply Chain Traceability (7-stage event timeline + QR code generation + restricted `/verify/[token]` public route)
  - Field Operations (visits, inspections, GPS capture, photo upload, offline-first sync queue)
  - Document Management (upload, access levels, expiry tracking, review approval workflow)
  - Investor Intelligence (verified vs. estimated vs. missing evidence separation, PII protection)
  - Due Diligence (8-dimension transparent readiness scoring)
  - Reporting & Exports (PDF via jsPDF/AutoTable and CSV exports across 7 datasets with provenance)
- **Automated Test Suite**: Vitest unit and 13-step end-to-end workflow tests (`tests/`).
