import type { PayloadAction } from '@reduxjs/toolkit';
import type { WishlistItem, WishlistState } from '../types/wishlist.types';

export function toggleItem(state: WishlistState, action: PayloadAction<WishlistItem>): void {
  const existing = state.items.find((item) => item.slug === action.payload.slug);
  if (existing) {
    state.items = state.items.filter((item) => item.slug !== action.payload.slug);
  } else {
    state.items.push(action.payload);
  }
}

export function removeItem(state: WishlistState, action: PayloadAction<string>): void {
  state.items = state.items.filter((item) => item.slug !== action.payload);
}

export function clearWishlist(state: WishlistState): void {
  state.items = [];
}
