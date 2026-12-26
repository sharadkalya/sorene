# `src/frontend` - Client UI

Extends the root `AGENTS.md`. Canonical UI rules live in [`agents/ui.md`](../../agents/ui.md); shared component inventory and standards live in [`agents/shared-ui-components.md`](../../agents/shared-ui-components.md); state/store rules live in [`agents/state.md`](../../agents/state.md); HTTP rules live in [`agents/api.md`](../../agents/api.md). Read them before changing files here.

## Local layout

- `components/` - shared UI primitives and app-level shared components.
- `features/<area>/` - page-level UI (storefront, admin, checkout, account, wishlist); client HTTP modules live in `features/<area>/api.ts`.
- `hooks/` - shared client hooks.
- `store/` - Redux Toolkit (index, root-reducer, hooks, StoreProvider, actions, reducers, slices, selectors, services, types).

## Directory-specific reminders

- Server Components in `src/app` fetch data and pass it down; components here never import `@/backend`, models or secrets.
- New client HTTP calls go through the feature's `api.ts` on user action (existing inline fetches are legacy); cookies travel same-origin.
- Co-locate component tests (`*.test.tsx`) next to the component.
- Use shared form controls from `components/`; ESLint rejects raw `input`/`select`/`textarea` and hand-rolled daisyUI `label` rows here. Do not rely on `.label` for row layout (`inline-flex`, `nowrap`).
- Verify rendered spacing before finishing, especially checkbox/radio layout (stacked, wrapped row, or grid) and field helper/error text (see `agents/ui.md`).
- Loading, error, empty, and success states must all be handled explicitly. Use stable keys; no `any`.
