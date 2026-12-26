# Client State & Redux Rules

Covers Redux Toolkit state in `src/frontend/store`. UI rules: [ui.md](ui.md). API rules: [api.md](api.md).

## When to use what

- Local component state (`useState`) for local UI: open/closed, hover, draft values, in-flight flags.
- URL/search params for navigation and filters.
- Server Components + backend services for server/database state.
- Redux Toolkit only for genuinely shared mutable client state - cart and guest wishlist today. Do not mirror server responses into Redux without a documented reason.
- React Context only for read-only, server-resolved session/auth state passed from a layout (for example `StorefrontAuthContext`). Do not use Context as a general-purpose mutable app state manager.
- Do not introduce another app-wide state manager (Zustand, Jotai, MobX, etc.) or replace Redux with Context.

## Store structure

```
src/frontend/store/
├── index.ts           # makeStore factory + AppStore/AppDispatch types
├── root-reducer.ts    # combineReducers + RootState
├── hooks.ts           # typed useAppDispatch/useAppSelector/useAppStore
├── StoreProvider.tsx  # Client Component provider; cart persistence subscription
├── actions/           # <domain>.actions.ts - action creators and createAsyncThunk thunks
├── reducers/          # <domain>.reducer.ts - case reducer functions only
├── slices/            # <domain>.slice.ts - createSlice wiring case reducers
├── selectors/         # <domain>.selectors.ts - base and memoized selectors
├── services/          # persistence and domain data transformations
└── types/             # <domain>.types.ts - item and state types
```

Create files only when needed; a new domain adds only the folders it actually uses.

### Rules

- **Store factory, not singleton.** `index.ts` exports `makeStore()`. `StoreProvider` creates one store per browser app behind a Client Component boundary so nothing is shared across server requests.
- **Slices** live in `slices/` and call `createSlice`. The slice owns `name`, `initialState` and the `reducers` map; it re-exports `actions` and the default reducer.
- **Reducers** live in `reducers/` and contain only case reducer functions (Immer mutations). No side effects, HTTP, persistence, `Date.now()` or random values. Pass them into `createSlice`.
- **Actions** live in `actions/`. Synchronous action creators are re-exported from the slice; async workflows use `createAsyncThunk` in the same domain actions file. Do not create a separate `thunks/` directory. Async thunks call the feature's `api.ts`, never `fetch` directly.
- **Selectors** live in `selectors/`. Define base selectors typed against `RootState`; derived/multi-value selectors use `createSelector` for memoization. Components read state through selectors, not inline calculations over raw state.
- **Services** live in `services/` and handle persistence and data transformations (for example localStorage load/save). Services do not import React or components. HTTP belongs in feature `api.ts` modules.
- **Types** live in `types/` (`CartItem`, `CartState`, …) and are exported for services, reducers and tests.
- Components dispatch actions and read state through selectors using the typed hooks from `store/hooks.ts`. No business logic in components.

## Persistence

- Cart is persisted by the `StoreProvider` subscription calling `services/cart.service#persistCart`.
- Guest wishlist is persisted by `WishlistPersistence` (storefront layout) calling `services/wishlist.service#persistWishlist`.
- Load helpers must be SSR-safe (`typeof window === 'undefined'`) and tolerate missing/corrupt storage. Treat localStorage as untrusted input and keep the validation/shape normalization in the service.
- Persist only client-owned state. Never persist secrets, tokens or server-owned records. Add a new persisted slice only with an explicit reason and the same subscribe pattern.

## Testing

- Use `makeStore()` from `store/index.ts`; dispatch actions and assert through selectors (see `store.test.ts`).
- Test reducers/slices directly for edge cases (quantity clamps, duplicates, clears).
- Mock `localStorage` or `window` where persistence is involved; keep tests environment-safe.
