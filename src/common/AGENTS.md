# `src/common` - Shared, Environment-Independent Code

Extends the root `AGENTS.md`. Shared-code rules live in [`agents/backend.md`](../../agents/backend.md) ("Shared code (`src/common`)").

## Rules

- Only code safe to import from **both** server and browser belongs here: types, constants, pure helpers.
- `env.ts` centralizes environment configuration. Add new env reads there; avoid adding ad hoc `process.env` reads elsewhere (move existing direct reads there when touched).
- `themes.ts` is the single source of truth for supported DaisyUI themes (used by Tailwind config, settings validation and the admin UI). Keep it in sync with the theme tokens in `src/app/globals.css`.
- Do **not** put Next.js, Mongoose or provider-specific code here, and do not import from `@/backend` or `@/frontend` (avoid circular dependencies).
