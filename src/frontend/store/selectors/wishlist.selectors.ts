import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../root-reducer';

export const selectWishlistItems = (state: RootState) => state.wishlist.items;

export const selectWishlistCount = createSelector(
  [selectWishlistItems],
  (items) => items.length,
);
