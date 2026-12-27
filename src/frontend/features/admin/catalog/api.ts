import type {
  AdminProductRecord,
  ProductColor,
  ProductFaq,
  ProductSpecification,
  ProductStatus,
} from '@/backend/features/catalog/catalog.types';
import type { GstMaterialKey } from '@/common/gst/gst-material-mappings';

interface ApiEnvelope {
  success?: boolean;
  error?: { code?: string; message?: string };
}

export interface CreateProductInput {
  name: string;
  categories?: string[];
  collections?: string[];
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  price?: number;
  compareAtPrice?: number | null;
  images?: string[];
  hoverImage?: string | null;
  categories?: string[];
  collections?: string[];
  status?: ProductStatus;
  featured?: boolean;
  materialInfo?: string;
  manufacturingInfo?: string;
  primaryMaterial?: GstMaterialKey;
  color?: ProductColor | null;
  stockQuantity?: number;
  keyFeatures?: string[];
  specifications?: ProductSpecification[];
  whatsIncluded?: string[];
  deliveryInfo?: string;
  returnAllowed?: boolean;
  returnPeriodDays?: number | null;
  exchangeAllowed?: boolean;
  exchangePeriodDays?: number | null;
  warrantyInfo?: string;
  faqs?: ProductFaq[];
  hsnCode?: string | null;
  gstRatePercent?: number | null;
  relatedProducts?: string[];
}

async function readJson<T = Record<string, unknown>>(response: Response): Promise<T & ApiEnvelope> {
  try {
    return (await response.json()) as T & ApiEnvelope;
  } catch {
    return {} as T & ApiEnvelope;
  }
}

async function saveProduct(
  url: string,
  method: 'POST' | 'PATCH',
  input: CreateProductInput | UpdateProductInput,
  fallbackMessage: string,
): Promise<AdminProductRecord> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await readJson<{ product: AdminProductRecord }>(response);
  if (!response.ok || data.success === false || !data.product) {
    throw new Error(data.error?.message || fallbackMessage);
  }
  return data.product;
}

/** Create a draft product from the quick-create modal. */
export function createProduct(input: CreateProductInput): Promise<AdminProductRecord> {
  return saveProduct(
    '/api/admin/catalog/products',
    'POST',
    input,
    'Could not create the product. Please try again.',
  );
}

/** Update the full product record from the edit page. */
export function updateProduct(id: string, input: UpdateProductInput): Promise<AdminProductRecord> {
  return saveProduct(
    `/api/admin/catalog/products/${encodeURIComponent(id)}`,
    'PATCH',
    input,
    'Could not save the product. Please try again.',
  );
}

/** Delete a product by id. */
export async function deleteProduct(id: string): Promise<void> {
  const response = await fetch(`/api/admin/catalog/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const data = await readJson(response);
  if (!response.ok || data.success === false) {
    throw new Error(data.error?.message || 'Could not delete the product. Please try again.');
  }
}
