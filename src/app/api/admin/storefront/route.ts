import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/backend/auth/requireAdmin';
import { revalidateSettingsCache } from '@/backend/cache';
import { jsonError } from '@/backend/http';
import { updateStorefrontSettings } from '@/backend/features/storefront/storefront.service';

export const dynamic = 'force-dynamic';

/** PUT /api/admin/storefront - save storefront settings and refresh shop pages. */
export async function PUT(request: NextRequest) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body: unknown = await request.json().catch(() => null);
    const settings = await updateStorefrontSettings(body);
    revalidateSettingsCache();
    revalidateStorefrontPages();
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    return jsonError(error);
  }
}

function revalidateStorefrontPages(): void {
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  revalidatePath('/shop/products/[slug]', 'page');
  revalidatePath('/wishlist');
  revalidatePath('/cart');
  revalidatePath('/hint/[slug]', 'page');
}
