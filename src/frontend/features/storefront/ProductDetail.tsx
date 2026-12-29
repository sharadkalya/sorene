'use client';

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import Fullscreen from 'yet-another-react-lightbox/plugins/fullscreen';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';

import { findImageAssetByUrl, type ImageAsset } from '@/common/media';
import { INCLUSIVE_PRICE_NOTE } from '@/common/pricing';
import { isProductPurchasable, type ProductStatus } from '@/common/product-status';
import { useAppDispatch } from '@/frontend/store/hooks';
import { addItem } from '@/frontend/store/actions/cart.actions';
import Button from '@/frontend/components/Button';
import Badge from '@/frontend/components/Badge';
import ResponsiveImage from '@/frontend/components/ResponsiveImage';
import {
  PRODUCT_STATUS_BADGE,
  PRODUCT_STATUS_LABELS,
} from '@/frontend/features/catalog/product-status';
import { useWishlistToggle } from '@/frontend/features/wishlist/useWishlistToggle';
import { useAnalytics } from '@/lib/analytics/useAnalytics';
import ProductCard, { type StorefrontProduct } from './ProductCard';
import { formatPrice } from './format';
import { buildProductLightboxSlides } from './product-gallery';

interface FacetItem {
  id: string;
  name: string;
  slug: string;
}

interface ProductDetailData {
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  gstRatePercent?: number | null;
  images: string[];
  imageAssets?: ImageAsset[];
  categories: FacetItem[];
  collections: FacetItem[];
  materialInfo?: string;
  manufacturingInfo?: string;
  color?: { name: string; hex: string } | null;
  status?: ProductStatus;
  keyFeatures?: string[];
  specifications?: { label: string; value: string }[];
  whatsIncluded?: string[];
  deliveryInfo?: string;
  returnAllowed?: boolean;
  returnPeriodDays?: number | null;
  exchangeAllowed?: boolean;
  exchangePeriodDays?: number | null;
  warrantyInfo?: string;
  faqs?: { question: string; answer: string }[];
}

