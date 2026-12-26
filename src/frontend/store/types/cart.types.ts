export interface CartItem {
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
}

export type AddCartItemInput = Omit<CartItem, 'quantity'> & { quantity?: number };
