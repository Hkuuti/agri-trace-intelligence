# Security & Access Control Architecture

## Multi-Tenant Isolation & Row Level Security (RLS)

All 20 PostgreSQL tables enable Row Level Security in [0002_rls_policies.sql](../supabase/migrations/0002_rls_policies.sql). Access is governed by helper functions:
- `public.auth_is_org_member(p_org_id)` — Confirms active membership in the target organization.
- `public.auth_org_role(p_org_id)` — Resolves the user's assigned role in that organization.
- `public.auth_has_org_role(p_org_id, p_roles)` — Enforces fine-grained write/review permissions at the database layer.

## Role-Based Authorization Matrix

| Role | Operational Writes | Farmer PII | Documents Scope | Due Diligence | Org Admin / Audit |
| --- | --- | --- | --- | --- | --- |
| `super_admin` | Full | Full | All + Delete | Run & View | Full |
| `org_admin` | Full | Full | All + Delete | Run & View | Full |
| `operations_manager` | Full | Full | All + Review | Run & View | View Audit |
| `field_officer` | Farmers, Farms, Crops, Field Ops, Traceability | Full | Upload Internal/Coop | — | — |
| `cooperative_manager` | Farmers, Farms, Crops, Production, Traceability | Full | Upload Internal/Coop | View | — |
| `investor` | Read-only | **Blocked** | `investor_authorized` & `public_restricted` only | View | — |
| `read_only_analyst` | Read-only | View | View | View | View Audit |

## Private PII & Public QR Verification Safeguards

1. **Investor PII Isolation**: Both PostgreSQL RLS (`farmers_select_authorized`) and the application repository layer (`src/lib/data/repository.ts`) block `investor` accounts from querying individual farmer rows or `internal` farmer ID documents.
2. **Restricted Public QR Route (`/verify/[token]`)**: Only batches with `public_summary_enabled = true` are returned via `get_public_batch_verification(p_qr_token)`. Farmer names, phone numbers, and exact farm coordinates are omitted, and unverified batches display an explicit warning that logs are self-reported.
3. **Credential Hygiene**: `SUPABASE_SERVICE_ROLE_KEY` is never referenced in browser bundles or `NEXT_PUBLIC_*` variables. Local Sandbox session cookies are signed using HMAC-SHA256 with `httpOnly` and `sameSite=lax`.
4. **Storage Isolation**: Supabase Storage bucket `agritrace-documents` is private (`public = false`) and enforces organization-prefixed path RLS (`{organization_id}/{entity_type}/{filename}`).
