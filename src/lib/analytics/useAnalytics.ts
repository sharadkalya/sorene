'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { analytics } from './tracker';
import type {
  AddPaymentInfoPayload,
  AddShippingInfoPayload,
  AddToCartPayload,
  AnalyticsEventMap,
  AnalyticsEventName,
  BagHintRevealPayload,
  BeginCheckoutPayload,
  CheckoutErrorPayload,
  CtaClickPayload,
  EditorialStoryClickPayload,
  FooterLinkClickPayload,
  JoinWaitlistPayload,
  OutboundSocialClickPayload,
  PaymentFailedPayload,
  ProductGalleryInteractionPayload,
  PurchasePayload,
  RemoveFromCartPayload,
  ViewCartPayload,
  ViewItemListPayload,
  ViewItemPayload,
} from './events';

/** Typed analytics helpers bound to the singleton tracker. */
export function useAnalytics() {
  const trackEvent = useCallback(
    <K extends AnalyticsEventName>(name: K, payload: AnalyticsEventMap[K]) =>
      analytics.track(name, payload),
    [],
  );
  const trackViewItem = useCallback(
    (payload: ViewItemPayload) => analytics.track('view_item', payload),
    [],
  );
  const trackViewItemList = useCallback(
    (payload: ViewItemListPayload) => analytics.track('view_item_list', payload),
    [],
  );
  const trackAddToCart = useCallback(
    (payload: AddToCartPayload) => analytics.track('add_to_cart', payload),
    [],
  );
  const trackRemoveFromCart = useCallback(
    (payload: RemoveFromCartPayload) => analytics.track('remove_from_cart', payload),
    [],
  );
  const trackViewCart = useCallback(
    (payload: ViewCartPayload) => analytics.track('view_cart', payload),
    [],
  );
  const trackBeginCheckout = useCallback(
    (payload: BeginCheckoutPayload) => analytics.track('begin_checkout', payload),
    [],
  );
  const trackAddShippingInfo = useCallback(
    (payload: AddShippingInfoPayload) => analytics.track('add_shipping_info', payload),
    [],
  );
  const trackAddPaymentInfo = useCallback(
    (payload: AddPaymentInfoPayload) => analytics.track('add_payment_info', payload),
    [],
  );
  const trackPurchase = useCallback(
    (payload: PurchasePayload) => analytics.track('purchase', payload),
    [],
  );
  const trackJoinWaitlist = useCallback(
    (payload: JoinWaitlistPayload) => analytics.track('join_waitlist', payload),
    [],
  );
  const trackBagHintReveal = useCallback(
    (payload: BagHintRevealPayload) => analytics.track('bag_hint_reveal', payload),
    [],
  );
  const trackEditorialStoryClick = useCallback(
    (payload: EditorialStoryClickPayload) => analytics.track('editorial_story_click', payload),
    [],
  );
  const trackOutboundSocialClick = useCallback(
    (payload: OutboundSocialClickPayload) => analytics.track('outbound_social_click', payload),
    [],
  );
  const trackCtaClick = useCallback(
    (payload: CtaClickPayload) => analytics.track('cta_click', payload),
    [],
  );
  const trackFooterLinkClick = useCallback(
    (payload: FooterLinkClickPayload) => analytics.track('footer_link_click', payload),
    [],
  );
  const trackProductGalleryInteraction = useCallback(
    (payload: ProductGalleryInteractionPayload) =>
      analytics.track('product_gallery_interaction', payload),
    [],
  );
  const trackCheckoutError = useCallback(
    (payload: CheckoutErrorPayload) => analytics.track('checkout_error', payload),
    [],
  );
  const trackPaymentFailed = useCallback(
    (payload: PaymentFailedPayload) => analytics.track('payment_failed', payload),
    [],
  );

  return useMemo(
    () => ({
      trackEvent,
      trackViewItem,
      trackViewItemList,
      trackAddToCart,
      trackRemoveFromCart,
      trackViewCart,
      trackBeginCheckout,
      trackAddShippingInfo,
      trackAddPaymentInfo,
      trackPurchase,
      trackJoinWaitlist,
      trackBagHintReveal,
      trackEditorialStoryClick,
      trackOutboundSocialClick,
      trackCtaClick,
      trackFooterLinkClick,
      trackProductGalleryInteraction,
      trackCheckoutError,
      trackPaymentFailed,
    }),
    [
      trackEvent,
      trackViewItem,
      trackViewItemList,
      trackAddToCart,
      trackRemoveFromCart,
      trackViewCart,
      trackBeginCheckout,
      trackAddShippingInfo,
      trackAddPaymentInfo,
      trackPurchase,
      trackJoinWaitlist,
      trackBagHintReveal,
      trackEditorialStoryClick,
      trackOutboundSocialClick,
      trackCtaClick,
      trackFooterLinkClick,
      trackProductGalleryInteraction,
      trackCheckoutError,
      trackPaymentFailed,
    ],
  );
}

interface TrackPageViewOptions {
  enabled?: boolean;
  once?: boolean;
}

/** Fires an event once per unique payload when the component mounts or the payload changes. */
export function useTrackPageView<K extends AnalyticsEventName>(
  event: K,
  payload: AnalyticsEventMap[K],
  options: TrackPageViewOptions = {},
): void {
  const enabled = options.enabled ?? true;
  const once = options.once ?? false;
  const lastSignatureRef = useRef<string | null>(null);
  const firedRef = useRef(false);
  const signature = JSON.stringify([event, payload]);

  useEffect(() => {
    if (!enabled || (once && firedRef.current) || lastSignatureRef.current === signature) return;
    firedRef.current = true;
    lastSignatureRef.current = signature;
    analytics.track(event, payload);
  }, [enabled, event, once, payload, signature]);
}
