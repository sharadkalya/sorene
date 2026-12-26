import { createSlice } from '@reduxjs/toolkit';
import { addItem, clearCart, removeItem, setQuantity } from '../reducers/cart.reducer';
import { loadCartItems } from '../services/cart.service';
import type { CartState } from '../types/cart.types';

/**
 * Cart is shared client state for the storefront. Items are keyed by product
 * slug; adding an existing item increments its quantity. Persisted to
 * localStorage so a refresh keeps the cart (guest checkout for now).
 */
const initialState: CartState = { items: loadCartItems() };

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: { addItem, clearCart, removeItem, setQuantity },
});

export const cartActions = cartSlice.actions;
export default cartSlice.reducer;
