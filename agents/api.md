# API & HTTP Rules

Covers browser HTTP from `src/frontend` and external calls from `src/backend`. UI rules: [ui.md](ui.md). Backend rules: [backend.md](backend.md).

## Stack

- Use native `fetch` only. `axios` is not installed; do not add an HTTP client dependency without a concrete need.
- Browser requests target same-origin Next.js route handlers under `/api/*`. Never call third-party APIs directly from the browser with secrets or server credentials.
- Server components and route handlers call backend services directly. Never `fetch('/api/...')` from server code just to reach your own API.
- External providers (Resend, R2, Razorpay, WhatsApp) are reached only through `src/backend/integrations/*`, which own timeouts and error normalization.

## Client API modules

- New client HTTP for a feature belongs in `src/frontend/features/<area>/api.ts`. Components and hooks call those functions rather than `fetch` directly.
- Existing inline `fetch` calls in components are legacy debt. When you touch a component that makes a direct call, move that call into the feature's `api.ts`.
- API modules handle HTTP only: URL building, method/headers/body, response parsing and error normalization. No React, no Redux dispatch, no UI state.
- Types for requests and responses come from the feature's `types.ts` or the backend contract. No `any`.
- Use `encodeURIComponent` for path/query values.
- JSON bodies set `Content-Type: application/json`. Uploads send `FormData` and must not set `Content-Type` manually (the browser sets the boundary).
- Browser provider SDKs (for example Razorpay checkout) stay behind small feature wrappers such as `features/checkout/razorpay.ts`. App data still goes through `/api/*`.

## Auth & cookies

- Session auth is cookie-based and same-origin; the browser sends the HttpOnly cookie automatically. Do not store auth tokens in `localStorage` or send `Authorization` headers.
- Never send a user/customer identity from the client as proof of identity. The server resolves the principal from the cookie.
- Auth failures are handled by route handlers via `requireAdminApi` / `requireCustomerApi`; the client shows a safe error and does not guess.

## Response contract

- Every response carries `success: boolean`.
- Errors are always `{ success: false, error: { code, message } }` from `backend/http.ts#jsonError`. Show `error.message` only when it is safe user-facing copy; fall back to a generic message.
- Success payloads are feature-defined and mostly flat: `{ success: true, ...payload }` (for example `{ success: true, products }`). A few legacy routes wrap the payload under `data` (`/api/settings`, `/api/pincode`). New routes use the flat shape; client API modules parse their own endpoint's exact shape and never assume a universal payload key.
- Check both `response.ok` and `data.success === false`. Parse JSON defensively (empty or non-JSON bodies) and throw an `Error` with user-safe copy.
- Never surface stack traces, DB details, provider responses or raw error objects in the UI.

## Server-side HTTP

- Outbound calls use `fetch` with a timeout (`AbortSignal.timeout(...)` or an equivalent abort signal). Bound concurrency for fan-out.
- Integration modules read config from `common/env.ts`; services never import provider SDKs or call their endpoints directly.
- Request bodies from the browser are untrusted: validate with Zod in the feature's `*.validation.ts` before use.

## Testing

- Mock the feature `api.ts` module in component tests (`vi.mock('./api', ...)`).
- Test API modules with mocked `global.fetch`, covering non-OK status, `success: false`, malformed JSON and success.
