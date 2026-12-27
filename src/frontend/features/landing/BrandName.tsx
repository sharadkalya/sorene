import { BRAND_NAME } from '@/common/site';

interface BrandNameProps {
  className?: string;
}

export default function BrandName({ className = '' }: BrandNameProps) {
  return (
    <span className={`font-serif font-medium tracking-wider ${className}`}>
      {BRAND_NAME}
    </span>
  );
}
