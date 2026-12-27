import { BRAND_NAME } from '@/common/site';

export interface BrandNameProps {
  className?: string;
}

/** Renders the canonical SORvÈNE wordmark in the same serif face used on the home page. */
export default function BrandName({ className = '' }: BrandNameProps) {
  return (
    <span className={`font-serif font-medium tracking-wider ${className}`}>
      {BRAND_NAME}
    </span>
  );
}
