# AgriTrace Intelligence

**Agricultural Intelligence. Traceable Supply Chains. Investable Impact.**

An enterprise agricultural intelligence, geospatial farm management, supply chain traceability, and institutional due diligence platform designed for agricultural cooperatives, smallholder farmer networks, supply chain operators, and impact investors operating across Sub-Saharan Africa.

> **Independent Product Demonstration Notice:** AgriTrace Intelligence is an independently developed commercial software demonstration inspired by publicly described agricultural supply chain challenges. Demonstration records represent synthetic cooperative and farmer cohorts in Kenya and Rwanda (`is_synthetic = true`) and do not represent any real farmer network or third-party organization.

---

## 1. Product Overview

Agricultural cooperatives and smallholder networks across East and Sub-Saharan Africa frequently operate across fragmented spreadsheets, paper weighbridge receipts, and disconnected field logs. **AgriTrace Intelligence** consolidates field registration, geospatial boundary mapping, agronomic monitoring, batch traceability, document verification, and institutional readiness into a unified, role-governed web platform.

## 2. Problem Statement

Agricultural supply chain operators and institutional capital providers face four persistent operational gaps:
1. **Unverified Producer & Land Records**: Missing GPS coordinates, overlapping farm estimates, and inconsistent farmer registries make acreage and yield capacity difficult to substantiate.
2. **Broken Chain of Custody**: Harvest lots lose provenance between farm-gate collection, washing/processing facilities, and export consolidation.
3. **Opaque Data Readiness**: Institutional partners struggle to distinguish verified evidence from seasonal estimates or missing governance records.
4. **Data Privacy Tension**: Supply chain buyers and investors need aggregate verification proof without exposing sensitive farmer Personally Identifiable Information (PII).

## 3. Core Capabilities

- **Overview Dashboard (`/dashboard`)**: Real-time operational KPIs derived strictly from database records, including registered farmers, cooperatives, mapped hectares, production volume, traceable batches, verification coverage, documentation completeness, and interactive Recharts visualizations.
- **Farmer Registry (`/farmers` & `/farmers/[id]`)**: Full CRUD management with unique farmer IDs, regional/cooperative filtering, multi-column sorting, detailed individual farmer profiles, and CSV export.
- **Cooperative Management (`/cooperatives`)**: Cooperative onboarding, governance tracking, member targets, mapped land summaries, and aggregated harvest output.
- **Geospatial Farm Mapping (`/map`)**: Interactive Leaflet + OpenStreetMap interface with farm markers, cooperative hubs, GeoJSON boundary polygon rendering, click-to-draw polygon digitization, and Turf.js geodesic hectare & perimeter calculations.
- **Crop Intelligence (`/crops`)**: Tracks Coffee, Cocoa, Cassava, Chilies, Maize, Tea, and custom crops across planting dates, harvest schedules, cultivated acreage, expected vs. actual yields, and crop health conditions.
- **Agricultural Production (`/production`)**: Harvest delivery ledger with automatic unit normalization (`kg`, `metric_tons`, `bags_60kg`) and cooperative yield variance analytics.
- **Supply Chain Traceability (`/traceability` & `/verify/[token]`)**: Harvest batch creation, 7-stage chronological chain-of-custody events (`harvest_registration` through `delivery`), downloadable QR codes, and restricted public provenance pages that protect farmer PII and clearly label unverified entries.
- **Field Operations (`/field-ops`)**: Scheduled farmer visits, GPS-tagged compliance inspections, field photograph uploads, and offline-first local draft buffering with idempotent sync.
- **Document Management (`/documents`)**: Access-controlled document storage (`internal`, `cooperative`, `investor_authorized`, `public_restricted`), expiry tracking, and compliance review workflows.
- **Investor Intelligence (`/investor-intelligence`)**: Searchable institutional opportunity profiles explicitly separating **Verified Operational Facts**, **Seasonal Estimates**, and **Missing / Unverified Evidence**—without fabricating financial returns, valuations, or credit ratings.
- **Due Diligence (`/due-diligence`)**: Automated 8-dimension data completeness audits with transparent scoring methodology and gap breakdowns.
- **Reporting & Exports (`/reports`)**: Live preview and 1-click **PDF** and **CSV** exports across 7 datasets with generation timestamps and provenance metadata.
- **Security & Audit Trail (`/audit`)**: Organization membership governance and immutable operational audit logs.

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Lucide Icons |
| **Backend & Database** | Supabase (PostgreSQL, Authentication, Storage, Row Level Security) + Local Persistent Sandbox Fallback |
| **Geospatial** | Leaflet, OpenStreetMap tiles, `@turf/area`, `@turf/length`, `@turf/centroid` |
| **Data Visualization** | Recharts |
| **Validation** | Zod, React Hook Form |
| **Reporting & QR** | `jspdf`, `jspdf-autotable`, `qrcode` |
| **Testing** | Vitest, Playwright (headless browser verification) |

## 5. Architecture Overview

AgriTrace Intelligence separates presentation, domain math, validation, and data persistence cleanly:

