export const ANALYTICS_CURRENCY = 'INR' as const;
export type AnalyticsCurrency = typeof ANALYTICS_CURRENCY;

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity?: number;
  category?: string;
  variant?: string;
  index?: number;
}

export interface AnalyticsCartItem extends AnalyticsItem {
  quantity: number;
}

export interface GA4AnalyticsItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  item_category?: string;
  item_variant?: string;
  item_list_id?: string;
  item_list_name?: string;
  index?: number;
}

export interface ViewItemPayload {
  item_id: string;
  item_name: string;
  price: number;
  currency: AnalyticsCurrency;
  category?: string;
  variant?: string;
  quantity?: number;
}

export interface ViewItemListPayload {
  list_id: string;
  list_name: string;
  items: AnalyticsItem[];
}

export interface AddToCartPayload {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  currency: AnalyticsCurrency;
  category?: string;
  variant?: string;
}

export type RemoveFromCartPayload = AddToCartPayload;

export interface ViewCartPayload {
  value: number;
  currency: AnalyticsCurrency;
  items: AnalyticsCartItem[];
}

export interface BeginCheckoutPayload extends ViewCartPayload {
  event_id?: string;
}

export interface AddShippingInfoPayload extends ViewCartPayload {
  shipping_tier?: string;
}

export interface AddPaymentInfoPayload extends ViewCartPayload {
  payment_type?: string;
}

export interface PurchasePayload extends ViewCartPayload {
  transaction_id: string;
  event_id?: string;
}

export type WaitlistMethod = 'email' | 'whatsapp' | 'both';

export interface JoinWaitlistPayload {
  method: WaitlistMethod;
  has_email: boolean;
  has_whatsapp: boolean;
  event_id?: string;
}

export interface BagHintRevealPayload {
  bag_type: string;
  bag_colour: string;
  bag_cord: string;
}

export interface EditorialStoryClickPayload {
  link_text: string;
  link_target: string;
  location: string;
}

export interface OutboundSocialClickPayload {
  platform: 'instagram' | 'pinterest' | 'email';
  link_url: string;
  location: string;
}

export interface CtaClickPayload {
  cta_text: string;
  cta_target: string;
  location: string;
}

export interface FooterLinkClickPayload {
  link_text: string;
  link_href: string;
  location: string;
}

export interface ProductGalleryInteractionPayload {
  item_id: string;
  item_name: string;
  action: 'open' | 'change';
  image_index: number;
  image_count: number;
}

export type CheckoutErrorStep = 'auth' | 'address' | 'payment' | 'verify' | 'order';

export interface CheckoutErrorPayload {
  step: CheckoutErrorStep;
  error_message?: string;
}

export type PaymentFailureReason = 'dismissed' | 'init_failed' | 'verification_failed';

export interface PaymentFailedPayload {
  provider: string;
  reason: PaymentFailureReason;
  value: number;
  currency: AnalyticsCurrency;
  items: AnalyticsItem[];
  error_message?: string;
}

export interface AnalyticsEventMap {
  view_item: ViewItemPayload;
  view_item_list: ViewItemListPayload;
  add_to_cart: AddToCartPayload;
  remove_from_cart: RemoveFromCartPayload;
  view_cart: ViewCartPayload;
  begin_checkout: BeginCheckoutPayload;
  add_shipping_info: AddShippingInfoPayload;
  add_payment_info: AddPaymentInfoPayload;
  purchase: PurchasePayload;
  join_waitlist: JoinWaitlistPayload;
  bag_hint_reveal: BagHintRevealPayload;
  editorial_story_click: EditorialStoryClickPayload;
  outbound_social_click: OutboundSocialClickPayload;
  cta_click: CtaClickPayload;
  footer_link_click: FooterLinkClickPayload;
  product_gallery_interaction: ProductGalleryInteractionPayload;
  checkout_error: CheckoutErrorPayload;
  payment_failed: PaymentFailedPayload;
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export type PageViewEventName = 'view_item' | 'view_item_list' | 'view_cart';

export type EcommerceEventName =
  | 'view_item'
  | 'view_item_list'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'add_shipping_info'
  | 'add_payment_info'
  | 'purchase';

export const ECOMMERCE_EVENTS: readonly EcommerceEventName[] = [
  'view_item',
  'view_item_list',
  'add_to_cart',
  'remove_from_cart',
  'view_cart',
  'begin_checkout',
  'add_shipping_info',
  'add_payment_info',
  'purchase',
];

export const HIGH_VALUE_EVENTS: readonly AnalyticsEventName[] = [
  'begin_checkout',
  'purchase',
  'join_waitlist',
];

export type AnalyticsEvent = {
  [Name in AnalyticsEventName]: {
    event: Name;
    payload: AnalyticsEventMap[Name];
  };
}[AnalyticsEventName];
