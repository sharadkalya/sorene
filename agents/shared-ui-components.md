# Shared UI Components - Development Guidelines

Standards for shared UI in `src/frontend/components/`. The goal is consistent UI, no duplicate components, and a clear answer to "which component do I reuse?". UI rules: [ui.md](ui.md).

## 1. General rules

- Always check `src/frontend/components/` before creating a component.
- Prefer extending an existing component over creating another with similar functionality.
- Keep shared components generic and reusable. Feature-specific logic belongs in `src/frontend/features/<area>/`.
- Shared UI primitives have a one-line JSDoc when the name doesn't fully describe purpose, props or variants.
- Use TypeScript interfaces or types for props; export them when they may be reused.
- Do not hardcode application-specific values, labels, messages, options, URLs, limits or business rules in shared components. Accept them through props or exported constants.
- Components with multiple visual states expose a typed `variant` prop, plus `size` / `type` / `status` where needed. Export reusable variant/type/constant maps instead of scattering string literals.
- Components have sensible defaults.
- Presentation and interaction only; business logic belongs in feature modules.
- Support loading, empty, error and disabled states where applicable.
- Follow accessibility standards: semantic HTML, labels, keyboard navigation, visible focus, ARIA where semantics fall short.
- Avoid unnecessary abstractions. Do not create a shared component for a one-off requirement without a clear reuse case.
- Do not create every component in the inventory upfront. Create only what the current task needs.
- When a feature needs a missing shared component, create it first following these guidelines, then use it. Update the inventory below.

## 2. Styling

- Follow DaisyUI conventions, not just occasional DaisyUI classes; pair Tailwind utilities where needed.
- Theme tokens only in new or changed components (`bg-base-100`, `text-base-content`, `border-base-300`, …). Do not add hardcoded colours or Tailwind colour scales.
- Components must support light/dark themes without component-level changes.
- Use consistent DaisyUI sizing, spacing, border, radius and typography conventions.
- Row controls (`Checkbox`, `Radio`) are block-level `flex` rows with `whitespace-normal` labels so vertical lists stack and grid/flex-row layouts can wrap. Never rely on daisyUI `.label` alone (`inline-flex` + `nowrap`).
- No second component library or styling framework; use current daisyUI 5.5.x classes (repo currently pairs daisyUI 5.5 with Tailwind 3.4) and pair them with Tailwind utilities for layout.
- Avoid excessive custom CSS; Tailwind/DaisyUI first. When a component has a custom stylesheet, keep a stable root class name as in `ui.md`.

## 3. Modification rules

- Before updating a shared component, inspect its implementation and usages.
- Changes must not break or alter existing usages unless explicitly requested.
- Preserve existing props and their behaviour; new props are optional unless there is a clear reason.
- Do not rename or remove existing props without explicit approval.
- New variants keep the existing default behaviour.
- Check affected usages after changing behaviour and update colocated tests.
- When changing wrapper or layout classes, add or update a colocated test asserting the required classes (for example `flex`, `whitespace-normal`, checkbox `overflow-hidden`) and check every usage.

## 4. Organization

- All shared components live directly in `src/frontend/components/` (no separate `ui/` or `common/` directories).
- Import directly from the component file (`@/frontend/components/Button`). There is no barrel `index.ts`.
- Colocate tests (`*.test.tsx`) next to components.
- Page-level components (for example `BrandPage`, `StayTunedForm`) and shared infrastructure (for example `ThemeProvider`) live in `src/frontend/components/` too, but are not general-purpose UI primitives for the inventory.

## 5. Component inventory

### Existing primitives

