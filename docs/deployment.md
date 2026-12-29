# Deployment Guide

AgriTrace Intelligence is designed for zero-friction deployment on **Vercel** (Next.js frontend & API routes) and **Supabase** (PostgreSQL database, Authentication, and private Storage).

## 1. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL migration files in order via the Supabase SQL Editor (or `supabase db push`):
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_policies.sql`
   3. `supabase/migrations/0003_storage_and_triggers.sql`
3. *(Optional)* Load the synthetic Kenya & Rwanda demonstration dataset by running `supabase/seed.sql`.
4. Create users in **Supabase Authentication -> Users**, then link them to an organization in `public.organization_members` with their assigned role (`org_admin`, `operations_manager`, `field_officer`, `investor`, etc.).
5. Confirm the private storage bucket `agritrace-documents` exists (created automatically by `0003_storage_and_triggers.sql`).

## 2. Vercel Deployment

1. Import the `agri-trace-intelligence` GitHub repository into Vercel.
2. Configure the following Environment Variables in **Vercel Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Your Supabase `anon` public key
   - `NEXT_PUBLIC_APP_URL` — Your production URL (e.g., `https://agri-trace-intelligence.vercel.app`)
   - `AGRITRACE_SESSION_SECRET` — A random 64-character hex secret (used only if running without Supabase)
   - *(Never expose `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*` variables.)*
3. Build command: `npm run build` (Output: `.next`).
4. Verify the deployed application:
   - Open `/login` and confirm Supabase Auth mode is active.
   - Sign in, test `/dashboard`, `/map`, and `/verify/[token]`.
   - Export a PDF and CSV report from `/reports` to verify serverless PDF generation.

## 3. Running in Local Sandbox Mode

If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are left unset, the application automatically operates in **Local Sandbox Mode**, persisting all mutations to `.agritrace-data/db.json` and storing uploaded files in `.agritrace-data/uploads/`. This allows full end-to-end evaluation offline or before provisioning cloud credentials.
