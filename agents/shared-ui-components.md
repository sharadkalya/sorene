# Shared UI Components - Development Guidelines

Standards for shared UI in `src/frontend/components/`. The goal is consistent UI, no duplicate components, and a clear answer to "which component do I reuse?". UI rules: [ui.md](ui.md).

## 1. General rules

- Always check `src/frontend/components/` before creating a component.
- Prefer extending an existing component over creating another with similar functionality.
- Keep shared components generic and reusable. Feature-specific logic belongs in `src/frontend/features/<area>/`.
- Every component has a one-line JSDoc describing its purpose, props and supported variants.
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
- Theme tokens only (`bg-base-100`, `text-base-content`, `border-base-300`, …). No hardcoded colours or Tailwind colour scales.
- Components must support light/dark themes without component-level changes.
- Use consistent DaisyUI sizing, spacing, border, radius and typography conventions.
- No second component library or styling framework; check the installed DaisyUI version (`^5.5`) before using classes.
- Avoid excessive custom CSS; Tailwind/DaisyUI first. Keep a stable root class name for DevTools/identification as in `ui.md`.

## 3. Modification rules

- Before updating a shared component, inspect its implementation and usages.
- Changes must not break or alter existing usages unless explicitly requested.
- Preserve existing props and their behaviour; new props are optional unless there is a clear reason.
- Do not rename or remove existing props without explicit approval.
- New variants keep the existing default behaviour.
- Check affected usages after changing behaviour and update colocated tests.

## 4. Organization

- All shared components live directly in `src/frontend/components/` (no separate `ui/` or `common/` directories).
- Import directly from the component file (`@/frontend/components/Button`). There is no barrel `index.ts`.
- Colocate tests (`*.test.tsx`) next to components.
- Page-level components (for example `BrandPage`, `StayTunedForm`) and shared infrastructure (for example `ThemeProvider`) live in `src/frontend/components/` too, but are not general-purpose UI primitives for the inventory.

## 5. Component inventory

### Existing primitives

| Component | Intended usage |
| --- | --- |
| `Button` | DaisyUI `btn` with typed `variant`, `size`, `shape` and optional `href` link mode. Use for all actions and link buttons. |
| `Badge` | DaisyUI `badge` with typed `variant` / `size` and span, button or link mode. |
| `TextInput` | Shared text/email/password/number input; `input` + size + full width, forwardRef. |
| `Textarea` | Shared multiline input; `textarea` + size + full width, forwardRef. |
| `Select` | Shared select; `select` + size, forwardRef. |
| `Checkbox` | Labeled checkbox row with typed `color` / `size` and optional `trailing` content. |
| `Radio` | Labeled radio option row with typed `color` / `size`; `wrapperClassName` / `labelClassName` for custom option layouts. |
| `Switch` | Labeled on/off toggle with optional description and disabled state. Prefer over a bare `toggle` input. |
| `FileInput` | Hidden file input triggered by a `Button` or styled `label`; supports ref and standard file input props. |

### Shared infrastructure

| Component | Intended usage |
| --- | --- |
| `ThemeProvider` | App-level theme sync (localStorage + `/api/settings` + `themeChange` event). Not a UI primitive. |

### Planned primitives

Build these when a feature needs them; replace duplicated inline markup as you touch it.

| Component | Intended usage / replaces |
| --- | --- |
| `FormField` | Label + control + helper/error wrapper following the `div flex flex-col gap-2` pattern. |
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
- Support sizes, loading/disabled states and link mode. Do not create separate components for every button style.

### Badge / StatusBadge

- Use typed variant/size values. Map domain statuses to DaisyUI semantic styles in the feature module; never hardcode business-specific status logic in the shared badge.

### Form controls

- Match DaisyUI v5 class names (`input`, `select`, `textarea`, `checkbox`, `radio`, `toggle`) and the repo's label-above-control pattern.
- Use the shared control components rather than raw tags: `TextInput`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `FileInput`.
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
