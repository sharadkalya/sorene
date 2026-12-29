import type { ImageAsset } from '@/common/media';

export interface CartItem {
  slug: string;
  name: string;
  price: number;
  image: string;
  imageAsset?: ImageAsset | null;
  gstRatePercent?: number | null;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export type AddCartItemInput = Omit<CartItem, 'quantity'> & { quantity?: number };
