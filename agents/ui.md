# UI & Frontend Engineering Rules

Covers `src/app` routing entry points and `src/frontend`. Backend rules: [backend.md](backend.md). Client state: [state.md](state.md). Browser HTTP: [api.md](api.md). Shared component inventory and standards: [shared-ui-components.md](shared-ui-components.md).

## Architecture & organization

- Next.js App Router with feature-based organization.
- `src/app` is routing only: `page.tsx`, `layout.tsx`, `route.ts` plus global styles. No business logic.
- `src/frontend/components/` holds shared UI primitives. `src/frontend/features/<area>/` holds page-level UI (storefront, admin, checkout, account, wishlist). `src/frontend/hooks/` holds shared client hooks. `src/frontend/store/` holds Redux Toolkit state.
- Colocate tests next to source files (`.test.tsx`).
- Route files stay lightweight: parse/validate, run the auth guard when protected, call a backend service, return `jsonError` on failure. Pages are Server Components by default and fetch via backend services.
- Prefer Server Components; add `'use client'` only when a component needs state, effects, event handlers or browser APIs.
- **Analytics:** Instrument all new interactive UI components, CTAs, forms, and commerce flows using the `useAnalytics` hook (or `TrackOnView` for server-rendered views) from `lib/analytics`, keeping GA4 e-commerce event schemas consistent. Never push raw PII to the dataLayer.
- Data flows in via props. Server Components in `src/app` fetch and pass plain data down. Components never import `@/backend`, Mongoose models, server-only SDKs or secrets.
- Client components may call API routes on user action through the feature's `api.ts` module (see [api.md](api.md)); requests carry the HttpOnly session cookie automatically (same-origin). Prefer server components, event handlers and `router.refresh()` for data over effect-based mount fetching; repo ESLint forbids synchronous `setState` in effects.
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
- New or changed UI uses semantic theme tokens; do not add hardcoded colours or Tailwind colour scales (`#fff`, `rgb(...)`, `hsl(...)`, `bg-white`, `text-black`, `text-blue-500`, `bg-gray-100`, `border-red-500`). Legacy custom CSS such as `BrandPage.module.css` may contain older literal colours; migrate when touched.
- Don't introduce component-specific colour tokens when an existing theme token expresses the meaning. Extend the centralized theme in `src/app/globals.css` instead (theme list: `src/common/themes.ts`).
- Translate screenshot/design colours into semantic theme tokens; never copy literal colours into components.
- Components must remain compatible with future light/dark themes without component-level colour changes.
- **Identifiable class names.** When a custom stylesheet is needed, give the component/section unique, meaningful classes (BEM-style, e.g. `product-card`, `product-card__price`). Tailwind-only components do not need extra wrapper classes.
- Keep DaisyUI alongside custom CSS - don't replace it.
- Reuse before rebuilding: check `src/frontend/components` and `src/frontend/features` first, then [shared-ui-components.md](shared-ui-components.md).

## Forms (DaisyUI v5)

- Default labeled fields use a `div flex flex-col gap-2` wrapper with a `span text-sm font-medium` label above the control; inline or grid field layouts are fine when the design calls for them, as long as labels stay clear and spaced. There is no `-bordered` suffix in v5; classes such as `input`, `select`, `textarea` already include border and padding.
- Checkbox/radio/toggle rows use a block-level `label` + `input` + `span`, for example:

```tsx
<label className="flex cursor-pointer items-center gap-3 whitespace-normal">
  <input type="checkbox" className="checkbox checkbox-primary" />
  <span>Label</span>
</label>
```

