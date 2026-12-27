import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { BRAND_NAME } from '@/common/site';
import type { OrderAddressRecord, OrderInvoiceRecord } from '@/backend/features/orders/orders.types';

const COLORS = {
  ink: '#3B2A22',
  primary: '#6B3518',
  muted: '#7D6E63',
  border: '#DDD4CB',
  soft: '#F8F8F6',
  white: '#FFFFFF',
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 48,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: COLORS.ink,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primary,
    marginBottom: 16,
  },
  brand: {
    fontFamily: 'Times-Roman',
    fontSize: 23,
    letterSpacing: 2.5,
    color: COLORS.primary,
  },
  brandSub: {
    marginTop: 4,
    fontSize: 9,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: COLORS.muted,
  },
  meta: {
    alignItems: 'flex-end',
    gap: 2,
  },
  metaTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: COLORS.primary,
    marginBottom: 4,
  },
  metaLine: {
    fontSize: 8,
    color: COLORS.muted,
  },
  metaValue: {
    color: COLORS.ink,
    fontFamily: 'Helvetica-Bold',
  },
  partyRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
  },
  partyBlock: {
    flex: 1,
    padding: 10,
    borderWidth: 0.6,
    borderColor: COLORS.border,
    borderRadius: 2,
    backgroundColor: COLORS.soft,
  },
  blockLabel: {
    fontSize: 7,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: COLORS.muted,
    marginBottom: 5,
  },
  partyName: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 3,
  },
  bodyLine: {
    fontSize: 8,
    lineHeight: 1.45,
    color: COLORS.ink,
  },
  mutedLine: {
    fontSize: 7.5,
    lineHeight: 1.45,
    color: COLORS.muted,
  },
  table: {
    marginTop: 4,
    borderWidth: 0.6,
    borderColor: COLORS.border,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.soft,
    borderBottomWidth: 0.6,
    borderBottomColor: COLORS.border,
    paddingVertical: 5,
    paddingHorizontal: 5,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 5,
    borderBottomWidth: 0.4,
    borderBottomColor: COLORS.border,
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  cell: {
    fontSize: 7.2,
    paddingRight: 4,
  },
  headerCell: {
    fontSize: 6.6,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    paddingRight: 4,
  },
  right: {
    textAlign: 'right',
  },
  itemName: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.6,
  },
  itemDescription: {
    marginTop: 2,
    fontSize: 6.7,
    lineHeight: 1.3,
    color: COLORS.muted,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 18,
    marginTop: 14,
  },
  notes: {
    flex: 1,
    gap: 3,
  },
  noteLine: {
    fontSize: 7.5,
    lineHeight: 1.4,
    color: COLORS.muted,
  },
  totals: {
    width: 230,
  },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    fontSize: 8,
  },
  totalLabel: {
    color: COLORS.muted,
  },
  totalValue: {
    fontFamily: 'Helvetica-Bold',
  },
  grandTotal: {
    marginTop: 4,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.primary,
  },
  grandLabel: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primary,
  },
  grandValue: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primary,
  },
  footer: {
    marginTop: 22,
    paddingTop: 10,
    borderTopWidth: 0.6,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
  },
  declaration: {
    flex: 1,
    fontSize: 7,
    lineHeight: 1.45,
    color: COLORS.muted,
  },
  signature: {
    width: 150,
    alignItems: 'flex-end',
  },
  signatureName: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  signatureLabel: {
    marginTop: 24,
    paddingTop: 4,
    borderTopWidth: 0.5,
    borderTopColor: COLORS.border,
    width: 140,
    textAlign: 'center',
    fontSize: 7,
    color: COLORS.muted,
  },
});

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatInr(paise: number): string {
  return `INR ${currencyFormatter.format(paise / 100)}`;
}

function formatGstRate(rate: number): string {
  const formatted = Number.isInteger(rate)
    ? String(rate)
    : rate.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return `${formatted}%`;
}

function formatIssueDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

function addressLines(address: OrderAddressRecord): string[] {
  const lines = [
    address.fullName,
    address.line1,
    address.line2?.trim(),
    `${address.city}, ${address.state} ${address.pincode}`.trim(),
  ].filter((line): line is string => Boolean(line && line.trim()));
  return lines;
}

function registeredAddressLines(address: string): string[] {
  const lines = address
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : ['Registered address not configured'];
}

function PartyBlock({
  label,
  name,
  lines,
  contact,
}: {
  label: string;
  name?: string;
  lines: string[];
  contact: string[];
}) {
  return (
    <View style={styles.partyBlock}>
      <Text style={styles.blockLabel}>{label}</Text>
      {name ? <Text style={styles.partyName}>{name}</Text> : null}
      {lines.map((line, index) => (
        <Text key={`${label}-line-${index}`} style={styles.bodyLine}>
          {line}
        </Text>
      ))}
      {contact.map((line, index) => (
        <Text key={`${label}-contact-${index}`} style={styles.mutedLine}>
          {line}
        </Text>
      ))}
    </View>
  );
}

