// The product shape below is what the site already sends to the product page.
// The three fields under "New" are optional. Nothing breaks if they are missing.

import type { ProductDimensions, ProductKeyFeature } from "@/common/product-features";

export type ImageVariant = { url: string; width: number; height: number };

export type ImageAsset = {
  id: string;
  originalUrl: string;
  originalWidth?: number | null;
  originalHeight?: number | null;
  variants?: ImageVariant[];
  placeholder?: string | null;
};

export type Taxon = { id: string; name: string; slug: string; isActive?: boolean };

export type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  imageAssets?: ImageAsset[] | null;
  hoverImage?: string | null;
  categories?: Taxon[];
  collections?: Taxon[];
  /** published, out_of_stock, coming_soon, draft or archived */
  status: string;
  featured?: boolean;
  materialInfo?: string | null;
  manufacturingInfo?: string | null;
  color?: { name: string; hex: string } | null;
  keyFeatures?: ProductKeyFeature[];
  dimensions?: ProductDimensions | null;
  specifications?: { label: string; value: string }[];
  whatsIncluded?: string[];
  deliveryInfo?: string | null;
  returnAllowed?: boolean;
  returnPeriodDays?: number | null;
  exchangeAllowed?: boolean;
  exchangePeriodDays?: number | null;
  warrantyInfo?: string | null;
  faqs?: { question: string; answer: string }[];
  gstRatePercent?: number | null;
  relatedProducts?: string[];
  createdAt?: string;

  // New, optional
  /** One of `images`. It fills the whole frame instead of sitting on white. */
  lifestyleImage?: string | null;
  /** The bag with a transparent background. Turns on the morning to evening section. */
  cutoutImage?: string | null;
  /** The pouch for this bag. Without it, the closest colour in settings is used. */
  pouchImage?: string | null;
};

export type NavLink = { label: string; href: string };

export type StorefrontSettings = {
  heartColor: string;
  shop: {
    title: string;
    note: string;
    noteActive: string;
    showCords: boolean;
    feature: { enabled: boolean; imageUrl: string; alt: string; productSlug: string };
  };
  labels: {
    addToCart: string;
    buyNow: string;
    wishlist: string;
    inWishlist: string;
    comingSoon: string;
    outOfStock: string;
    joinWaitlist: string;
    notifyMe: string;
    taxNote: string;
    related: string;
    favourites: string;
  };
  links: { checkout: string; waitlist: string };
  hint: {
    enabled: boolean;
    title: string;
    line: string;
    wishlistLine: string;
    /** {name} becomes the sender's name. `anonymous` is used when no name is given. */
    messages: { label: string; named: string; anonymous: string }[];
  };
  daylight: { enabled: boolean; words: string[] };
  pouches: { name: string; hex: string; imageUrl: string }[];
  wishlist: { title: string; empty: string };
  cart: { title: string; note: string; empty: string };
  menu: { links: NavLink[] };
  footer: { email: string; instagram: string; pinterest: string; links: NavLink[] };
};