- Never use daisyUI `.label` as the row layout class. In v5 it is `inline-flex` with `white-space: nowrap`: rows collapse inline, overlap and ignore `space-y-*`. Shared `Checkbox` / `Radio` already use block-level `flex` with wrapping; if hand-rolling, include those classes explicitly.
- Choose the checkbox/radio layout per design: `flex flex-col gap-*` for vertical lists, `grid grid-cols-* gap-*` or `flex flex-wrap gap-*` for rows/grids. Containers carry the gap; individual rows stay block-level and wrapping. Do not force `w-full` on rows inside flex-row layouts where items should share a line.
- For a labeled on/off switch with description, use the shared `Switch` component instead of a bare `toggle` input.
- The default pattern above is `div`; `fieldset` + `fieldset-legend` is also valid when its spacing fits the design.
- Use current daisyUI 5.5.x classes (`input`, `select`, `textarea`, `checkbox`, `radio`, `toggle`, `card`, `btn`, ...) and pair them with Tailwind utilities where layout needs it. Avoid removed daisyUI 4-only classes (`form-control`, `label-text`, `*-bordered`); `.label` remains valid for inline rows but its `inline-flex` + `nowrap` default is not a block-list row on its own.
- Use shared components (`TextInput`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `FileInput` in [shared-ui-components.md](shared-ui-components.md)) rather than raw form tags.

## Spacing

Keep breathing room consistent so UI never looks cramped or patchy. One spacing mechanism per axis - never stack two.

- **Containers carry `gap`, children don't carry margins.** For flex/grid stacks, separate siblings with the parent's `gap-*` / `space-y-*`, not a chain of `mb-*` / `mt-*` on each child; a parent `gap` plus child margins double-spaces. Standalone headings and copy blocks can keep normal margins.
- **Buttons and links have usable targets.** Primary actions use padded `btn` / `Button` controls; inline text links/buttons (`btn-link`, link-styled actions) can be compact when intended, but keep visible focus and an adequate hit area. Avoid tiny or zero-area icon-only targets.
- **Form fields: label and control spaced apart.** Every `input` / `select` / `textarea` has a visible or accessible label, and fields are separated by `gap-*` on the wrapping container. Default is label above control; inline or grid arrangements are fine with clear spacing.
- **No margins on controls.** Avoid `mt-*` / `mb-*` on an `input` / `select` / `textarea` / `Checkbox` / `Radio` to nudge alignment; use row alignment (`items-start`, `items-center`) or parent gap.
- **Helper/error text belongs to its field.** Keep it inside the field stack (`flex flex-col gap-2`, or a `flex flex-col gap-1` group); avoid one-off `mt-1` against the control.
- **Prefer daisyUI sizing; scope custom overrides.** Use shared controls and size props; avoid ad-hoc CSS-Module overrides of daisyUI control padding/borders just to adjust spacing. If a bespoke surface needs different dimensions, scope the selector to that component and verify it does not break the shared pattern.
- **Use the scale, not arbitrary values.** Stick to Tailwind spacing steps (`gap-1`–`gap-8`, `p-2`–`p-8`, `mb-*` / `py-*`); avoid one-off `gap-[7px]` / `m-[13px]`. Use smaller steps for dense controls and larger steps for sections; keep comparable axes consistent.
- **Menus & nav items** get `gap-*` between items and padded hit areas (`px-* py-*`); never bare zero-padding menu links.
- **Edges never touch.** Cards, tables and page sections get real padding - content must not sit flush against borders or the viewport edge.

## UI verification

Class names alone are not enough: daisyUI defaults can defeat intended spacing (for example `.label` is `inline-flex` and `nowrap`).

- After changing forms or shared components, inspect the rendered UI at desktop and narrow widths when possible (dev server or screenshot); if no browser is available, add structural tests and note that visual verification is still pending.
- Check every control: label attached with the expected gap, checkbox/radio rows laid out as intended (stacked, wrapped row, or grid) with no overlap or touching text, long labels wrap, trailing counts align, helper/error spacing consistent, scrollable filter lists show no phantom scrollbar, and no parent gap plus child margin double spacing.
- When changing a shared component wrapper or variant, add or update a colocated component test asserting the required layout classes (for example `flex`, `whitespace-normal`, checkbox `overflow-hidden`), then check all usages.
- Shared form controls are enforced by ESLint: raw `input` / `select` / `textarea` and hand-rolled daisyUI `label` rows fail lint in feature and app code.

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
