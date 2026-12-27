import type { PayloadAction } from '@reduxjs/toolkit';
import type { AddCartItemInput, CartState } from '../types/cart.types';

export function addItem(state: CartState, action: PayloadAction<AddCartItemInput>): void {
  const { slug, quantity = 1 } = action.payload;
  const existing = state.items.find((item) => item.slug === slug);
  if (existing) {
    existing.quantity += quantity;
    if (action.payload.gstRatePercent !== undefined) {
      existing.gstRatePercent = action.payload.gstRatePercent;
    }
    return;
  }
  state.items.push({
    slug: action.payload.slug,
    name: action.payload.name,
    price: action.payload.price,
    image: action.payload.image,
    gstRatePercent: action.payload.gstRatePercent ?? null,
    quantity,
  });
}

export function removeItem(state: CartState, action: PayloadAction<string>): void {
  state.items = state.items.filter((item) => item.slug !== action.payload);
}

export function setQuantity(
  state: CartState,
  action: PayloadAction<{ slug: string; quantity: number }>,
): void {
  const item = state.items.find((entry) => entry.slug === action.payload.slug);
  if (!item) return;
  item.quantity = Math.max(1, action.payload.quantity);
}

export function clearCart(state: CartState): void {
  state.items = [];
}
