import type { ImageAsset } from "@/types/storefront";

type Props = {
  src: string;
  alt: string;
  assets?: ImageAsset[] | null;
  sizes?: string;
  className?: string;
  eager?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  style?: React.CSSProperties;
};

/** Returns a usable fallback src and srcSet for a product image asset. */
export function photoSource(src: string, assets?: ImageAsset[] | null) {
  const asset = assets?.find((a) => a.originalUrl === src || a.variants?.some((v) => v.url === src));
  const variants = [...(asset?.variants ?? [])].filter((v) => v.width > 0).sort((a, b) => a.width - b.width);
  const srcSet = variants.length ? variants.map((v) => `${v.url} ${v.width}w`).join(", ") : undefined;
  const fallback = variants.find((v) => v.width >= 640) ?? variants[variants.length - 1];
  return { asset, src: fallback?.url ?? src, srcSet };
}

/** Uses the smaller versions already made for each upload, so phones never load the full file. */
export function Photo({ src, alt, assets, sizes = "100vw", className, eager, fetchPriority, style }: Props) {
  const resolved = photoSource(src, assets);
  const placeholderStyle: React.CSSProperties | undefined = resolved.asset?.placeholder
    ? {
        backgroundImage: `url("${resolved.asset.placeholder}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }
    : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved.src}
      srcSet={resolved.srcSet}
      sizes={resolved.srcSet ? sizes : undefined}
      alt={alt}
      width={resolved.asset?.originalWidth ?? undefined}
      height={resolved.asset?.originalHeight ?? undefined}
      className={className}
      style={placeholderStyle ? { ...placeholderStyle, ...style } : style}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={fetchPriority}
      decoding="async"
    />
  );
}
