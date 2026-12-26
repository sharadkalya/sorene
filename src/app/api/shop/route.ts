import { NextRequest, NextResponse } from 'next/server';
import { AppError } from '@/backend/errors';
import { jsonError } from '@/backend/http';
import { getStorefrontCatalogFromQuery } from '@/backend/features/catalog/catalog.service';

export const dynamic = 'force-dynamic';

const QUERY_KEYS = ['category', 'collection', 'q', 'minPrice', 'maxPrice', 'sort'] as const;

function readQuery(searchParams: URLSearchParams): Record<string, string | string[]> {
  const input: Record<string, string | string[]> = {};
  for (const key of QUERY_KEYS) {
    const values = searchParams.getAll(key).filter(Boolean);
    if (values.length === 0) continue;
    if (key === 'category' || key === 'collection') {
      input[key] = values.length === 1 ? values[0] : values;
    } else {
      input[key] = values[0];
    }
  }
  return input;
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text.trim()) return {};

  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Expected an object body.');
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new AppError('VALIDATION_ERROR', 'Request body must be a JSON object.');
  }
}

async function loadCatalog(request: NextRequest, includeBody: boolean): Promise<NextResponse> {
  const query = readQuery(request.nextUrl.searchParams);
  const body = includeBody ? await readBody(request) : {};
  const catalog = await getStorefrontCatalogFromQuery({ ...query, ...body });
  return NextResponse.json({ success: true, ...catalog });
}

/** GET /api/shop - storefront catalog filtered and sorted through query params. */
export async function GET(request: NextRequest) {
  try {
    return await loadCatalog(request, false);
  } catch (error) {
    return jsonError(error);
  }
}

/** POST /api/shop - same filters as query params, plus optional JSON body fields. */
export async function POST(request: NextRequest) {
  try {
    return await loadCatalog(request, true);
  } catch (error) {
    return jsonError(error);
  }
}
