import { createSlice } from '@reduxjs/toolkit';
import { clearWishlist, removeItem, toggleItem } from '../reducers/wishlist.reducer';
import { loadWishlistItems } from '../services/wishlist.service';
import type { WishlistState } from '../types/wishlist.types';

/**
 * Guest wishlist is shared client state for the storefront, mirroring the cart
 * slice. Items are keyed by product slug and persist to localStorage so a
 * signed-out visitor keeps their wishlist across refreshes. Signed-in visitors
 * use the server-side wishlist (see `src/backend/features/wishlist`).
 */
const initialState: WishlistState = { items: loadWishlistItems() };

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: { clearWishlist, removeItem, toggleItem },
});

export const wishlistActions = wishlistSlice.actions;
export default wishlistSlice.reducer;
