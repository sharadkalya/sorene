import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/backend/integrations/database/connection', () => ({
  getMongoConnection: vi.fn(),
}));

vi.mock('@/backend/integrations/database/models/Order', () => ({
  default: { find: vi.fn(), findById: vi.fn(), findByIdAndUpdate: vi.fn(), create: vi.fn() },
}));

vi.mock('@/backend/integrations/database/models/InvoiceCounter', () => ({
  default: { findOneAndUpdate: vi.fn() },
}));

import { getMongoConnection } from '@/backend/integrations/database/connection';
import InvoiceCounterModel from '@/backend/integrations/database/models/InvoiceCounter';
import OrderModel from '@/backend/integrations/database/models/Order';
import type { OrderInvoiceDraft } from './orders.invoice';
import { createOrder, listOrdersByCustomer } from './orders.repository';

const getMongoConnectionMock = vi.mocked(getMongoConnection);
const findMock = vi.mocked(OrderModel.find);
const createMock = vi.mocked(OrderModel.create);
const counterFindOneAndUpdateMock = vi.mocked(InvoiceCounterModel.findOneAndUpdate);

function fakeDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: { toString: () => 'o1' },
    number: 'SR-20261023-1234',
    customerId: { toString: () => 'c1' },
    customerPhone: '+919876543210',
    address: {
      fullName: 'Jane Doe',
      phone: '+919876543210',
      line1: '12 Palm Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
    },
    items: [
      {
        slug: 'the-arch-bag',
        name: 'The Arch Bag',
        price: 240,
        image: '',
        quantity: 2,
        lineTotal: 480,
      },
    ],
    subtotal: 480,
    total: 480,
    status: 'pending',
    createdAt: new Date('2026-10-23T00:00:00.000Z'),
    updatedAt: new Date('2026-10-23T00:00:00.000Z'),
    ...overrides,
  };
}

const invoiceDraft: OrderInvoiceDraft = {
  issueDate: new Date('2026-05-01T10:00:00.000Z'),
  placeOfSupply: 'Maharashtra',
  supplyType: 'intra_state',
  seller: {
    legalName: 'PRIYANKA VISHWAKARMA',
    tradeName: 'SORVENE',
    constitution: 'Proprietorship',
    gstin: '27AYNPV5084E1ZU',
    registeredAddress:
      'Floor 1203, 57 Midtown, Shankar Kalate Nagar Road, Wakad, Pimpri Chinchwad, Pune, Maharashtra, 411057, India',
    registeredState: 'Maharashtra',
    registeredStateCode: '27',
  },
  customer: { name: 'Jane Doe', phone: '+919876543210' },
  billingAddress: {
    fullName: 'Jane Doe',
    phone: '+919876543210',
    line1: '12 Palm Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
  },
  shippingAddress: {
    fullName: 'Jane Doe',
    phone: '+919876543210',
    line1: '12 Palm Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
  },
  items: [
    {
      slug: 'the-arch-bag',
      name: 'The Arch Bag',
      description: 'A structured handbag.',
      hsnCode: '42022110',
      quantity: 2,
      unitPricePaise: 24000,
      lineTotalPaise: 48000,
      taxableValuePaise: 40678,
      gstRatePercent: 18,
      cgstPaise: 3661,
      sgstPaise: 3661,
      igstPaise: 0,
      totalTaxPaise: 7322,
    },
  ],
  totals: {
    totalPaise: 48000,
    taxableValuePaise: 40678,
    gstPaise: 7322,
    cgstPaise: 3661,
    sgstPaise: 3661,
    igstPaise: 0,
    totalTaxPaise: 7322,
  },
  shippingIncluded: true,
};

