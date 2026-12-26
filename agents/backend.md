# Backend Engineering Rules

Covers `src/backend`, `src/common` and API route handlers in `src/app/api`. UI rules: [ui.md](ui.md). HTTP/response rules: [api.md](api.md). Architecture: `docs/architecture.md`. Security: `docs/security.md`. Testing: `docs/testing.md`. Models: `docs/models.md`.

## Layering

```
UI → API/app → auth + validation → service → repository/integration → DB/external
```

- **Route handlers are thin.** Parse/validate input, authenticate/authorize, call one service, map errors to HTTP. No business logic, no direct model or repository access.
- **Repositories own persistence.** Services own business rules. Integrations own external SDKs.
- **Features** live in `src/backend/features/<feature>/` and use the applicable files: `*.types.ts` (contracts), `*.validation.ts` (Zod schemas + `formatIssues`), `*.repository.ts` (all queries/persistence for the feature), `*.service.ts` (business rules/workflows, throws `AppError`).
- Business logic stays independent of Next.js, Mongoose and third-party SDKs where practical, so it is unit-testable without real infrastructure.
- Don't over-abstract. Add an interface or layer when it earns its keep, not to satisfy a pattern.
- **Shared code (`src/common`)** is only code safe to import from both server and browser: types, constants, pure helpers. Never import `@/backend` or `@/frontend` from `src/common`.

## Data & persistence

- **One shared DB connection.** Use `backend/integrations/database/connection.ts#getMongoConnection`. Never create per-request connections or per-repository pools. Repository functions `await getMongoConnection()` before querying.
- Models live in `backend/integrations/database/models/`. Handlers/services never import models directly.
- `docs/models.md` is the authoritative field/index/constraint reference. Update it whenever a model changes.
- Validate at trust boundaries. Never trust the client; reuse the Zod schemas in the backend feature module.
- Do not leave partial state when a write fails. Use conditional atomic updates (for example stock decrement) and MongoDB transactions where the deployment supports replica sets; current order placement validates and conditionally decrements stock without requiring a transaction.
- Read data with explicit queries; avoid N+1 query loops.

## Errors

- Throw `AppError` from services with the right code; map to responses with `backend/http.ts#jsonError`. Distinguish validation, auth, not-found, conflict, rate-limit and internal errors.
- Never return raw `error.message`, stack traces, DB internals or provider responses to clients.
- Log useful diagnostics server-side without logging secrets, tokens, passwords or PII.

## Auth & security

- Authorization is enforced **server-side** for every protected operation. Client-side checks are UX only.
- Admin endpoints go through `backend/auth/requireAdmin`; admin pages go through the `(protected)` route-group layout (`requireAdminPage()`). Never re-implement role checks inline.
- Never read a user/owner ID from the client as the identity. Scope queries to the authenticated principal.
- Fail closed: when auth/authorization cannot be established, deny.
- Secrets only via environment variables. Never commit `.env*`; never use `NEXT_PUBLIC_` for secrets.
- Admin session is an HMAC-signed HttpOnly cookie (`backend/auth/session.ts`); login is rate-limited; credentials come from env (`ADMIN_USERNAME`, `ADMIN_PASSWORD`).
- Storage, payments, WhatsApp and upload rules live in `docs/security.md`.

## Integrations & async

- Integrations (`src/backend/integrations/*`) isolate external SDKs (email/Resend, R2 storage, Firebase, payments, WhatsApp) behind small replaceable modules. Initialize clients lazily; read config from `common/env.ts`; normalize errors; expose typed functions.
- Services must not import provider SDKs directly.
- Every outbound call has a timeout. Bound concurrency for fan-out work.
- No blocking sync work on the request path; keep slow work off the request path where practical.
- Keep `src/backend` free of React and page components. Auth guards may use `next/navigation` redirects, and `next/headers` is acceptable in the auth cookie helpers.

## Environment & dependencies

- `src/common/env.ts` centralizes environment configuration (lazy getters, fail fast, validation). Add new env reads there; avoid adding ad hoc `process.env` reads elsewhere. Existing direct reads (for example `NODE_ENV`, public client config, build checks) should move there when touched.
- New env vars must be added to `.env.example` with a placeholder and a one-line description, and documented in `docs/security.md` / `DEPLOYMENT.md` as appropriate.
- Adding a dependency requires a concrete need. No competing libraries for the same job (already: Zod for validation, Vitest for testing, Resend for email, Mongoose for data access, Redux Toolkit for shared client state, DaisyUI + Tailwind for UI).
- Node 22+; package manager is Yarn 1 (`yarn.lock`).

## Testing

- Tests are mandatory for business logic, validation, auth and error handling. Use Vitest; tests live alongside modules (`*.test.ts`).
- Mock external boundaries (Mongoose models, Resend, `fetch`); never connect to real services or a real database in unit tests.
- Cover edge cases (invalid/missing input, wrong-identity access, conflicts, duplicates, provider failures), not just the happy path.
- New or changed protected routes need tests covering allowed and denied access; add tests for public routes where behavior is non-trivial. When per-user resources exist, also prove user A cannot read/update/delete user B's resource (404).
- Commands: `yarn test`, `yarn test:watch`, `yarn test:coverage`. See `docs/testing.md`.
