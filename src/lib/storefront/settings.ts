import type { StorefrontSettings } from "@/types/storefront";

/**
 * Starting values only. The real values are saved from the admin panel and
 * merged over these, so a field that was never saved still has something to show.
 */
export const defaultSettings: StorefrontSettings = {
  heartColor: "#C8102E",
  shop: {
    title: "All bags",
    note: "Pull a cord to see one colour.",
    noteActive: "Pull the cord again to see every colour.",
    showCords: true,
    feature: { enabled: false, imageUrl: "", alt: "", productSlug: "" },
  },
  labels: {
    addToCart: "Add to cart",
    buyNow: "Buy now",
    wishlist: "Wishlist",
    inWishlist: "In wishlist",
    comingSoon: "Coming soon",
    outOfStock: "Sold out for now",
    joinWaitlist: "Join the waitlist",
    notifyMe: "Tell me when it is back",
    taxNote: "Taxes and shipping included",
    related: "You may also like",
    favourites: "Our favourites",
  },
  links: { checkout: "/checkout", waitlist: "/#waitlist" },
  hint: {
    enabled: true,
    title: "Drop a hint",
    line: "Let them know you want it.",
    wishlistLine: "Send this list on WhatsApp.",
    messages: [
      { label: "Subtle", named: "{name} has been thinking about this one.", anonymous: "Someone you love has been thinking about this one." },
      { label: "Playful", named: "A little bird says {name} would love this.", anonymous: "A little bird says someone you love would love this." },
      { label: "Very clear", named: "{name} wants this bag. Now you know.", anonymous: "Someone you love wants this bag. Now you know." },
    ],
  },
  daylight: { enabled: true, words: ["Morning light", "Afternoon light", "Golden hour", "Evening light"] },
  pouches: [
    { name: "Olive", hex: "#5B5F3C", imageUrl: "/storefront/pouches/olive.webp" },
    { name: "Cherry", hex: "#7A1B2A", imageUrl: "/storefront/pouches/cherry.webp" },
    { name: "Taupe", hex: "#A79A88", imageUrl: "/storefront/pouches/taupe.webp" },
    { name: "Black", hex: "#24201E", imageUrl: "/storefront/pouches/black.webp" },
    { name: "Dark blue", hex: "#2B3C66", imageUrl: "/storefront/pouches/dark-blue.webp" },
    { name: "Tan", hex: "#C08D56", imageUrl: "/storefront/pouches/tan.webp" },
    { name: "Caramel", hex: "#AC6437", imageUrl: "/storefront/pouches/caramel.webp" },
    { name: "Dark brown", hex: "#4A2F22", imageUrl: "/storefront/pouches/dark-brown.webp" },
  ],
  wishlist: { title: "Your wishlist", empty: "Touch the heart on a bag to keep it here." },
  cart: { title: "Your cart", note: "Each one leaves in its own pouch.", empty: "Nothing here yet." },
  menu: {
    links: [
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Account", href: "/account" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Contact", href: "/contact" },
    ],
  },
  footer: {
    email: "hello@sorvenestudio.com",
    instagram: "https://www.instagram.com/sorvenestudio",
    pinterest: "https://pin.it/XHAUaCqAA",
    links: [
      { label: "Shop all", href: "/shop" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "FAQs", href: "/faq" },
      { label: "Shipping", href: "/shipping" },
      { label: "Returns", href: "/returns" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Links typed in admin may only be site paths, web, mail or phone links. */
const safeUrl = (v: string) => (/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(v.trim()) ? v.trim() : "");
const URL_KEYS = new Set(["href", "imageUrl", "instagram", "pinterest", "checkout", "waitlist"]);

function merge(base: unknown, saved: unknown, key = ""): unknown {
  if (Array.isArray(base)) {
    if (!Array.isArray(saved)) return base;
    const sample = base[0];
    return saved
      .map((item) => (isObject(sample) ? (isObject(item) ? merge(blank(sample), item) : null) : typeof item === typeof sample ? item : null))
      .filter((item) => item !== null);
  }
  if (isObject(base)) {
    if (!isObject(saved)) return base;
    return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, merge(v, saved[k], k)]));
  }
  if (typeof saved !== typeof base) return base;
  if (typeof saved === "string") {
    if (URL_KEYS.has(key)) return safeUrl(saved);
    if (key === "hex" || key === "heartColor") return /^#[0-9a-f]{6}$/i.test(saved.trim()) ? saved.trim() : base;
  }
  return saved;
}

const blank = (sample: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, k === "hex" ? "#A79A88" : typeof v === "string" ? "" : v]));

/** Use this both when reading saved settings and before saving them. Unknown keys are dropped. */
export function withDefaults(saved: unknown): StorefrontSettings {
  return merge(defaultSettings, saved) as StorefrontSettings;
}
