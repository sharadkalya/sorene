# `src/frontend` - Client UI

Extends the root `AGENTS.md`. Canonical UI rules live in [`agents/ui.md`](../../agents/ui.md); shared component inventory and standards live in [`agents/shared-ui-components.md`](../../agents/shared-ui-components.md); state/store rules live in [`agents/state.md`](../../agents/state.md); HTTP rules live in [`agents/api.md`](../../agents/api.md). Read them before changing files here.

## Local layout

- `components/` - shared UI primitives and app-level shared components.
- `features/<area>/` - page-level UI (storefront, admin, checkout, account, wishlist); client HTTP modules live in `features/<area>/api.ts`.
- `hooks/` - shared client hooks.
- `store/` - Redux Toolkit (index, root-reducer, hooks, StoreProvider, actions, reducers, slices, selectors, services, types).

## Directory-specific reminders

- Server Components in `src/app` fetch data and pass it down; components here never import `@/backend`, models or secrets.
- Client components call API routes on user action through the feature's `api.ts`; cookies travel same-origin.
- Co-locate component tests (`*.test.tsx`) next to the component.
- Loading, error, empty, and success states must all be handled explicitly. Use stable keys; no `any`.