function formatPeriod(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

interface ProductDetailProps {
  product: ProductDetailData;
  related: StorefrontProduct[];
}

interface LightboxZoomRef {
  zoom: number;
  minZoom: number;
  maxZoom: number;
  offsetX: number;
  offsetY: number;
  disabled: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  changeZoom: (targetZoom: number, rapid?: boolean, dx?: number, dy?: number) => void;
}

/** Product detail page with a zoomable lightbox gallery and add-to-cart. */
export default function ProductDetail({ product, related }: ProductDetailProps) {
  const dispatch = useAppDispatch();
  const { trackAddToCart, trackProductGalleryInteraction } = useAnalytics();
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [galleryDragOffset, setGalleryDragOffset] = useState(0);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const zoomRef = useRef<LightboxZoomRef | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const gallerySwipeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    horizontal: boolean;
  } | null>(null);
  const suppressGalleryOpenRef = useRef(false);
  const firstImage = product.images[0] ?? '';
  const firstImageAsset = findImageAssetByUrl(product.imageAssets, firstImage);
  const { wishlisted, toggle, busy } = useWishlistToggle({
    slug: product.slug,
    name: product.name,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    image: firstImage,
    imageAsset: firstImageAsset,
  });

  const slides = buildProductLightboxSlides(product.images, product.imageAssets, product.name);
  const savings =
    product.compareAtPrice != null && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : null;
  const purchasable = !product.status || isProductPurchasable(product.status);
  const statusLabel = product.status ? PRODUCT_STATUS_LABELS[product.status] : '';
  const keyFeatures = (product.keyFeatures ?? []).filter((item) => item.trim().length > 0);
  const specifications = (product.specifications ?? []).filter(
    (item) => item.label.trim().length > 0 && item.value.trim().length > 0,
  );
  const whatsIncluded = (product.whatsIncluded ?? []).filter((item) => item.trim().length > 0);
  const deliveryInfo = product.deliveryInfo?.trim() ?? '';
  const warrantyInfo = product.warrantyInfo?.trim() ?? '';
  const faqs = (product.faqs ?? []).filter(
    (faq) => faq.question.trim().length > 0 && faq.answer.trim().length > 0,
  );
  const showReturn = Boolean(product.returnAllowed);
  const showExchange = Boolean(product.exchangeAllowed);
  const hasPolicies =
    Boolean(deliveryInfo) || showReturn || showExchange || Boolean(warrantyInfo);
  const hasAdditionalInfo =
    keyFeatures.length > 0 ||
    specifications.length > 0 ||
    whatsIncluded.length > 0 ||
    faqs.length > 0 ||
    hasPolicies;

  const handleImagePointerDown = (event: ReactPointerEvent<HTMLImageElement>) => {
    if (event.isPrimary === false) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const zoom = zoomRef.current;
    if (!zoom || zoom.disabled) return;

    const delay = event.pointerType === 'touch' ? 300 : 500;
    const last = lastTapRef.current;
    const isDoubleTap =
      last !== null &&
      event.timeStamp - last.time < delay &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < 30;

    if (!isDoubleTap) {
      lastTapRef.current = { time: event.timeStamp, x: event.clientX, y: event.clientY };
      return;
    }

    lastTapRef.current = null;

    if (zoom.zoom > 1) {
      zoom.changeZoom(zoom.minZoom, false);
      return;
    }

    const targetZoom = Math.min(zoom.maxZoom, zoom.zoom * 2);
    if (targetZoom <= zoom.zoom) return;

    const container = event.currentTarget.closest<HTMLElement>('.yarl__container');
    const rect = container?.getBoundingClientRect();
    const dx = rect ? event.clientX - rect.left - rect.width / 2 : 0;
    const dy = rect ? event.clientY - rect.top - rect.height / 2 : 0;
    zoom.changeZoom(targetZoom, false, dx, dy);
  };

  const handleAdd = () => {
    if (!purchasable) return;
    dispatch(
      addItem({
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: firstImage,
        imageAsset: firstImageAsset,
        gstRatePercent: product.gstRatePercent ?? null,
        quantity,
      }),
    );
    trackAddToCart({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity,
      currency: 'INR',
      category: product.categories[0]?.name,
      variant: product.color?.name,
    });
  };

  const handleGalleryOpen = () => {
    if (suppressGalleryOpenRef.current) {
      suppressGalleryOpenRef.current = false;
      return;
    }
    setLightboxOpen(true);
    trackProductGalleryInteraction({
      item_id: product.slug,
      item_name: product.name,
      action: 'open',
      image_index: activeIndex,
      image_count: product.images.length,
    });
  };

  const handleImageSelect = (index: number) => {
    if (index === activeIndex || index < 0 || index >= product.images.length) return;
    setActiveIndex(index);
    trackProductGalleryInteraction({
      item_id: product.slug,
      item_name: product.name,
      action: 'change',
      image_index: index,
      image_count: product.images.length,
    });
  };

  const handlePreviousImage = () => {
    if (product.images.length < 2) return;
    handleImageSelect((activeIndex - 1 + product.images.length) % product.images.length);
  };

  const handleNextImage = () => {
    if (product.images.length < 2) return;
    handleImageSelect((activeIndex + 1) % product.images.length);
  };

  const handleGalleryPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.isPrimary === false) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    gallerySwipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      horizontal: false,
    };
  };

  const handleGalleryPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = gallerySwipeRef.current;
    if (!start || start.pointerId !== event.pointerId || product.images.length < 2) return;

    const deltaX = event.clientX - start.startX;
    const deltaY = event.clientY - start.startY;
    if (!start.horizontal) {
      if (Math.abs(deltaX) < 8 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      start.horizontal = true;
      setIsDraggingGallery(true);
    }

    let offset = deltaX;
    if (
      (activeIndex === 0 && offset > 0) ||
      (activeIndex === product.images.length - 1 && offset < 0)
    ) {
      offset *= 0.25;
    }
    setGalleryDragOffset(offset);
  };

  const handleGalleryPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = gallerySwipeRef.current;
    gallerySwipeRef.current = null;
    setIsDraggingGallery(false);
    setGalleryDragOffset(0);
    if (!start || start.pointerId !== event.pointerId || product.images.length < 2) return;

    const deltaX = event.clientX - start.startX;
    const deltaY = event.clientY - start.startY;
    if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    suppressGalleryOpenRef.current = true;
    window.setTimeout(() => {
      suppressGalleryOpenRef.current = false;
    }, 0);

    if (deltaX < 0) {
      handleNextImage();
    } else {
      handlePreviousImage();
    }
  };

  const handleGalleryPointerCancel = () => {
    gallerySwipeRef.current = null;
    setIsDraggingGallery(false);
    setGalleryDragOffset(0);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <nav className="text-sm breadcrumbs mb-6">
        <ul>
          <li><Link href="/" className="text-base-content/60">Home</Link></li>
          <li><Link href="/shop" className="text-base-content/60">Shop</Link></li>
          <li>{product.name}</li>
        </ul>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Gallery */}
        <div>
          <div
            className="relative aspect-square rounded-xl overflow-hidden bg-base-200 border border-base-300 touch-pan-y"
            onPointerDown={handleGalleryPointerDown}
            onPointerMove={handleGalleryPointerMove}
            onPointerUp={handleGalleryPointerUp}
            onPointerCancel={handleGalleryPointerCancel}
          >
            <div className="h-full w-full overflow-hidden">
              {product.images.length > 0 ? (
                <div
                  className={`flex h-full w-full ${
                    isDraggingGallery ? '' : 'transition-transform duration-300 ease-out'
                  }`}
                  style={{
                    transform: `translateX(calc(${-activeIndex * 100}% + ${galleryDragOffset}px))`,
                  }}
                >
                  {product.images.map((image, index) => (
                    <div key={image} className="h-full w-full shrink-0 basis-full">
                      <ResponsiveImage
                        image={findImageAssetByUrl(product.imageAssets, image) ?? image}
                        alt={index === activeIndex ? product.name : ''}
                        aria-hidden={index === activeIndex ? undefined : true}
                        sizes="(min-width: 768px) 50vw, 100vw"
                        priority={index === 0}
                        loading={Math.abs(index - activeIndex) <= 1 ? 'eager' : 'lazy'}
                        draggable={false}
                        className="w-full h-full object-contain select-none"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-base-content/30">No image</div>
              )}
            </div>

            <button
              type="button"
              onClick={handleGalleryOpen}
              className="absolute inset-0 cursor-zoom-in"
              aria-label="Open image viewer"
            />

            {product.images.length > 1 && (
              <>
                <Button
                  type="button"
                  onClick={handlePreviousImage}
                  variant="outline"
                  size="sm"
                  shape="circle"
                  className="absolute left-3 top-1/2 z-10 -translate-y-1/2 bg-base-100/85"
                  aria-label="Previous image"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </Button>
                <Button
                  type="button"
                  onClick={handleNextImage}
                  variant="outline"
                  size="sm"
                  shape="circle"
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 bg-base-100/85"
                  aria-label="Next image"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </Button>
              </>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto">
              {product.images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => handleImageSelect(index)}
                  className={`w-20 h-20 shrink-0 rounded-lg overflow-hidden border-2 bg-base-200 ${
                    index === activeIndex ? 'border-primary' : 'border-base-300'
                  }`}
                >
                  <ResponsiveImage
                    image={findImageAssetByUrl(product.imageAssets, image) ?? image}
                    alt=""
                    sizes="80px"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold">{product.name}</h1>
            {product.status && product.status !== 'published' && (
              <Badge variant={PRODUCT_STATUS_BADGE[product.status]}>
                {PRODUCT_STATUS_LABELS[product.status]}
              </Badge>
            )}
          </div>

          <div className="flex items-baseline gap-3 mt-3">
            <span className="text-2xl font-semibold">{formatPrice(product.price)}</span>
            {product.compareAtPrice != null && product.compareAtPrice > product.price && (
              <>
                <span className="text-lg text-base-content/50 line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
                <Badge variant="secondary">{savings}% off</Badge>
              </>
            )}
          </div>
          <p className="text-xs text-base-content/60 mt-2">{INCLUSIVE_PRICE_NOTE}</p>
          <p className="text-xs text-base-content/60 mt-1">Shipping timeline: 3-5 working days</p>

          {product.color && (
            <div className="flex items-center gap-2 mt-4 text-sm">
              <span className="text-base-content/60">Color</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-base-300 bg-base-100 px-3 py-1">
                <span
                  className="h-4 w-4 rounded-full border border-base-300"
                  style={{ backgroundColor: product.color.hex }}
                  aria-hidden="true"
                />
                <span className="font-medium">{product.color.name}</span>
              </span>
            </div>
          )}

          {(product.categories.length > 0 || product.collections.length > 0) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {product.categories.map((category) => (
                <Badge key={category.id} as="a" href={`/shop/categories/${category.slug}`} variant="outline">
                  {category.name}
                </Badge>
              ))}
              {product.collections.map((collection) => (
                <Badge key={collection.id} as="a" href={`/shop/collections/${collection.slug}`} variant="outline">
                  {collection.name}
                </Badge>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center gap-3">
            <div className="join">
              <Button
                variant="outline"
                className="join-item"
                onClick={() => setQuantity((qty) => Math.max(1, qty - 1))}
                aria-label="Decrease quantity"
              >
                −
              </Button>
              <span className="join-item px-4 flex items-center">{quantity}</span>
              <Button
                variant="outline"
                className="join-item"
                onClick={() => setQuantity((qty) => qty + 1)}
                aria-label="Increase quantity"
              >
                +
              </Button>
            </div>
            <Button onClick={handleAdd} variant="primary" className="flex-1" disabled={!purchasable}>
              {purchasable ? 'Add to Cart' : statusLabel}
            </Button>
            <Button
              onClick={toggle}
              variant="ghost"
              shape="circle"
              disabled={busy}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              {busy ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`h-5 w-5 ${wishlisted ? 'text-primary' : ''}`}
                  fill={wishlisted ? 'currentColor' : 'none'}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              )}
            </Button>
          </div>

          {product.description.trim() && (
            <>
              <div className="divider my-6">Details</div>
              <p className="text-base-content/80 whitespace-pre-line leading-relaxed">{product.description}</p>
            </>
          )}

          {(product.materialInfo || product.manufacturingInfo) && (
            <div className="card bg-base-200/50 border border-base-300 mt-6">
              <div className="card-body gap-4">
                <h2 className="text-lg font-semibold">Material & care</h2>
                {product.materialInfo && (
                  <div>
                    <p className="text-sm font-medium mb-1">Material</p>
                    <p className="text-sm text-base-content/70 whitespace-pre-line">{product.materialInfo}</p>
                  </div>
                )}
                {product.manufacturingInfo && (
                  <div>
                    <p className="text-sm font-medium mb-1">Manufacturing</p>
                    <p className="text-sm text-base-content/70 whitespace-pre-line">{product.manufacturingInfo}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {hasAdditionalInfo && (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {keyFeatures.length > 0 && (
            <section className="card bg-base-200/50 border border-base-300">
              <div className="card-body gap-3">
                <h2 className="text-lg font-semibold">Key features</h2>
                <ul className="list-disc pl-5 space-y-1 text-sm text-base-content/70">
                  {keyFeatures.map((feature, index) => (
                    <li key={`${feature}-${index}`}>{feature}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {whatsIncluded.length > 0 && (
            <section className="card bg-base-200/50 border border-base-300">
              <div className="card-body gap-3">
                <h2 className="text-lg font-semibold">What&apos;s included</h2>
                <ul className="list-disc pl-5 space-y-1 text-sm text-base-content/70">
                  {whatsIncluded.map((item, index) => (
                    <li key={`${item}-${index}`}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {specifications.length > 0 && (
            <section className="card bg-base-200/50 border border-base-300 md:col-span-2">
              <div className="card-body gap-3">
                <h2 className="text-lg font-semibold">Specifications</h2>
                <dl className="divide-y divide-base-300 text-sm">
                  {specifications.map((specification, index) => (
                    <div
                      key={`${specification.label}-${index}`}
                      className="grid grid-cols-1 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-1 py-2"
                    >
                      <dt className="text-base-content/60">{specification.label}</dt>
                      <dd className="whitespace-pre-line">{specification.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          )}

          {hasPolicies && (
            <section className="card bg-base-200/50 border border-base-300">
              <div className="card-body gap-4">
                <h2 className="text-lg font-semibold">Delivery & policies</h2>
                {deliveryInfo && (
                  <div>
                    <h3 className="text-sm font-medium mb-1">Delivery</h3>
                    <p className="text-sm text-base-content/70 whitespace-pre-line">{deliveryInfo}</p>
                  </div>
                )}
                {(showReturn || showExchange) && (
                  <div>
                    <h3 className="text-sm font-medium mb-2">Returns & exchanges</h3>
                    <dl className="flex flex-col gap-2 text-sm">
                      {showReturn && (
                        <div className="flex flex-wrap gap-x-2 gap-y-1">
                          <dt className="text-base-content/60">Returns</dt>
                          <dd>
                            {product.returnPeriodDays != null
                              ? `Accepted within ${formatPeriod(product.returnPeriodDays)}`
                              : 'Accepted'}
                          </dd>
                        </div>
                      )}
                      {showExchange && (
                        <div className="flex flex-wrap gap-x-2 gap-y-1">
                          <dt className="text-base-content/60">Exchanges</dt>
                          <dd>
                            {product.exchangePeriodDays != null
                              ? `Accepted within ${formatPeriod(product.exchangePeriodDays)}`
                              : 'Accepted'}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
                {warrantyInfo && (
                  <div>
                    <h3 className="text-sm font-medium mb-1">Warranty</h3>
                    <p className="text-sm text-base-content/70 whitespace-pre-line">{warrantyInfo}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {faqs.length > 0 && (
            <section className="card bg-base-200/50 border border-base-300 md:col-span-2">
              <div className="card-body gap-3">
                <h2 className="text-lg font-semibold">FAQs</h2>
                <div className="flex flex-col gap-3">
                  {faqs.map((faq, index) => (
                    <details
                      key={`${faq.question}-${index}`}
                      className="collapse collapse-arrow border border-base-300 bg-base-100"
                    >
                      <summary className="collapse-title text-base font-medium">
                        {faq.question}
                      </summary>
                      <div className="collapse-content text-sm text-base-content/70 whitespace-pre-line">
                        <p>{faq.answer}</p>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold mb-6">You may also like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={activeIndex}
        slides={slides}
        plugins={[Zoom, Thumbnails, Fullscreen]}
        zoom={{ ref: zoomRef, maxZoomPixelRatio: 1, doubleClickDelay: 0, doubleTapDelay: 0 }}
        carousel={{ imageProps: { onPointerDown: handleImagePointerDown } }}
      />
    </div>
  );
}
