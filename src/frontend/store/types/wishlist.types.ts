export interface WishlistItem {
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
}

export interface WishlistState {
  items: WishlistItem[];
}
