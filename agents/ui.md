# UI & Frontend Engineering Rules

Covers `src/app` routing entry points and `src/frontend`. Backend rules: [backend.md](backend.md). Client state: [state.md](state.md). Browser HTTP: [api.md](api.md). Shared component inventory and standards: [shared-ui-components.md](shared-ui-components.md).

## Architecture & organization

- Next.js App Router with feature-based organization.
- `src/app` is routing only: `page.tsx`, `layout.tsx`, `route.ts` plus global styles. No business logic.
- `src/frontend/components/` holds shared UI primitives. `src/frontend/features/<area>/` holds page-level UI (storefront, admin, checkout, account, wishlist). `src/frontend/hooks/` holds shared client hooks. `src/frontend/store/` holds Redux Toolkit state.
- Colocate tests next to source files (`.test.tsx`).
- Route files stay lightweight: parse/validate, run the auth guard, call one backend service, return `jsonError` on failure. Pages are Server Components by default and fetch via backend services.
- Prefer Server Components; add `'use client'` only when a component needs state, effects, event handlers or browser APIs.
- Data flows in via props. Server Components in `src/app` fetch and pass plain data down. Components never import `@/backend`, Mongoose models, server-only SDKs or secrets.
- Client components may call API routes on user action through the feature's `api.ts` module (see [api.md](api.md)); requests carry the HttpOnly session cookie automatically (same-origin). Do not fetch on mount with `useEffect` (repo ESLint forbids sync `setState` in effects). Use `router.refresh()` to re-run the server component.
- Components stay focused on presentation and interaction. Business logic belongs in `src/backend`.
- Handle loading, error, empty and success states explicitly. Use stable keys; no `any`.

### Next.js 16 notes

- Dynamic route `params` is a `Promise` - `await` it.
- `cookies()` and `headers()` are async.
- There is no `middleware.ts`; it is `proxy.ts` (not currently needed here).
- Route handlers use `route.ts`.
- ESLint enforces strict React hooks rules (`react-hooks/immutability`, `react-hooks/set-state-in-effect`).
- Read `node_modules/next/dist/docs/` before writing Next-specific code.

## Styling

- **DaisyUI first.** Prefer DaisyUI components and utilities over custom CSS. No second component library or styling framework.
- **Theme-aware only.** Use semantic tokens: `bg-base-100`, `bg-base-200`, `text-base-content`, `text-primary`, `btn-primary`, `text-success`, `text-warning`, `text-error`, etc.
- Never hardcode colours or Tailwind colour scales in application UI: no `#fff`, `rgb(...)`, `hsl(...)`, `bg-white`, `text-black`, `text-blue-500`, `bg-gray-100`, `border-red-500`.
- Don't introduce component-specific colour tokens when an existing theme token expresses the meaning. Extend the centralized theme in `src/app/globals.css` instead (theme list: `src/common/themes.ts`).
- Translate screenshot/design colours into semantic theme tokens; never copy literal colours into components.
- Components must remain compatible with future light/dark themes without component-level colour changes.
- **Identifiable class names.** Give every custom component/section a unique, meaningful class (BEM-style where a custom stylesheet is needed, e.g. `product-card`, `product-card__price`). CSS Modules are acceptable for component-local styles; source names must be descriptive.
- Keep DaisyUI alongside custom CSS - don't replace it.
- Reuse before rebuilding: check `src/frontend/components` and `src/frontend/features` first, then [shared-ui-components.md](shared-ui-components.md).

## Forms (DaisyUI v5)

- Labeled fields use a `div flex flex-col gap-2` wrapper with a `span text-sm font-medium` label above a plain `input` / `select` / `textarea`. There is no `-bordered` suffix in v5; classes such as `input`, `select`, `textarea` already include border and padding.
- Checkbox/radio/toggle rows use `label` + `input` + `span`, for example:

```tsx
<label className="label cursor-pointer justify-start gap-3">
  <input type="checkbox" className="checkbox checkbox-primary" />
  <span>Label</span>
</label>
```

- For a labeled on/off switch with description, use the shared `Switch` component instead of a bare `toggle` input.
- Avoid daisyUI 4 `form-control` / `label-text` / `*-bordered`.
- Avoid `fieldset` + `fieldset-legend` for label→input groups; its gap is too tight here. Prefer the `div` pattern above.
- Verify class names against the installed daisyUI version (`^5.5`); do not use classes the version does not provide.
- Use shared components (`TextInput`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `FileInput` in [shared-ui-components.md](shared-ui-components.md)) rather than raw form tags.

## Spacing

Keep breathing room consistent so UI never looks cramped or patchy. One spacing mechanism per axis - never stack two.

- **Containers carry `gap`, children don't carry margins.** Separate siblings with the parent's `gap-*` / `space-y-*`, not a chain of `mb-*` / `mt-*` on each child. A parent `gap` combined with child margins double-spaces.
- **Buttons always have padding.** DaisyUI `btn` handles this; any custom/anchor button must set `px-*` / `py-*` (or use `btn` / `btn-square` / `btn-circle`). No zero-padding click targets.
- **Form fields: label above control, spaced apart.** Every `input` / `select` / `textarea` gets a label; separate fields with `gap-*` on the wrapping container. Never flush a control against its label.
- **Use the scale, not arbitrary values.** Stick to Tailwind steps (`gap-2`–`gap-8`, `p-4`–`p-8`, `mb-8` / `py-12`); avoid one-off `gap-[7px]` / `m-[13px]`. Keep horizontal and vertical gaps comparable.
- **Menus & nav items** get `gap-*` between items and padded hit areas (`px-* py-*`); never bare zero-padding menu links.
- **Edges never touch.** Cards, tables and page sections get real padding - content must not sit flush against borders or the viewport edge.

## Client state

- Local component state for local UI (open/closed, hover, draft values).
- URL/search params for navigation and filters.
- Server Components + backend services for server/database state.
- Redux Toolkit (`src/frontend/store/`) for genuinely shared mutable client state - cart and guest wishlist today. Follow [state.md](state.md) for the store layout (actions, reducers, slices, selectors, services, types), typed hooks and persistence rules. Do not introduce another app-wide state manager.
- Do not mirror server responses into a Redux slice without a documented reason.
- React Context is acceptable for read-only, server-resolved session/auth state passed from a layout (for example `StorefrontAuthContext`). Do not use Context as a general-purpose mutable app state manager.
- Keep the Redux provider, store factory and typed hooks behind a Client Component boundary (`StoreProvider`) so the store is never shared across server requests.

## UI copy

- Do not use enums for ordinary UI copy (labels, messages, button text). Enums are for domain values; UI copy belongs in content, props or translation resources.

## Accessibility

- Use semantic HTML and labels for every control.
- Support keyboard navigation and visible focus states.
- Use ARIA attributes only where semantic HTML doesn't express the state.
