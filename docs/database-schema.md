# Database Schema

AgriTrace Intelligence uses a normalized 20-table PostgreSQL schema defined in [0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql).

## Entity-Relationship Diagram

```mermaid
erDiagram
    organizations ||--o{ organization_members : contains
    profiles ||--o{ organization_members : holds
    countries ||--o{ regions : divides
    organizations ||--o{ cooperatives : owns
    countries ||--o{ cooperatives : locates
    cooperatives ||--o{ farmers : groups
    farmers ||--o{ farms : operates
    farms ||--o| farm_boundaries : encloses
    farms ||--o{ crops : cultivates
    farms ||--o{ production_records : yields
    cooperatives ||--o{ harvest_batches : aggregates
    harvest_batches ||--o{ traceability_events : tracks
    farms ||--o{ field_visits : schedules
    field_visits ||--o{ inspections : produces
    organizations ||--o{ documents : stores
    cooperatives ||--o{ investment_opportunities : publishes
    cooperatives ||--o{ due_diligence_assessments : evaluates
    organizations ||--o{ notifications : alerts
    organizations ||--o{ audit_logs : records
```

## Core Entities (20 Tables)

| Table | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `profiles` | Extends `auth.users` with user metadata | `email` unique, FK to `organizations` |
| `organizations` | Multi-tenant isolation boundary | `slug` unique, `org_type` check |
| `organization_members` | Maps users to orgs with RBAC roles | `unique(organization_id, profile_id)` |
| `countries` | Country reference catalog | `code` & `name` unique |
| `regions` | Administrative regions within countries | `unique(country_id, name)` |
| `cooperatives` | Agricultural cooperative societies | `unique(organization_id, registration_number)` |
| `farmers` | Smallholder farmer registry | `unique(organization_id, farmer_code)` |
| `farms` | GPS-located agricultural plots | `latitude`/`longitude` bounds check |
| `farm_boundaries` | GeoJSON Polygon geometries + turf metrics | `unique(farm_id)`, GeoJSON type check |
| `crops` | Crop cycles, planting/harvest dates, yields | `cultivated_area_ha > 0` |
| `production_records` | Harvest deliveries normalized to kg | `unit in ('kg', 'metric_tons', 'bags_60kg')` |
| `harvest_batches` | Traceable supply chain lots + QR token | `qr_token` unique, `unique(organization_id, batch_code)` |
| `traceability_events` | 7-stage chain-of-custody timeline | Indexed by `(batch_id, event_timestamp)` |
| `field_visits` | Officer visits with offline sync metadata | `sync_status` check |
| `inspections` | Compliance checklists, GPS, photo IDs | `overall_status` check |
| `documents` | Evidence metadata + Storage paths | `access_level`, `review_status`, `expiry_date` |
| `investment_opportunities` | Institutional opportunity summaries | Scoped to `organization_id` & `cooperative_id` |
| `due_diligence_assessments` | 8-dimension completeness audits | Scores constrained `0..100` |
| `notifications` | Operational & document expiry alerts | Indexed by `(organization_id, recipient_profile_id)` |
| `audit_logs` | Immutable operational event trail | Indexed by `(organization_id, created_at desc)` |
