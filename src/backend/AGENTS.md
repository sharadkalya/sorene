# `src/backend` - Services, Data Access, Integrations, Auth

Extends the root `AGENTS.md`. Canonical backend rules live in [`agents/backend.md`](../../agents/backend.md). Read it before changing files here.

This is the **server-only** business layer.

## Local layout

- `auth/` - `session.ts` (cookie helpers), `token.ts` (pure sign/verify), `requireAdmin.ts` (guards), `credentials.ts` (env-based credential check), `rate-limit.ts` (login throttling).
- `features/<feature>/` - `*.types.ts`, `*.validation.ts`, `*.repository.ts`, `*.service.ts` as needed.
- `integrations/` - `database/` (shared connection + models), `email/`, `storage/`, `firebase/`, `payments/`, `whatsapp/`.
- `errors.ts` - `AppError` types. `http.ts` - `jsonError` and HTTP helpers.

## Directory-specific reminders

- Handlers never call repositories or models directly - only services.
- Repository functions `await getMongoConnection()` before querying. See `docs/models.md` for the field/index reference.
- Keep `auth/` guards as the only place server-side authorization is enforced.
- Keep this layer free of React and page components; auth guards may use `next/navigation` redirects and cookie helpers may use `next/headers`.
- Add unit tests alongside (`*.test.ts`), especially for services, validation, auth and error handling.
