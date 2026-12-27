import {
  calculateInclusiveGstLines,
  INCLUSIVE_PRICE_NOTE,
  resolveGstRatePercent,
  type SupplyType,
} from '@/common/pricing';
import { formatPrice } from './format';

interface GstBreakdownItem {
  totalPrice: number;
  gstRatePercent?: number | null;
}

interface GstBreakdownTax {
  taxableValuePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  totalPaise: number;
  supplyType?: SupplyType;
}

interface GstBreakdownProps {
  total: number;
  items?: GstBreakdownItem[];
  tax?: GstBreakdownTax;
  className?: string;
}

/** GST breakdown for a final price that already includes applicable GST and shipping. */
export default function GstBreakdown({ total, items, tax, className = '' }: GstBreakdownProps) {
  const lines =
    items && items.length > 0
      ? items
      : [{ totalPrice: total, gstRatePercent: null }];
  const { totals } = calculateInclusiveGstLines(lines, { supplyType: 'intra_state' });
  const breakdown = tax ?? {
    taxableValuePaise: totals.taxableValuePaise,
    cgstPaise: totals.cgstPaise,
    sgstPaise: totals.sgstPaise,
    igstPaise: totals.igstPaise,
    totalTaxPaise: totals.totalTaxPaise,
    totalPaise: totals.totalPaise,
  };
  const uniqueRates = new Set(lines.map((line) => resolveGstRatePercent(line.gstRatePercent)));
  const singleRate = uniqueRates.size === 1 ? [...uniqueRates][0] : null;
  const totalTaxPaise = breakdown.totalTaxPaise;

  return (
    <div className={`space-y-2 ${className}`}>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-base-content/60">Taxable value</dt>
          <dd>{formatPrice(breakdown.taxableValuePaise / 100)}</dd>
        </div>
        {tax?.supplyType === 'intra_state' ? (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-base-content/60">CGST</dt>
              <dd>{formatPrice(tax.cgstPaise / 100)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-base-content/60">SGST</dt>
              <dd>{formatPrice(tax.sgstPaise / 100)}</dd>
            </div>
          </>
        ) : tax?.supplyType === 'inter_state' ? (
          <div className="flex justify-between gap-4">
            <dt className="text-base-content/60">IGST</dt>
            <dd>{formatPrice(tax.igstPaise / 100)}</dd>
          </div>
        ) : (
          <div className="flex justify-between gap-4">
            <dt className="text-base-content/60">
              {singleRate !== null ? `GST (${singleRate}%)` : 'GST (included)'}
            </dt>
            <dd>{formatPrice(totalTaxPaise / 100)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-base-content/60">Shipping</dt>
          <dd>Included</dd>
        </div>
      </dl>
      <div className="flex justify-between gap-4 border-t border-base-300 pt-2 font-semibold">
        <span>Total payable</span>
        <span>{formatPrice(breakdown.totalPaise / 100)}</span>
      </div>
      <p className="text-xs text-base-content/60">{INCLUSIVE_PRICE_NOTE}</p>
    </div>
  );
}
