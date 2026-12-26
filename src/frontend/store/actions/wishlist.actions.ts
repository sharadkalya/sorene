import { wishlistActions } from '../slices/wishlist.slice';

/** Synchronous wishlist action creators. Async thunks for wishlist go here too. */
export const { clearWishlist, removeItem, toggleItem } = wishlistActions;
