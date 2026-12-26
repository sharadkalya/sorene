import { cartActions } from '../slices/cart.slice';

/** Synchronous cart action creators. Async thunks for cart go here too. */
export const { addItem, clearCart, removeItem, setQuantity } = cartActions;
