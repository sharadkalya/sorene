import type { CartItem } from '../types/cart.types';
import { loadStorageItems, persistStorageItems } from './storage.service';

const CART_STORAGE_KEY = 'sorvene-cart';

export function loadCartItems(): CartItem[] {
  return loadStorageItems<CartItem>(CART_STORAGE_KEY);
}

export function persistCart(items: CartItem[]): void {
  persistStorageItems(CART_STORAGE_KEY, items);
}
