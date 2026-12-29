'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type {
  AdminProductRecord,
  CategoryRecord,
  CollectionRecord,
} from '@/backend/features/catalog/catalog.types';
import { findImageAssetByUrl } from '@/common/media';
import Button from '@/frontend/components/Button';
import Badge from '@/frontend/components/Badge';
import Checkbox from '@/frontend/components/Checkbox';
import ResponsiveImage from '@/frontend/components/ResponsiveImage';
import TextInput from '@/frontend/components/TextInput';
import {
  PRODUCT_STATUS_BADGE,
  PRODUCT_STATUS_LABELS,
} from '@/frontend/features/catalog/product-status';
import { createProduct, deleteProduct } from './api';

interface ProductsManagerProps {
  initialProducts: AdminProductRecord[];
  categories: CategoryRecord[];
  collections: CollectionRecord[];
}

interface CreateProductForm {
  name: string;
  categoryIds: string[];
  collectionIds: string[];
}

const EMPTY_FORM: CreateProductForm = {
  name: '',
  categoryIds: [],
  collectionIds: [],
};

function formatPrice(value: number): string {
  return value.toLocaleString('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];
}

/**
 * Admin product list plus the quick-create modal. Creating a product captures
 * only its basics; the rest is completed on the product edit page.
 */
export default function ProductsManager({
  initialProducts,
  categories,
  collections,
}: ProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductRecord[]>(initialProducts);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateProductForm>(EMPTY_FORM);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminProductRecord | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setModalError('');
  };

  const handleCreate = async () => {
    if (!form.name.trim()) {
      setModalError('Product name is required.');
      return;
    }

    setSaving(true);
    setModalError('');

    try {
      const saved = await createProduct({
        name: form.name.trim(),
        categories: form.categoryIds,
        collections: form.collectionIds,
      });
      setModalOpen(false);
      router.push(`/admin/catalog/products/${saved.id}`);
      router.refresh();
    } catch (error) {
      setModalError(
        error instanceof Error
          ? error.message
          : 'Could not create the product. Please check your connection and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    setDeleteError('');

    try {
      await deleteProduct(deleting.id);
      setProducts((prev) => prev.filter((product) => product.id !== deleting.id));
      setDeleting(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Could not delete the product. Please check your connection and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="text-base-content/70">Manage your catalog, prices, and imagery.</p>
        </div>
        <Button onClick={openCreate} variant="primary">
          + Add Product
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body text-center py-16">
            <p className="text-base-content/60">No products yet. Add your first product.</p>
          </div>
        </div>
      ) : (
        <div className="card bg-base-100 shadow-sm">
          <div className="overflow-x-auto p-4">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Categories</th>
                  <th>Collections</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="hover">
                    <td>
                      <div className="flex items-center gap-3">
                        {product.images[0] ? (
                          <ResponsiveImage
                            image={
                              findImageAssetByUrl(product.imageAssets, product.images[0]) ??
                              product.images[0]
                            }
                            alt={product.name}
                            sizes="48px"
                            className="w-12 h-12 object-contain bg-base-200 rounded-lg border border-base-300"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-base-200 flex items-center justify-center text-base-content/40">
                            -
                          </div>
                        )}
                        <div>
                          <div className="font-semibold">{product.name}</div>
                          {product.featured && <Badge variant="secondary" size="sm">Featured</Badge>}
                        </div>
                      </div>
                    </td>
                    <td>{formatPrice(product.price)}</td>
                    <td>
                      <Badge variant="outline">{product.stockQuantity ?? 0}</Badge>
                    </td>
                    <td>
                      <Badge variant={PRODUCT_STATUS_BADGE[product.status]}>
                        {PRODUCT_STATUS_LABELS[product.status]}
                      </Badge>
                    </td>
                    <td className="text-sm text-base-content/70">
                      {product.categories.length
                        ? product.categories.map((category) => category.name).join(', ')
                        : '-'}
                    </td>
                    <td className="text-sm text-base-content/70">
                      {product.collections.length
                        ? product.collections.map((collection) => collection.name).join(', ')
                        : '-'}
                    </td>
                    <td>
                      <div className="flex gap-1 justify-end">
                        <Button href={`/admin/catalog/products/${product.id}`} variant="ghost" size="xs">
                          Edit
                        </Button>
                        <Button
                          onClick={() => {
                            setDeleteError('');
                            setDeleting(product);
                          }}
                          variant="ghost"
                          size="xs"
                          className="text-error"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal modal-open">
          <div
            className="modal-box max-w-xl p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-product-title"
          >
            <h3 id="create-product-title" className="text-lg font-bold mb-4">
              Add Product
            </h3>

            {modalError && (
              <div className="alert alert-error mb-4">
                <span>{modalError}</span>
              </div>
            )}

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Product name</span>
                <TextInput
                  type="text"
                  value={form.name}
                  onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  placeholder="Product name"
                  autoFocus
                />
              </div>

              <p className="text-sm text-base-content/70">
                Add the basics now. You can complete pricing, description, images, and more on the
                next step.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Categories (optional)</span>
                  <div className="max-h-48 overflow-y-auto space-y-1 bg-base-200 rounded-lg p-3">
                    {categories.length === 0 && (
                      <p className="text-sm text-base-content/50">No categories yet.</p>
                    )}
                    {categories.map((category) => (
                      <Checkbox
                        key={category.id}
                        color="primary"
                        size="sm"
                        wrapperClassName="py-1"
                        label={category.name}
                        checked={form.categoryIds.includes(category.id)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            categoryIds: toggleId(prev.categoryIds, category.id),
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Collections (optional)</span>
                  <div className="max-h-48 overflow-y-auto space-y-1 bg-base-200 rounded-lg p-3">
                    {collections.length === 0 && (
                      <p className="text-sm text-base-content/50">No collections yet.</p>
                    )}
                    {collections.map((collection) => (
                      <Checkbox
                        key={collection.id}
                        color="secondary"
                        size="sm"
                        wrapperClassName="py-1"
                        label={collection.name}
                        checked={form.collectionIds.includes(collection.id)}
                        onChange={() =>
                          setForm((prev) => ({
                            ...prev,
                            collectionIds: toggleId(prev.collectionIds, collection.id),
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-action gap-2">
              <Button onClick={closeModal} variant="outline" disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleCreate} variant="primary" disabled={saving}>
                {saving ? <span className="loading loading-spinner loading-sm"></span> : 'Create & Continue'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleting && (
        <div className="modal modal-open">
          <div
            className="modal-box p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-product-title"
          >
            <h3 id="delete-product-title" className="text-lg font-bold mb-2">
              Delete Product?
            </h3>
            <p className="text-base-content/70">
              “{deleting.name}” will be permanently removed. This cannot be undone.
            </p>
            {deleteError && (
              <div className="alert alert-error mt-4">
                <span>{deleteError}</span>
              </div>
            )}
            <div className="modal-action gap-2">
              <Button onClick={() => setDeleting(null)} variant="outline" disabled={saving}>
                Cancel
              </Button>
              <Button onClick={handleDelete} variant="error" disabled={saving}>
                {saving ? <span className="loading loading-spinner loading-sm"></span> : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
