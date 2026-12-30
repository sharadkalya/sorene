import type {
  AdminProductRecord,
  ProductColor,
  ProductFaq,
  ProductSpecification,
  ProductStatus,
} from '@/backend/features/catalog/catalog.types';
import type { GstMaterialKey } from '@/common/gst/gst-material-mappings';
import type { ImageAsset } from '@/common/media';
import type { ProductDimensions, ProductKeyFeature } from '@/common/product-features';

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
  lifestyleImage?: string | null;
  cutoutImage?: string | null;
  pouchImage?: string | null;
  categories?: string[];
  collections?: string[];
  status?: ProductStatus;
  featured?: boolean;
  materialInfo?: string;
  manufacturingInfo?: string;
  primaryMaterial?: GstMaterialKey;
  color?: ProductColor | null;
  stockQuantity?: number;
  keyFeatures?: ProductKeyFeature[];
  dimensions?: ProductDimensions | null;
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

export interface CatalogImageMetadata {
  name: string;
  type: string;
  size: number;
}

export interface PresignedCatalogUpload {
  key: string;
  url: string;
  uploadUrl: string;
}

export interface ConfirmedCatalogImage extends ImageAsset {
  key: string;
  url: string;
  size: number;
}

export interface UploadedCatalogImage {
  name: string;
  url: string;
  size: number;
  asset: ImageAsset;
}

function toImageAsset(item: ConfirmedCatalogImage): ImageAsset {
  return {
    id: item.id,
    originalKey: item.originalKey,
    originalUrl: item.originalUrl,
    originalWidth: item.originalWidth,
    originalHeight: item.originalHeight,
    originalFormat: item.originalFormat,
    originalSize: item.originalSize,
    variants: item.variants,
    status: item.status,
    error: item.error,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

async function postMediaJson<T>(url: string, body: unknown, fallbackMessage: string): Promise<T[]> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ files: T[] }>(response);
  if (!response.ok || data.success === false || !Array.isArray(data.files)) {
    throw new Error(data.error?.message || fallbackMessage);
  }
  return data.files;
}

/** Ask the server for short-lived R2 presigned PUT URLs for each image. */
export function presignCatalogImages(files: CatalogImageMetadata[]): Promise<PresignedCatalogUpload[]> {
  return postMediaJson<PresignedCatalogUpload>(
    '/api/admin/media/presign',
    { files },
    'Could not start the image upload. Please try again.',
  );
}

/** Verify uploaded R2 objects and get their public URLs. */
export function confirmCatalogImages(keys: string[]): Promise<ConfirmedCatalogImage[]> {
  return postMediaJson<ConfirmedCatalogImage>(
    '/api/admin/media/confirm',
    { keys },
    'Could not confirm the image upload. Please try again.',
  );
}

/**
 * Upload images directly to R2 using presigned URLs, then confirm the stored
 * objects with the server. Keeps large payloads off the app server.
 */
export async function uploadCatalogImages(files: File[]): Promise<UploadedCatalogImage[]> {
  const presigned = await presignCatalogImages(
    files.map((file) => ({ name: file.name, type: file.type, size: file.size })),
  );
  if (presigned.length !== files.length) {
    throw new Error('Could not start the image upload. Please try again.');
  }

  const nameByKey = new Map(presigned.map((upload, index) => [upload.key, files[index].name]));

  for (let index = 0; index < presigned.length; index += 1) {
    const upload = presigned[index];
    const file = files[index];
    let response: Response;
    try {
      response = await fetch(upload.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
    } catch {
      throw new Error('Could not upload the image to storage. Please check your connection and try again.');
    }
    if (!response.ok) {
      throw new Error('Could not upload the image to storage. Please try again.');
    }
  }

  const confirmed = await confirmCatalogImages(presigned.map((upload) => upload.key));
  return confirmed.map((item) => ({
    name: nameByKey.get(item.key) ?? '',
    url: item.url,
    size: item.size,
    asset: toImageAsset(item),
  }));
}

/** Fetch the current processing status and variants for one uploaded image. */
export async function getCatalogImageAsset(id: string): Promise<ImageAsset> {
  const response = await fetch(`/api/admin/media/${encodeURIComponent(id)}`);
  const data = await readJson<{ image?: ImageAsset }>(response);
  if (!response.ok || data.success === false || !data.image?.id) {
    throw new Error(data.error?.message || 'Could not load image status.');
  }
  return data.image;
}

/** Retry processing for a failed or stale image asset. */
export async function retryCatalogImageAsset(id: string): Promise<ImageAsset> {
  const response = await fetch(`/api/admin/media/${encodeURIComponent(id)}/retry`, {
    method: 'POST',
  });
  const data = await readJson<{ image?: ImageAsset }>(response);
  if (!response.ok || data.success === false || !data.image?.id) {
    throw new Error(data.error?.message || 'Could not retry image processing.');
  }
  return data.image;
}