- `src/app/` — Next.js App Router pages and REST route handlers (`/api/*`)
- `src/lib/domain/` — Pure KPI, unit conversion, and 8-dimension due diligence formulas
- `src/lib/geo/` — WGS84 GeoJSON polygon validation and geodesic measurement utilities
- `src/lib/auth/` — Server-side 7-role RBAC permission matrix and HMAC/Supabase session resolution
- `src/lib/data/` — Dual-mode repository supporting PostgreSQL/Supabase RLS and file-backed Local Sandbox Mode
- `supabase/migrations/` — 20-table normalized PostgreSQL schema, RLS policies, storage rules, and public QR RPC

See [docs/architecture.md](docs/architecture.md) and [docs/database-schema.md](docs/database-schema.md) for detailed diagrams.

## 6. Application Screenshots

### Overview Intelligence & Analytics
![Overview Dashboard](docs/screenshots/02-dashboard.png)

### Geospatial Farm Mapping & Polygon Boundaries
![Geospatial Farm Mapping](docs/screenshots/04-geospatial-map.png)

### Investor Intelligence (Verified Facts vs. Estimates vs. Evidence Gaps)
![Investor Intelligence](docs/screenshots/06-investor-intelligence.png)

### Due Diligence & Farmer Registry
![Due Diligence](docs/screenshots/07-due-diligence.png)

![Farmer Registry](docs/screenshots/03-farmers.png)

### Responsive Mobile Layout
![Mobile Dashboard](docs/screenshots/08-mobile-dashboard.png)

## 7. Installation Instructions

```bash
git clone https://github.com/Hkuuti/agri-trace-intelligence.git
cd agri-trace-intelligence
npm install
```

## 8. Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional* | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional* | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Never expose to browser or `NEXT_PUBLIC_*` |
| `AGRITRACE_SESSION_SECRET` | Optional | Random 64-char hex secret for Local Sandbox cookies |
| `NEXT_PUBLIC_APP_URL` | Recommended | Base URL used in generated QR verification links |

*\*When Supabase variables are left unset, AgriTrace Intelligence automatically runs in **Local Sandbox Mode**, persisting all mutations to `.agritrace-data/db.json` with synthetic Kenya & Rwanda demonstration data and an empty-state toggle.*

## 9. Database Setup (Supabase / PostgreSQL)

1. Execute the migrations in `supabase/migrations/` in order:
   - `0001_initial_schema.sql` (20 tables, constraints, indexes)
   - `0002_rls_policies.sql` (multi-tenant RLS policies & RBAC helper functions)
   - `0003_storage_and_triggers.sql` (timestamp triggers, private storage bucket, restricted QR RPC)
2. Optionally load `supabase/seed.sql` for synthetic Kenya & Rwanda demonstration cooperatives, farmers, farms, and harvest batches.

## 10. Development Commands

```bash
npm run dev        # Start Next.js development server
npm run lint       # Run ESLint across src/ and tests/
npm run typecheck  # Run TypeScript strict typecheck (tsc --noEmit)
npm run build      # Create production build
npm run start      # Run production server
```

## 11. Testing Instructions

```bash
npm run test:run   # Execute Vitest unit & 13-step E2E workflow suite
```

Test suites in `tests/` cover:
- `tests/rbac-and-validation.test.ts` — 7-role RBAC enforcement, PII masking, HMAC session integrity, and Zod validation.
- `tests/geo-and-calculations.test.ts` — Turf.js geodesic polygon math, production unit normalization, and 8-dimension due diligence logic.
- `tests/e2e-workflow.test.ts` — Full 13-step end-to-end operational workflow from cooperative creation through investor aggregation, due diligence, QR verification, and PDF/CSV export.

## 12. Deployment Instructions

See [docs/deployment.md](docs/deployment.md) for step-by-step Vercel + Supabase production setup instructions.

## 13. Security Considerations

- **Multi-Tenant Isolation**: Every domain table scopes records by `organization_id` with PostgreSQL Row Level Security.
- **Server-Side RBAC**: All API route handlers enforce `requireSession()` and `assertPermission()` on the server.
- **Farmer PII Protection**: Investor accounts are blocked from reading individual farmer rows and internal ID documents.
- **Restricted Public QR Pages**: `/verify/[token]` exposes only sanitized batch and cooperative summary fields and explicitly flags unverified or synthetic data.

See [docs/security.md](docs/security.md) for the complete security matrix.

## 14. Current Limitations

- **Satellite / NDVI Imagery**: Base mapping uses OpenStreetMap layers without commercial satellite imagery or automated remote-sensing NDVI feeds.
- **Offline Sync Scope**: Field Operations supports local browser queue buffering (`localStorage`) with idempotency IDs rather than full background IndexedDB + Service Worker conflict resolution for large binary photo queues.
- **External Integrations**: No live mobile money payout rails, ERP webhooks, or third-party certification body APIs are connected.

## 15. Future Development Opportunities

- Dedicated Progressive Web App (PWA) / React Native field client backed by IndexedDB/SQLite sync endpoints.
- PostGIS native spatial queries (`ST_Intersects` / EUDR deforestation polygon overlap checks).
- Automated multi-language localization (Swahili, Kinyarwanda, French, English) for field officers and cooperative managers.
- Cryptographically signed verifiable credentials for audited certification transfers.

## License

Released under the [MIT License](LICENSE).
