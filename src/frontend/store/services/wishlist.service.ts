import type { WishlistItem } from '../types/wishlist.types';
import { loadStorageItems, persistStorageItems } from './storage.service';

const WISHLIST_STORAGE_KEY = 'sorvene-wishlist';

export function loadWishlistItems(): WishlistItem[] {
  return loadStorageItems<WishlistItem>(WISHLIST_STORAGE_KEY);
}

export function persistWishlist(items: WishlistItem[]): void {
  persistStorageItems(WISHLIST_STORAGE_KEY, items);
}
