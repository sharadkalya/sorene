import type { ImageAsset } from "@/types/storefront";

type Props = { src: string; alt: string; assets?: ImageAsset[] | null; sizes?: string; className?: string; eager?: boolean; style?: React.CSSProperties };

/** Uses the smaller versions already made for each upload, so phones never load the full file. */
export function Photo({ src, alt, assets, sizes = "100vw", className, eager, style }: Props) {
  const asset = assets?.find((a) => a.originalUrl === src || a.variants?.some((v) => v.url === src));
  const srcSet = asset?.variants?.length ? asset.variants.map((v) => `${v.url} ${v.width}w`).join(", ") : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined} alt={alt} className={className} style={style} loading={eager ? "eager" : "lazy"} decoding="async" />
  );
}