| Component | Intended usage |
| --- | --- |
| `BrandName` | Canonical SORvÈNE wordmark using the Cormorant serif styling shared by the home and storefront. |
| `Button` | DaisyUI `btn` with typed `variant`, `size`, `shape` and optional `href` link mode. Use for all actions and link buttons. |
| `Badge` | DaisyUI `badge` with typed `variant` / `size` and span, button or link mode. |
| `TextInput` | Shared text/email/password/number input; `input` + size + `variant` (`default` or `underline`) + full width, forwardRef. |
| `Textarea` | Shared multiline input; `textarea` + size + full width, forwardRef. |
| `Select` | Shared select; `select` + size, forwardRef. |
| `RangeInput` | Shared single-thumb range slider; daisyUI `range` with typed `color` / `size`, full width, forwardRef. |
| `RangeSlider` | Dual-thumb range slider built from overlaid `RangeInput`s on one shared track; typed `color` / `size`, min/max labels and clamping. |
| `ColorInput` | Native color picker input (`type="color"`) with typed `size` and theme-token styling. |
| `Checkbox` | Labeled block-level checkbox row (`flex`, wrapping) with typed `color` / `size` and optional `trailing` content. |
| `Radio` | Labeled block-level radio option row (`flex`, wrapping) with typed `color` / `size`; `wrapperClassName` / `labelClassName` for custom option layouts. |
| `Switch` | Labeled on/off toggle with optional description and disabled state. Prefer over a bare `toggle` input. |
| `FileInput` | Hidden file input triggered by a `Button` or styled `label`; supports ref and standard file input props. |
| `ResponsiveImage` | Responsive `<img>` using stored WebP variant `srcSet`/`sizes` with a fallback to the original for legacy, processing or failed images; supports lazy loading, priority, dimensions and aspect ratio. |

### Shared infrastructure

| Component | Intended usage |
| --- | --- |
| `ThemeProvider` | App-level theme sync (localStorage + `/api/settings` + `themeChange` event). Not a UI primitive. |

### Planned primitives

Build these when a feature needs them; replace duplicated inline markup as you touch it.

| Component | Intended usage / replaces |
| --- | --- |
| `FormField` | Label + control + helper/error wrapper following the repo's default field layout (stacked or inline/grid per design). |
| `EmptyState` | Consistent empty lists and first-time states (cart, products, orders, wishlist). |
| `LoadingState` | Consistent loading spinner/placeholder states. |
| `ErrorState` | Consistent error presentation for failed loads and actions. |
| `Alert` | Consistent inline alert/toast messages with typed variants. |
| `Modal` | Dialog shell for admin forms (currently repeated `modal modal-open` markup in managers). |
| `ConfirmDialog` | Confirmation for destructive or important actions. |
| `DataTable` | Shared admin table wrapper for consistent headers, rows, loading/empty states. Keep semantic HTML tables unless sorting/filtering/pagination complexity justifies a helper. |
| `Toast` | Notification stack for success/warning/error feedback. |

## 6. Component-specific standards

### Button

- Follow DaisyUI button conventions and the existing `Button` variants (`default`, `primary`, `secondary`, `accent`, `neutral`, `outline`, `ghost`, `link`, `error`).
- Support sizes, disabled state (spinner children for loading) and link mode. Do not create separate components for every button style.

### Badge / StatusBadge

- Use typed variant/size values. Map domain statuses to DaisyUI semantic styles in the feature module; never hardcode business-specific status logic in the shared badge.

### Form controls

- Match DaisyUI v5 class names (`input`, `select`, `textarea`, `range`, `checkbox`, `radio`, `toggle`) and the repo's default label-above-control pattern; inline or grid arrangements are valid when they stay readable and spaced.
- Use the shared control components rather than raw tags: `TextInput`, `Textarea`, `Select`, `RangeInput`, `RangeSlider`, `Checkbox`, `Radio`, `Switch`, `FileInput`.
- `Checkbox` / `Radio` rows must stay block-level (`flex`) and wrap long labels (`whitespace-normal`). Let the parent choose the layout: `flex flex-col`, `grid`, or wrapped flex rows, with spacing from parent `gap-*`. Keep the checkbox input clipped (`overflow-hidden`) so its rotated daisyUI pseudo-element does not create phantom overflow in scrollable filter lists.
- Support `disabled`, `required`, error styling and refs where applicable.
- Do not embed validation rules; validation belongs in the feature's Zod schema.

### Modal / ConfirmDialog

- Support configurable title, description, content and footer actions.
- Close on cancel/escape; trap focus; keep feature-specific logic in the feature.
- Do not embed API calls or business rules.

### DataTable

- Support configurable columns and data, plus loading, empty and error states.
- Do not embed API calls or domain-specific data transformations.

## 7. Adding a new shared component

1. Check whether an existing component already serves the requirement.
2. Confirm the requirement is genuinely reusable across features.
3. Define its purpose, props and supported variants (keep them generic).
4. Implement it following DaisyUI/Tailwind and theme rules.
5. Add JSDoc, export prop types, and colocated tests where behaviour warrants.
6. Check existing usages and theme compatibility.
7. Update this inventory.

The inventory covers common patterns only. Feature-specific components stay in `src/frontend/features/<area>/`.
