# Contributing to AgriTrace Intelligence

Thank you for contributing to **AgriTrace Intelligence**. This repository follows enterprise engineering standards for TypeScript strictness, database normalization, security boundaries, and automated verification.

## Development Workflow

1. Fork or branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies and configure `.env.local` from `.env.example` (or run in Local Sandbox Mode without Supabase credentials).
3. Follow the codebase conventions:
   - Keep business logic inside `src/lib/` and presentation inside `src/app/` and `src/components/`.
   - Validate all API inputs with Zod schemas in `src/lib/validation/schemas.ts`.
   - Enforce server-side RBAC with `assertPermission()` on every mutation or restricted query.
   - Never commit `.env*` files, Supabase service-role keys, or real personal farmer data.
4. Run quality gates before opening a pull request:
   ```bash
   npx tsc --noEmit
   npm run test:run
   npm run build
   ```
5. Document schema changes in `supabase/migrations/` and update `docs/database-schema.md`.
