import type { Product, StorefrontSettings, Taxon } from "@/types/storefront";
import { getKeyFeatureIconPath, type KeyFeatureIconKey } from "@/common/product-features";

export const productHref = (p: { slug: string }) => `/shop/products/${p.slug}`;

export const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const statusOf = (p: Product) => (p.status || "").toLowerCase().replace(/[\s-]+/g, "_");

/** Draft and archived bags never reach a shopper. */
export const isVisible = (p: Product) => ["published", "out_of_stock", "coming_soon"].includes(statusOf(p));

/** A bag can be bought only when it is published and has a real price. */
export const canBuy = (p: Product) => statusOf(p) === "published" && p.price > 0;

export function priceLine(p: Product, s: StorefrontSettings) {
  const status = statusOf(p);
  if (status === "coming_soon") return s.labels.comingSoon;
  if (status === "out_of_stock") return s.labels.outOfStock;
  return p.price > 0 ? money(p.price) : s.labels.comingSoon;
}

export const hoverImageOf = (p: Product) => p.hoverImage || p.images[1] || "";

export const activeTaxa = (list?: Taxon[]) => (list || []).filter((t) => t.isActive !== false);

/** "FORMA" in the panel reads as "Forma" in the shop. Any other spelling is shown exactly as typed. */
export const taxonName = (t: Taxon) =>
  t.name.length > 3 && t.name === t.name.toUpperCase() ? t.name.charAt(0) + t.name.slice(1).toLowerCase() : t.name;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);

/** The pouch set on the bag, or the one whose cord is closest to the bag's colour. */
export function pouchFor(p: Pick<Product, "pouchImage" | "color">, s: StorefrontSettings) {
  if (p.pouchImage) return p.pouchImage;
  if (!s.pouches.length) return "";
  if (!p.color?.hex) return s.pouches[0].imageUrl;
  const c = rgb(p.color.hex);
  const far = (hex: string) => rgb(hex).reduce((sum, v, i) => sum + (v - c[i]) ** 2, 0);
  return [...s.pouches].sort((a, b) => far(a.hex) - far(b.hex))[0].imageUrl;
}

/** A small drawing for each specification, chosen from its name. */
const DRAWINGS: [RegExp, KeyFeatureIconKey][] = [
  [/length|drop/i, "ruler"],
  [/key|latch|clip/i, "key"],
  [/laptop|inch/i, "laptop"],
  [/strap|handle/i, "strap"],
  [/carry|crossbody|shoulder|hand\b/i, "carry"],
  [/pocket|slip/i, "pocket"],
  [/zip|flap|clos|magnet|snap/i, "closure"],
  [/inside|compartment/i, "inside"],
  [/light|soft|material|finish|lining/i, "material"],
];
const drawingFor = (name: string) =>
  getKeyFeatureIconPath(DRAWINGS.find(([re]) => re.test(name))?.[1] || "cord");

export type Detail = { name: string; value: string; drawing: string };

/**
 * Structured dimensions become three large numbers. Every specification and
 * key feature becomes the same small box.
 */
export function detailsOf(p: Product) {
  const specs = p.specifications || [];
  const dimensions = p.dimensions;
  let size: { name: string; n: string; unit: string }[] = [];
  let sizeRow: { label: string; value: string } | undefined;

  if (dimensions) {
    size = [
      ["Length", dimensions.length],
      ["Width", dimensions.width],
      ["Height", dimensions.height],
    ].map(([name, value]) => ({ name: String(name), n: String(value), unit: dimensions.unit }));
  } else {
    sizeRow = specs.find((x) => /^(size|dimensions?)$/i.test(x.label.trim()));
    const m = sizeRow?.value.match(
      /([\d.]+)\s*[×x*]\s*([\d.]+)\s*[×x*]\s*([\d.]+)\s*(cm|mm|inches|inch|in)?/i,
    );
    if (m) {
      size = [
        ["Width", m[1]],
        ["Height", m[2]],
        ["Depth", m[3]],
      ].map(([name, n]) => ({ name, n, unit: m[4] || "cm" }));
    }
  }

  const specRows = specs
    .filter((x) => !(sizeRow && x === sizeRow))
    .map((x) => ({ name: x.label, value: x.value, drawing: drawingFor(x.label) }));
  const featureRows = (p.keyFeatures || []).map((feature) => ({
    name: feature.title,
    value: feature.info,
    drawing: feature.icon ? getKeyFeatureIconPath(feature.icon) : drawingFor(feature.title),
  }));
  const details: Detail[] = [...specRows, ...featureRows].filter((row) => row.name.trim());
  return { size, details };
}

export function returnsLine(p: Product) {
  const r = p.returnAllowed && p.returnPeriodDays ? p.returnPeriodDays : 0;
  const e = p.exchangeAllowed && p.exchangePeriodDays ? p.exchangePeriodDays : 0;
  if (r && r === e) return `Returns and exchanges within ${r} days`;
  return [r && `Returns within ${r} days`, e && `Exchanges within ${e} days`].filter(Boolean).join(". ");
}

export const hintMessage = (m: { named: string; anonymous: string }, name: string) => (name ? m.named.replaceAll("{name}", name) : m.anonymous);
