import { getAnalyticsEnvironment } from '@/common/env';
import {
  ANALYTICS_CURRENCY,
  ECOMMERCE_EVENTS,
  HIGH_VALUE_EVENTS,
  type AddPaymentInfoPayload,
  type AddShippingInfoPayload,
  type AddToCartPayload,
  type AnalyticsEventMap,
  type AnalyticsEventName,
  type AnalyticsItem,
  type BeginCheckoutPayload,
  type EcommerceEventName,
  type GA4AnalyticsItem,
  type PaymentFailedPayload,
  type PurchasePayload,
  type RemoveFromCartPayload,
  type ViewCartPayload,
  type ViewItemListPayload,
  type ViewItemPayload,
} from './events';

type DataLayerEvent = Record<string, unknown>;
type DataLayer = DataLayerEvent[];

const PURCHASE_STORAGE_PREFIX = 'sorvene:analytics:purchase:';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createEventId(prefix = 'evt'): string {
  if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function readEventId(payload: unknown): string | undefined {
  if (typeof payload !== 'object' || payload === null) return undefined;
  const value = (payload as { event_id?: unknown }).event_id;
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function isEcommerceEvent(name: AnalyticsEventName): name is EcommerceEventName {
  return (ECOMMERCE_EVENTS as readonly string[]).includes(name);
}

function isHighValueEvent(name: AnalyticsEventName): boolean {
  return (HIGH_VALUE_EVENTS as readonly string[]).includes(name);
}

function getPagePath(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.pathname}${window.location.search}`;
}

function getDataLayer(): DataLayer | null {
  if (typeof window === 'undefined') return null;
  const target = window as unknown as { dataLayer?: unknown };
  if (!Array.isArray(target.dataLayer)) {
    target.dataLayer = [];
  }
  return target.dataLayer as DataLayer;
}

function readSession(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    // Storage can be unavailable in private mode; tracking still falls back to memory.
    return null;
  }
}

function writeSession(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage failures so analytics never breaks checkout.
  }
}

function toGa4Item(item: AnalyticsItem): GA4AnalyticsItem {
  const result: GA4AnalyticsItem = {
    item_id: item.item_id,
    item_name: item.item_name,
    price: item.price,
    quantity: item.quantity ?? 1,
  };
  if (item.category) result.item_category = item.category;
  if (item.variant) result.item_variant = item.variant;
  if (item.index !== undefined) result.index = item.index;
  return result;
}

function toGa4Items(items: AnalyticsItem[]): GA4AnalyticsItem[] {
  return items.map(toGa4Item);
}

/** SSR-safe GTM dataLayer tracker with GA4 e-commerce payload normalization. */
export class AnalyticsTracker {
  init(): void {
    getDataLayer();
  }

  track<K extends AnalyticsEventName>(
    name: K,
    payload: AnalyticsEventMap[K],
  ): string | undefined {
    if (typeof window === 'undefined') return undefined;

    const purchase = name === 'purchase' ? (payload as PurchasePayload) : null;
    if (purchase && this.hasTrackedPurchase(purchase.transaction_id)) {
      return undefined;
    }

    const eventId =
      readEventId(payload) ?? (isHighValueEvent(name) ? createEventId(name) : undefined);
    const ecommerce = isEcommerceEvent(name)
      ? this.buildEcommercePayload(name, payload as AnalyticsEventMap[EcommerceEventName])
      : undefined;
    const custom = isEcommerceEvent(name) ? {} : this.buildCustomPayload(name, payload);

    const dataLayer = getDataLayer();
    if (!dataLayer) return undefined;

    if (ecommerce) {
      dataLayer.push({ ecommerce: null });
    }

    const event: DataLayerEvent = {
      event: name,
      ...(eventId ? { event_id: eventId } : {}),
      ...(ecommerce ? { ecommerce } : {}),
      ...custom,
      environment: getAnalyticsEnvironment(),
      page_path: getPagePath(),
      timestamp: new Date().toISOString(),
    };

    dataLayer.push(event);

    if (purchase) {
      this.markPurchaseTracked(purchase.transaction_id, eventId ?? '1');
    }

    if (process.env.NODE_ENV === 'development') {
      console.info('[analytics]', name, event);
    }

    return eventId;
  }

  trackViewItem(payload: ViewItemPayload): string | undefined {
    return this.track('view_item', payload);
  }

  trackViewItemList(payload: ViewItemListPayload): string | undefined {
    return this.track('view_item_list', payload);
  }

  trackAddToCart(payload: AddToCartPayload): string | undefined {
    return this.track('add_to_cart', payload);
  }

  trackRemoveFromCart(payload: RemoveFromCartPayload): string | undefined {
    return this.track('remove_from_cart', payload);
  }

  trackViewCart(payload: ViewCartPayload): string | undefined {
    return this.track('view_cart', payload);
  }

  trackBeginCheckout(payload: BeginCheckoutPayload): string | undefined {
    return this.track('begin_checkout', payload);
  }

  trackAddShippingInfo(payload: AddShippingInfoPayload): string | undefined {
    return this.track('add_shipping_info', payload);
  }

  trackAddPaymentInfo(payload: AddPaymentInfoPayload): string | undefined {
    return this.track('add_payment_info', payload);
  }

  trackPurchase(payload: PurchasePayload): string | undefined {
    return this.track('purchase', payload);
  }

  private hasTrackedPurchase(transactionId: string): boolean {
    return readSession(`${PURCHASE_STORAGE_PREFIX}${encodeURIComponent(transactionId)}`) !== null;
  }

  private markPurchaseTracked(transactionId: string, eventId: string): void {
    writeSession(`${PURCHASE_STORAGE_PREFIX}${encodeURIComponent(transactionId)}`, eventId);
  }

  private buildEcommercePayload(
    name: EcommerceEventName,
    payload: AnalyticsEventMap[EcommerceEventName],
  ): DataLayerEvent {
    switch (name) {
      case 'view_item': {
        const data = payload as ViewItemPayload;
        const quantity = data.quantity ?? 1;
        return {
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: roundMoney(data.price * quantity),
          items: toGa4Items([{ ...data, quantity }]),
        };
      }
      case 'view_item_list': {
        const data = payload as ViewItemListPayload;
        const items = data.items.map((item) => ({
          ...toGa4Item(item),
          item_list_id: data.list_id,
          item_list_name: data.list_name,
        }));
        return {
          currency: ANALYTICS_CURRENCY,
          items,
        };
      }
      case 'add_to_cart':
      case 'remove_from_cart': {
        const data = payload as AddToCartPayload | RemoveFromCartPayload;
        return {
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: roundMoney(data.price * data.quantity),
          items: toGa4Items([data]),
        };
      }
      case 'view_cart':
      case 'begin_checkout': {
        const data = payload as ViewCartPayload;
        return {
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: data.value,
          items: toGa4Items(data.items),
        };
      }
      case 'add_shipping_info': {
        const data = payload as AddShippingInfoPayload;
        return {
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: data.value,
          items: toGa4Items(data.items),
          ...(data.shipping_tier ? { shipping_tier: data.shipping_tier } : {}),
        };
      }
      case 'add_payment_info': {
        const data = payload as AddPaymentInfoPayload;
        return {
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: data.value,
          items: toGa4Items(data.items),
          ...(data.payment_type ? { payment_type: data.payment_type } : {}),
        };
      }
      case 'purchase': {
        const data = payload as PurchasePayload;
        return {
          transaction_id: data.transaction_id,
          currency: data.currency ?? ANALYTICS_CURRENCY,
          value: data.value,
          items: toGa4Items(data.items),
        };
      }
    }
  }

  private buildCustomPayload(
    name: AnalyticsEventName,
    payload: AnalyticsEventMap[AnalyticsEventName],
  ): DataLayerEvent {
    if (name === 'payment_failed') {
      const data = payload as PaymentFailedPayload;
      return {
        provider: data.provider,
        reason: data.reason,
        value: data.value,
        currency: data.currency,
        items: toGa4Items(data.items),
        ...(data.error_message ? { error_message: data.error_message } : {}),
      };
    }

    const rest = { ...(payload as unknown as Record<string, unknown>) };
    delete rest.event_id;
    return rest;
  }
}

export const analytics = new AnalyticsTracker();
