import type { ImageAsset } from '@/common/media';

export interface WishlistItem {
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  imageAsset?: ImageAsset | null;
}

export interface WishlistState {
  items: WishlistItem[];
}
