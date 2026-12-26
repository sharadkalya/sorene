import { combineReducers } from '@reduxjs/toolkit';
import cartReducer from './slices/cart.slice';
import wishlistReducer from './slices/wishlist.slice';

export const rootReducer = combineReducers({
  cart: cartReducer,
  wishlist: wishlistReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
