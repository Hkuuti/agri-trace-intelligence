# AgriTrace Intelligence User Guide

## Getting Started

1. Navigate to `/login`.
2. In **Local Sandbox Mode**, select any of the 6 role personas (e.g., *Super Administrator*, *Operations Manager*, *Field Officer*, *Cooperative Manager*, *Investor*, *Read-Only Analyst*) or register a new isolated organization tenant.
3. In **Supabase Mode**, sign in using your organization email and password.

## Core Workflows

### 1. Cooperative & Farmer Onboarding
- Open **Cooperatives** (`/cooperatives`) and click **Register Cooperative**.
- Open **Farmer Registry** (`/farmers`), register smallholder farmers, and link them to the cooperative. Click any farmer's name to open their full profile (`/farmers/[id]`).

### 2. Geospatial Farm Mapping & Boundary Digitization
- Open **Geospatial Mapping** (`/map`).
- Click **Add Farm Plot** to assign GPS coordinates to a farmer's plot.
- Click **Draw Boundary Polygon**, select the target farm, click vertices directly on the OpenStreetMap canvas, preview the live Turf.js hectare & perimeter calculation, and click **Save Boundary**.

### 3. Crop Intelligence & Production Tracking
- Log planting dates, crop varieties (Coffee, Cocoa, Cassava, Chilies, Maize, Tea, or custom crops), and expected yields in **Crop Intelligence** (`/crops`).
- Submit harvest records in **Agricultural Production** (`/production`) using `kg`, `metric_tons`, or `bags_60kg`—all records normalize to kilograms automatically.

### 4. Supply Chain Traceability & Public QR Verification
- Create a harvest batch in **Traceability** (`/traceability`) and append chronological custody events (`harvest_registration` through `delivery`).
- Click **QR Code** on any batch to download its QR image or open the restricted public provenance page (`/verify/[token]`).

### 5. Field Operations & Document Compliance
- Schedule visits, log GPS-tagged inspections, upload field photos, or queue offline visit drafts in **Field Operations** (`/field-ops`).
- Upload governance, registration, and harvest records in **Documents** (`/documents`) and approve or reject pending filings.

### 6. Investor Intelligence, Due Diligence & Reports
- Review aggregated network metrics and searchable opportunity profiles in **Investor Intelligence** (`/investor-intelligence`).
- Run 8-dimension data completeness audits in **Due Diligence** (`/due-diligence`).
- Preview and download **PDF** and **CSV** reports across 7 datasets in **Reports & Exports** (`/reports`).