const orderData = {
  customerId: 'c1',
  customerPhone: '+919876543210',
  address: invoiceDraft.billingAddress,
  items: [
    {
      slug: 'the-arch-bag',
      name: 'The Arch Bag',
      price: 240,
      image: '',
      quantity: 2,
      lineTotal: 480,
    },
  ],
  subtotal: 480,
  total: 480,
  invoice: invoiceDraft,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('orders.repository', () => {
  it('normalizes legacy "placed" status to "pending"', async () => {
    const sortMock = vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue([fakeDoc({ status: 'placed' })]),
    });
    findMock.mockReturnValue({ sort: sortMock } as never);

    const result = await listOrdersByCustomer('c1');

    expect(getMongoConnectionMock).toHaveBeenCalledTimes(1);
    expect(result[0].status).toBe('pending');
  });

  it('normalizes legacy "completed" status to "delivered"', async () => {
    const sortMock = vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue([fakeDoc({ status: 'completed' })]),
    });
    findMock.mockReturnValue({ sort: sortMock } as never);

    const result = await listOrdersByCustomer('c1');

    expect(result[0].status).toBe('delivered');
  });

  it('keeps current statuses as-is', async () => {
    const sortMock = vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue([fakeDoc({ status: 'cancellation_requested' })]),
    });
    findMock.mockReturnValue({ sort: sortMock } as never);

    const result = await listOrdersByCustomer('c1');

    expect(result[0].status).toBe('cancellation_requested');
  });

  it('allocates a consecutive financial-year invoice number using an atomic counter', async () => {
    counterFindOneAndUpdateMock.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ sequence: 7 }),
    } as never);
    createMock.mockImplementation(async (data: Record<string, unknown>) =>
      fakeDoc({ number: data.number, invoice: data.invoice }) as never,
    );

    const result = await createOrder(orderData);

    expect(counterFindOneAndUpdateMock).toHaveBeenCalledWith(
      { _id: '2026-27' },
      { $inc: { sequence: 1 } },
      expect.objectContaining({ upsert: true, new: true }),
    );
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        invoice: expect.objectContaining({
          number: 'SRV/2026-27/0007',
          financialYear: '2026-27',
        }),
      }),
    );
    expect(result.invoice?.number).toBe('SRV/2026-27/0007');
    expect(result.invoice?.issueDate).toBe('2026-05-01T10:00:00.000Z');
  });

  it('produces unique consecutive invoice numbers under concurrent order creation', async () => {
    let sequence = 0;
    counterFindOneAndUpdateMock.mockImplementation(() => ({
      exec: vi.fn().mockImplementation(async () => {
        sequence += 1;
        return { sequence };
      }),
    }) as never);
    createMock.mockImplementation(async (data: Record<string, unknown>) =>
      fakeDoc({ number: data.number, invoice: data.invoice }) as never,
    );

    const results = await Promise.all(
      Array.from({ length: 5 }, () => createOrder(orderData)),
    );
    const numbers = results.map((order) => order.invoice?.number);

    expect(counterFindOneAndUpdateMock).toHaveBeenCalledTimes(5);
    expect(numbers).toEqual([
      'SRV/2026-27/0001',
      'SRV/2026-27/0002',
      'SRV/2026-27/0003',
      'SRV/2026-27/0004',
      'SRV/2026-27/0005',
    ]);
    expect(new Set(numbers).size).toBe(5);
  });

  it('retries the counter when a concurrent first upsert collides', async () => {
    counterFindOneAndUpdateMock
      .mockReturnValueOnce({
        exec: vi.fn().mockRejectedValue(
          Object.assign(new Error('duplicate counter key'), { code: 11000 }),
        ),
      } as never)
      .mockReturnValueOnce({
        exec: vi.fn().mockResolvedValue({ sequence: 2 }),
      } as never);
    createMock.mockImplementation(async (data: Record<string, unknown>) =>
      fakeDoc({ number: data.number, invoice: data.invoice }) as never,
    );

    const result = await createOrder(orderData);

    expect(counterFindOneAndUpdateMock).toHaveBeenCalledTimes(2);
    expect(result.invoice?.number).toBe('SRV/2026-27/0002');
  });

  it('reuses the allocated invoice number when retrying a duplicate order number', async () => {
    counterFindOneAndUpdateMock.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ sequence: 3 }),
    } as never);
    createMock
      .mockRejectedValueOnce(Object.assign(new Error('duplicate order number'), { code: 11000 }))
      .mockImplementationOnce(async (data: Record<string, unknown>) =>
        fakeDoc({ number: data.number, invoice: data.invoice }) as never,
      );

    const result = await createOrder(orderData);

    expect(counterFindOneAndUpdateMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(createMock.mock.calls[0][0]).toMatchObject({
      invoice: { number: 'SRV/2026-27/0003' },
    });
    expect(createMock.mock.calls[1][0]).toMatchObject({
      invoice: { number: 'SRV/2026-27/0003' },
    });
    expect(result.invoice?.number).toBe('SRV/2026-27/0003');
  });
});
