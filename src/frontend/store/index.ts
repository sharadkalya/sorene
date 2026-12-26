import { configureStore } from '@reduxjs/toolkit';
import { rootReducer } from './root-reducer';

/**
 * Redux Toolkit store factory.
 *
 * A factory (instead of a module-level singleton) keeps the store out of
 * module scope so it is never shared across server-side requests. The client
 * `StoreProvider` creates one instance per browser app.
 */
export function makeStore() {
  return configureStore({
    reducer: rootReducer,
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
export type { RootState } from './root-reducer';