function ItemRow({ invoice, index }: { invoice: OrderInvoiceRecord; index: number }) {
  const item = invoice.items[index];
  const isLast = index === invoice.items.length - 1;
  const intraState = invoice.supplyType === 'intra_state';
  const rowStyle = isLast ? [styles.tableRow, styles.tableRowLast] : [styles.tableRow];
  const descriptionWidth = intraState ? '27%' : '31%';
  return (
    <View style={rowStyle}>
      <View style={{ width: descriptionWidth }}>
        <Text style={styles.itemName}>{item.name}</Text>
        {item.description ? (
          <Text style={styles.itemDescription}>{item.description}</Text>
        ) : null}
      </View>
      <Text style={[styles.cell, { width: intraState ? '8%' : '9%' }]}>{item.hsnCode ?? '-'}</Text>
      <Text style={[styles.cell, styles.right, { width: '5%' }]}>{item.quantity}</Text>
      <Text style={[styles.cell, styles.right, { width: intraState ? '10%' : '11%' }]}>
        {formatInr(item.unitPricePaise)}
      </Text>
      <Text style={[styles.cell, styles.right, { width: intraState ? '11%' : '12%' }]}>
        {formatInr(item.taxableValuePaise)}
      </Text>
      <Text style={[styles.cell, styles.right, { width: intraState ? '7%' : '8%' }]}>
        {formatGstRate(item.gstRatePercent)}
      </Text>
      {intraState ? (
        <>
          <Text style={[styles.cell, styles.right, { width: '8%' }]}>{formatInr(item.cgstPaise)}</Text>
          <Text style={[styles.cell, styles.right, { width: '8%' }]}>{formatInr(item.sgstPaise)}</Text>
        </>
      ) : (
        <Text style={[styles.cell, styles.right, { width: '10%' }]}>
          {formatInr(item.igstPaise)}
        </Text>
      )}
      <Text style={[styles.cell, styles.right, { width: intraState ? '8%' : '7%' }]}>
        {formatInr(item.totalTaxPaise)}
      </Text>
      <Text style={[styles.cell, styles.right, { width: intraState ? '8%' : '7%' }]}>
        {formatInr(item.lineTotalPaise)}
      </Text>
    </View>
  );
}

function TableHeader({ invoice }: { invoice: OrderInvoiceRecord }) {
  const intraState = invoice.supplyType === 'intra_state';
  const descriptionWidth = intraState ? '27%' : '31%';
  return (
    <View style={styles.tableHeader}>
      <Text style={[styles.headerCell, { width: descriptionWidth }]}>Product description</Text>
      <Text style={[styles.headerCell, { width: intraState ? '8%' : '9%' }]}>HSN</Text>
      <Text style={[styles.headerCell, styles.right, { width: '5%' }]}>Qty</Text>
      <Text style={[styles.headerCell, styles.right, { width: intraState ? '10%' : '11%' }]}>
        Unit price
      </Text>
      <Text style={[styles.headerCell, styles.right, { width: intraState ? '11%' : '12%' }]}>
        Taxable value
      </Text>
      <Text style={[styles.headerCell, styles.right, { width: intraState ? '7%' : '8%' }]}>
        GST
      </Text>
      {intraState ? (
        <>
          <Text style={[styles.headerCell, styles.right, { width: '8%' }]}>CGST</Text>
          <Text style={[styles.headerCell, styles.right, { width: '8%' }]}>SGST</Text>
        </>
      ) : (
        <Text style={[styles.headerCell, styles.right, { width: '10%' }]}>IGST</Text>
      )}
      <Text style={[styles.headerCell, styles.right, { width: intraState ? '8%' : '7%' }]}>
        Total tax
      </Text>
      <Text style={[styles.headerCell, styles.right, { width: intraState ? '8%' : '7%' }]}>
        Line total
      </Text>
    </View>
  );
}

