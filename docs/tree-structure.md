# Tree Structure

This tree reflects what is actually implemented. Generated/build folders (`.next`, `node_modules`) and env files are omitted.

```
sorene/
├── AGENTS.md                     # Thin pointer to agents/ rules for AI agents
├── CLAUDE.md                     # Points to AGENTS.md
├── DEPLOYMENT.md                 # Deployment + environment variable guide
├── MONGODB_SETUP.md              # MongoDB setup notes
├── README.md
├── agents/
│   ├── README.md                 # Index, precedence, cross-cutting rules
│   ├── ui.md                     # UI, styling, forms, client state
│   ├── state.md                  # Redux Toolkit store structure + persistence
│   ├── api.md                    # Client HTTP modules, fetch, response envelopes
│   ├── backend.md                # Services, repositories, auth, integrations, security, testing
│   └── shared-ui-components.md   # Shared component inventory + standards
├── docs/
│   ├── architecture.md           # Layering, dependency direction, lifecycle
│   ├── tree-structure.md         # This file
│   ├── testing.md                # Test strategy + commands
│   ├── security.md               # Security policy
│   └── models.md                 # Mongoose model field/index reference
├── eslint.config.mjs
├── next.config.ts                # Turbopack root pinned to repo
├── tailwind.config.ts            # Imports THEMES from src/common/themes
├── tsconfig.json
├── vitest.config.ts              # Vitest + coverage config, '@' alias
├── public/
├── resources/
└── src/
    ├── app/                      # Next.js routing only
    │   ├── globals.css           # Tailwind + sorvene theme tokens
    │   ├── layout.tsx            # Root layout; applies theme via service
    │   ├── page.tsx              # Landing page: renders HomeView
    │   ├── about/page.tsx        # Landing about page: renders AboutView
    │   ├── (storefront)/         # Customer storefront (route group)
    │   │   ├── layout.tsx        # StoreHeader chrome
    │   │   ├── shop/
    │   │   │   ├── page.tsx              # Faceted listing (shop all)
    │   │   │   ├── collections/          # Collections index + [slug] listing
    │   │   │   ├── categories/           # Categories index + [slug] listing
    │   │   │   └── products/[slug]/      # Product detail
    │   │   └── cart/page.tsx     # Full cart page
    │   ├── admin/
    │   │   ├── login/page.tsx    # Client login form → /api/admin/login
    │   │   └── (protected)/      # Route group guarded server-side
    │   │       ├── layout.tsx    # requireAdminPage() guard + AdminShell
    │   │       ├── page.tsx      # Server: getTheme → AdminDashboard
    │   │       ├── subscribers/page.tsx  # Server: getSubscribers → table
    │   │       ├── maintenance/page.tsx  # Manual orphaned image cleanup
    │   │       └── catalog/      # Categories/collections/products CRUD
    │   └── api/
    │       ├── stay-tuned/route.ts       # Public interest form
    │       ├── contact/route.ts          # Public contact form email delivery
    │       ├── waitlist/route.ts         # Public waitlist signup persistence
    │       ├── settings/route.ts         # GET public / PUT admin
    │       ├── status/r2/route.ts        # Admin R2 health check (upload/delete)
    │       ├── status/whatsapp/route.ts  # Admin WhatsApp test send (hello_world template)
    │       ├── webhooks/whatsapp/route.ts # Meta webhook (verify + signed status updates)
    │       ├── shop/route.ts             # Public catalog listing: filters + sort (GET/POST)
    │       ├── payments/
    │       │   ├── create-order/route.ts # Customer: create a payment order
    │       │   └── verify/route.ts       # Customer: verify payment signature
    │       └── admin/
    │           ├── login/route.ts        # Credential check + session
    │           ├── logout/route.ts
    │           ├── subscribers/route.ts  # requireAdminApi guard
    │           ├── media/route.ts        # Admin multi-image upload → R2
    │           ├── media/[id]/route.ts   # Admin image processing status
    │           ├── media/[id]/retry/route.ts # Admin retry failed image processing
    │           ├── maintenance/cleanup-images/route.ts # Admin orphaned image cleanup
    │           └── catalog/              # Admin catalog CRUD (categories/collections/products)
    ├── backend/                  # Business + data + integrations (server-only)
    │   ├── auth/                 # token, session, credentials, requireAdmin, rate-limit
    │   ├── errors.ts             # AppError + HTTP status mapping
    │   ├── http.ts               # jsonError (non-leaking error responses)
    │   ├── features/
    │   │   ├── subscribers/      # types, validation, repository, service (waitlist + stay-tuned)
    │   │   ├── notifications/    # sendNotifications abstract: email + WhatsApp TODO
    │   │   ├── contact/          # validation, service (contact form -> support email)
    │   │   ├── settings/         # validation, repository, service
    │   │   ├── catalog/          # types, validation, repository, service, slug
    │   │   ├── media/            # upload coordination, image records, async Sharp processing, retries
    │   │   ├── maintenance/      # referenced image lookup + orphaned R2 cleanup
    │   │   ├── payments/         # types, validation, repository, service (payment order + verify)
    │   │   └── whatsapp/         # types, validation, service (test send, webhook)
    │   └── integrations/
    │       ├── database/
    │       │   ├── connection.ts         # Shared Mongoose connection
    │       │   └── models/               # Subscriber, SiteSettings, Category, Collection, Product, MediaImage
    │       ├── email/            # email-client (contact, waitlist/subscriber + admin notifications) + stay-tuned-template
    │       ├── images/           # Sharp validation, orientation and responsive WebP variant generation
    │       ├── payments/         # provider contract + factory + razorpay client/signature
    │       ├── whatsapp/         # Cloud API client + webhook signature check
    │       └── storage/
    │           ├── r2-client.ts          # S3 client for Cloudflare R2
    │           └── r2-storage.ts         # Put/Get/Delete/list/batch-delete/upload + health check
    ├── common/
    │   ├── env.ts                # Typed env access, fail-fast
    │   ├── pricing.ts            # Inclusive GST extraction, intra/inter-state splits and pricing copy
    │   ├── site.ts               # Official domain and canonical support email
    │   └── themes.ts             # Single source of truth for themes
    ├── components/
    │   └── analytics/
    │       └── TrackOnView.tsx   # Declarative view tracker for Server Components
    ├── lib/
    │   └── analytics/            # Typed GTM/GA4 event schema, tracker and useAnalytics hook
    ├── frontend/
    │   ├── components/           # Shared UI primitives (incl. ResponsiveImage) + BrandPage, StayTunedForm, ThemeProvider
    │   ├── features/
    │   │   ├── admin/            # AdminShell, AdminDashboard, SubscribersTable, catalog/*
    │   │   ├── landing/          # Landing home/about views, header/footer, pouches, waitlist form
    │   │   └── storefront/       # StoreHeader, ProductCard, ProductListing, ProductDetail, CartView, TaxonomyGrid
    │   └── store/                # Redux Toolkit (index, root-reducer, hooks, provider, actions, reducers, slices, selectors, services, types)
    └── types/
        └── daisyui.d.ts          # Ambient type for daisyui (ships no types)
```

## Notes

- Tests live next to their modules (`*.test.ts` / `*.test.tsx`).
- Agent rules live in `agents/`; scoped `src/*/AGENTS.md` files extend them for their directory.
- `src/app/components/`, `src/models/`, the `users` CRUD API, and the `test-mongoconnection` page were removed as part of the architectural cleanup (see the migration history / commit). Analytics was later reintroduced under `src/lib/analytics` with `src/components/analytics/TrackOnView.tsx`.
