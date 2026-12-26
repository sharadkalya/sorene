# Sorvene - Agent Instructions

Canonical engineering rules live in [`agents/`](agents/README.md). Read the relevant file before changing code.

- [`agents/README.md`](agents/README.md) - index, precedence, cross-cutting rules, verification
- [`agents/ui.md`](agents/ui.md) - UI, routing entry points, styling, forms, client state
- [`agents/state.md`](agents/state.md) - Redux Toolkit store structure, actions/reducers/slices/selectors, persistence
- [`agents/api.md`](agents/api.md) - client HTTP modules, fetch usage, response envelopes, auth cookies
- [`agents/backend.md`](agents/backend.md) - services, repositories, auth, integrations, security, testing
- [`agents/shared-ui-components.md`](agents/shared-ui-components.md) - shared component inventory and standards

Scoped rules close to the code extend these: [`src/app/AGENTS.md`](src/app/AGENTS.md), [`src/backend/AGENTS.md`](src/backend/AGENTS.md), [`src/frontend/AGENTS.md`](src/frontend/AGENTS.md), [`src/common/AGENTS.md`](src/common/AGENTS.md).

Detailed background: [`docs/architecture.md`](docs/architecture.md), [`docs/tree-structure.md`](docs/tree-structure.md), [`docs/security.md`](docs/security.md), [`docs/testing.md`](docs/testing.md), [`docs/models.md`](docs/models.md).

## Non-negotiables

- **Layering is strict.** UI → route handlers → services → repositories/integrations → infrastructure. Route handlers never touch models/repositories; React components never touch the database or import server-only SDKs/secrets.
- **Authorization is server-side.** Admin endpoints use `backend/auth/requireAdmin`; admin pages live under `src/app/admin/(protected)/`. Never trust client-supplied identity; fail closed.
- **Validate untrusted input with Zod** at the API boundary. Return errors via `backend/http.ts#jsonError`; never leak stack traces, DB internals or provider responses.
- **DaisyUI + theme tokens only.** New or changed UI uses daisyUI components and semantic theme tokens; no hardcoded colours or second component library. Check [`agents/shared-ui-components.md`](agents/shared-ui-components.md) before creating UI components.
- **Update docs in the same change** when behaviour a doc describes changes (including `docs/models.md` for model changes).
- **No em dashes (U+2014).** Write with hyphens, commas, colons or separate sentences in code, comments, docs, UI copy and replies. See [`agents/README.md`](agents/README.md).
- **Verify** with `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build` and report actual results.