export function InvoiceDocument({ invoice }: { invoice: OrderInvoiceRecord }) {
  const intraState = invoice.supplyType === 'intra_state';
  const seller = invoice.seller;
  const customer = invoice.customer;
  const shipping = invoice.shippingAddress;
  const billing = invoice.billingAddress;
  const displayBrand = seller.tradeName || BRAND_NAME;
  const sellerAddress = registeredAddressLines(seller.registeredAddress);

  return (
    <Document
      title={`Tax Invoice ${invoice.number}`}
      author={seller.legalName}
      subject="Tax Invoice"
      creator={displayBrand}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>{displayBrand}</Text>
            <Text style={styles.brandSub}>Tax Invoice</Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.metaTitle}>Tax Invoice</Text>
            <Text style={styles.metaLine}>
              Invoice no: <Text style={styles.metaValue}>{invoice.number}</Text>
            </Text>
            <Text style={styles.metaLine}>
              Issue date: <Text style={styles.metaValue}>{formatIssueDate(invoice.issueDate)}</Text>
            </Text>
            <Text style={styles.metaLine}>
              Place of supply: <Text style={styles.metaValue}>{invoice.placeOfSupply}</Text>
            </Text>
            <Text style={styles.metaLine}>
              Supply type:{' '}
              <Text style={styles.metaValue}>
                {intraState ? 'Intra-state (CGST + SGST)' : 'Inter-state (IGST)'}
              </Text>
            </Text>
          </View>
        </View>

        <View style={styles.partyRow}>
          <PartyBlock
            label="Sold by"
            lines={[
              `Legal name: ${seller.legalName}`,
              `Trade name: ${seller.tradeName}`,
              `Constitution: ${seller.constitution}`,
              `Registered address: ${sellerAddress[0]}`,
              ...sellerAddress.slice(1),
            ]}
            contact={[
              `GSTIN: ${seller.gstin}`,
              `Registered state: ${seller.registeredState} (${seller.registeredStateCode})`,
            ]}
          />
          <PartyBlock
            label="Billed to"
            name={customer.name}
            lines={addressLines(billing).slice(1)}
            contact={[
              `Phone: ${billing.phone || customer.phone}`,
              ...(customer.email ? [`Email: ${customer.email}`] : []),
              ...(customer.gstin ? [`Customer GSTIN: ${customer.gstin}`] : []),
            ]}
          />
          <PartyBlock
            label="Shipped to"
            name={shipping.fullName}
            lines={addressLines(shipping).slice(1)}
            contact={[
              `Phone: ${shipping.phone}`,
              ...(invoice.shippingIncluded ? ['Shipping charges: Included in price'] : []),
            ]}
          />
        </View>

        <View style={styles.table}>
          <TableHeader invoice={invoice} />
          {invoice.items.map((_, index) => (
            <ItemRow key={`${invoice.items[index].slug}-${index}`} invoice={invoice} index={index} />
          ))}
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.notes}>
            <Text style={styles.noteLine}>
              Place of supply: {invoice.placeOfSupply}
            </Text>
            <Text style={styles.noteLine}>
              Supply type: {intraState ? 'Intra-state supply (CGST + SGST)' : 'Inter-state supply (IGST)'}
            </Text>
            <Text style={styles.noteLine}>Reverse charge: No</Text>
            <Text style={styles.noteLine}>
              {invoice.shippingIncluded
                ? 'Shipping charges are included in the product price. No additional GST or shipping is charged at checkout.'
                : 'Shipping charges are billed separately.'}
            </Text>
          </View>

          <View style={styles.totals}>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Taxable value</Text>
              <Text style={styles.totalValue}>{formatInr(invoice.totals.taxableValuePaise)}</Text>
            </View>
            {intraState ? (
              <>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>CGST</Text>
                  <Text style={styles.totalValue}>{formatInr(invoice.totals.cgstPaise)}</Text>
                </View>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>SGST</Text>
                  <Text style={styles.totalValue}>{formatInr(invoice.totals.sgstPaise)}</Text>
                </View>
              </>
            ) : (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>IGST</Text>
                <Text style={styles.totalValue}>{formatInr(invoice.totals.igstPaise)}</Text>
              </View>
            )}
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Total tax</Text>
              <Text style={styles.totalValue}>{formatInr(invoice.totals.totalTaxPaise)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Shipping</Text>
              <Text style={styles.totalValue}>
                {invoice.shippingIncluded ? 'Included' : 'Billed separately'}
              </Text>
            </View>
            <View style={[styles.totalLine, styles.grandTotal]}>
              <Text style={styles.grandLabel}>Total payable</Text>
              <Text style={styles.grandValue}>{formatInr(invoice.totals.totalPaise)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.declaration}>
            Declaration: This is a computer-generated tax invoice issued by {seller.legalName}. The
            invoice reflects the order and tax details at the time of issuance.
          </Text>
          <View style={styles.signature}>
            <Text style={styles.signatureName}>For {seller.legalName}</Text>
            <Text style={styles.signatureLabel}>Authorised Signatory</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderInvoicePdf(invoice: OrderInvoiceRecord): Promise<Buffer> {
  return renderToBuffer(<InvoiceDocument invoice={invoice} />);
}
