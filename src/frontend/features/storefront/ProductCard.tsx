'use client';

import Link from 'next/link';
import { findImageAssetByUrl, type ImageAsset } from '@/common/media';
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
import { formatPrice } from './format';

export interface StorefrontProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  gstRatePercent?: number | null;
  images: string[];
  imageAssets?: ImageAsset[];
  hoverImage?: string | null;
  status?: ProductStatus;
  categories?: { id: string; name: string; slug: string }[];
  color?: { name: string; hex: string } | null;
}

interface ProductCardProps {
  product: StorefrontProduct;
}

function resolveHoverImage(images: string[], hoverImage?: string | null): string | null {
  if (images.length < 2) return null;
  if (hoverImage && images.includes(hoverImage)) return hoverImage;
  return images[1] ?? null;
}

/** Responsive product card with quick add-to-cart. */
export default function ProductCard({ product }: ProductCardProps) {
  const dispatch = useAppDispatch();
  const { trackAddToCart } = useAnalytics();
  const image = product.images[0] ?? '';
  const imageAsset = findImageAssetByUrl(product.imageAssets, image);
  const hoverImage = resolveHoverImage(product.images, product.hoverImage);
  const hoverImageAsset = findImageAssetByUrl(product.imageAssets, hoverImage);
  const { wishlisted, toggle, busy } = useWishlistToggle({
    slug: product.slug,
    name: product.name,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    image,
    imageAsset,
  });

  const purchasable = !product.status || isProductPurchasable(product.status);
  const statusLabel = product.status ? PRODUCT_STATUS_LABELS[product.status] : '';
  const showStatusBadge = product.status !== undefined && product.status !== 'published';

  const handleAdd = () => {
    if (!purchasable) return;
    dispatch(
      addItem({
        slug: product.slug,
        name: product.name,
        price: product.price,
        image,
        imageAsset,
        gstRatePercent: product.gstRatePercent ?? null,
      }),
    );
    trackAddToCart({
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      quantity: 1,
      currency: 'INR',
      category: product.categories?.[0]?.name,
      variant: product.color?.name,
    });
  };

  return (
    <div className="card bg-base-100 border border-base-300 overflow-hidden group">
      <div className="relative aspect-square overflow-hidden bg-base-200">
        <Link href={`/shop/products/${product.slug}`} className="relative block w-full h-full">
          {image ? (
            <>
              <ResponsiveImage
                image={imageAsset ?? image}
                alt={product.name}
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
              />
              {hoverImage && (
                <ResponsiveImage
                  image={hoverImageAsset ?? hoverImage}
                  alt=""
                  aria-hidden="true"
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                  className="absolute inset-0 w-full h-full object-contain opacity-0 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-base-content/30">No image</div>
          )}
        </Link>
        {showStatusBadge && product.status && (
          <Badge
            variant={PRODUCT_STATUS_BADGE[product.status]}
            size="sm"
            className="absolute top-2 left-2 z-10 pointer-events-none"
          >
            {statusLabel}
          </Badge>
        )}
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          className={`btn btn-ghost btn-circle btn-sm absolute top-2 right-2 bg-base-100/80 ${
            wishlisted ? 'text-primary' : 'text-base-content/60'
          }`}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        >
          {busy ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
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
        </button>
      </div>

      <div className="card-body p-4">
        <Link href={`/shop/products/${product.slug}`} className="font-medium hover:text-primary leading-snug">
          {product.name}
        </Link>
        <div className="flex items-center gap-2">
          <span className="font-semibold">{formatPrice(product.price)}</span>
          {product.compareAtPrice != null && product.compareAtPrice > product.price && (
            <span className="text-base-content/50 line-through text-sm">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
        <Button onClick={handleAdd} variant="outline" size="sm" className="mt-1" disabled={!purchasable}>
          {purchasable ? 'Add to Cart' : statusLabel}
        </Button>
      </div>
    </div>
  );
}
