'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_IMAGE_UPLOAD_BYTES, type ImageAsset } from '@/common/media';
import Button from '@/frontend/components/Button';
import FileInput from '@/frontend/components/FileInput';
import ResponsiveImage from '@/frontend/components/ResponsiveImage';
import {
  getCatalogImageAsset,
  retryCatalogImageAsset,
  uploadCatalogImages,
} from './api';
import { compressImageIfNeeded } from './image-compression';

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  max?: number;
  imageAssets?: ImageAsset[];
  accept?: string;
}

const POLL_INTERVAL_MS = 1500;

function indexAssets(assets: readonly ImageAsset[] | undefined): Record<string, ImageAsset> {
  const indexed: Record<string, ImageAsset> = {};
  for (const asset of assets ?? []) {
    indexed[asset.originalUrl] = asset;
  }
  return indexed;
}

/**
 * Reusable R2-backed image uploader for the admin catalog. Large photos are
 * compressed in the browser, uploaded directly to R2 via presigned URLs, and
 * then show processing status until optimized variants are ready.
 */
export default function ImageUploader({
  images,
  onChange,
  max = 12,
  imageAssets,
  accept = 'image/*',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [assetOverrides, setAssetOverrides] = useState<Record<string, ImageAsset>>({});
  const [retrying, setRetrying] = useState<string | null>(null);

  const propAssets = useMemo(() => indexAssets(imageAssets), [imageAssets]);
  const mergedAssets = useMemo(
    () => ({ ...propAssets, ...assetOverrides }),
    [assetOverrides, propAssets],
  );

  const pendingIds = useMemo(() => {
    const ids = new Set<string>();
    for (const asset of Object.values(mergedAssets)) {
      if (asset.id && (asset.status === 'uploaded' || asset.status === 'processing')) {
        ids.add(asset.id);
      }
    }
    return [...ids];
  }, [mergedAssets]);
  const pendingKey = pendingIds.join(',');

  useEffect(() => {
    if (!pendingKey) return;
    const ids = pendingKey.split(',');
    let cancelled = false;
    let timer: number | undefined;

    const poll = async () => {
      const results = await Promise.all(
        ids.map(async (id) => {
          try {
            return await getCatalogImageAsset(id);
          } catch {
            return null;
          }
        }),
      );
      if (cancelled) return;

      setAssetOverrides((prev) => {
        const next = { ...prev };
        for (const asset of results) {
          if (asset) next[asset.originalUrl] = asset;
        }
        return next;
      });

      const stillPending = results.some(
        (asset) =>
          asset === null || asset.status === 'uploaded' || asset.status === 'processing',
      );
      if (stillPending) {
        timer = window.setTimeout(poll, POLL_INTERVAL_MS);
      }
    };

    timer = window.setTimeout(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [pendingKey]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const allowedTypes = accept
      .split(',')
      .map((type) => type.trim().toLowerCase())
      .filter(Boolean);
    const acceptsAllImages = allowedTypes.includes('image/*');
    const files = Array.from(fileList).filter(
      (file) =>
        file.type.startsWith('image/') &&
        (acceptsAllImages || allowedTypes.includes(file.type.toLowerCase())),
    );
    if (files.length === 0) {
      setError(
        acceptsAllImages ? 'Please choose image files.' : 'Please choose PNG or WebP files.',
      );
      return;
    }

    if (images.length + files.length > max) {
      setError(`You can upload at most ${max} images.`);
      return;
    }

    setUploading(true);
    setError('');

    try {
      const prepared = await Promise.all(files.map((file) => compressImageIfNeeded(file)));
      if (prepared.some((file) => file.size > MAX_IMAGE_UPLOAD_BYTES)) {
        setError('Each image must be smaller than 10MB.');
        return;
      }

      const uploaded = await uploadCatalogImages(prepared);
      setAssetOverrides((prev) => {
        const next = { ...prev };
        for (const item of uploaded) {
          next[item.url] = item.asset;
        }
        return next;
      });
      onChange([...images, ...uploaded.map((file) => file.url)]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Upload failed. Please check your connection and try again.',
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRetry = async (url: string) => {
    const asset = mergedAssets[url];
    if (!asset?.id) return;
    setRetrying(url);
    setError('');
    try {
      const updated = await retryCatalogImageAsset(asset.id);
      setAssetOverrides((prev) => ({ ...prev, [updated.originalUrl]: updated }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not retry image processing.');
    } finally {
      setRetrying(null);
    }
  };

  const removeImage = (url: string) => {
    onChange(images.filter((image) => image !== url));
  };

  const hasPending = images.some((url) => {
    const status = mergedAssets[url]?.status;
    return status === 'uploaded' || status === 'processing';
  });
  const hasFailed = images.some((url) => mergedAssets[url]?.status === 'failed');

  return (
    <div className="flex flex-col gap-2">
      <div className="alert alert-info text-sm" role="note">
        <div className="flex flex-col gap-1">
          <p>
            <strong>Image tips:</strong> Use 4:5 portrait images, ideally 2000 × 2500 px
            (minimum 1200 × 1500 px). Upload sharp, well-lit photos with the entire product
            visible. Avoid blurry, compressed or watermarked images.
          </p>
          <p className="text-xs italic">
            {accept === 'image/*' ? 'JPEG, PNG and WebP supported.' : 'PNG and WebP supported.'} Max
            10 MB.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {images.map((image) => {
          const asset = mergedAssets[image];
          const pending = asset?.status === 'uploaded' || asset?.status === 'processing';
          const failed = asset?.status === 'failed';
          return (
            <div key={image} className="relative">
              <ResponsiveImage
                image={asset ?? image}
                alt="Uploaded"
                sizes="80px"
                className="w-20 h-20 object-contain bg-base-200 rounded-lg border border-base-300"
              />
              {pending && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg bg-base-100/75 text-xs"
                  role="status"
                >
                  <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                  <span>Processing</span>
                </div>
              )}
              {failed && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg bg-base-100/85 p-1 text-center text-xs">
                  <span className="text-error" title={asset.error ?? undefined}>
                    Failed
                  </span>
                  {asset?.id && (
                    <Button
                      type="button"
                      onClick={() => handleRetry(image)}
                      disabled={retrying === image}
                      variant="error"
                      size="xs"
                      className="min-h-0 h-6 px-2"
                    >
                      {retrying === image ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        'Retry'
                      )}
                    </Button>
                  )}
                </div>
              )}
              <Button
                type="button"
                onClick={() => removeImage(image)}
                variant="error"
                size="xs"
                shape="circle"
                className="absolute -top-2 -right-2"
                aria-label="Remove image"
              >
                ✕
              </Button>
            </div>
          );
        })}

        {images.length < max && (
          <Button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            variant="outline"
            className="h-20 w-20 flex-col gap-1"
          >
            {uploading ? (
              <span className="loading loading-spinner loading-sm"></span>
            ) : (
              <>
                <span className="text-2xl leading-none">+</span>
                <span className="text-xs">Upload</span>
              </>
            )}
          </Button>
        )}
      </div>

      <FileInput
        ref={inputRef}
        accept={accept}
        multiple
        onChange={(event) => handleFiles(event.target.files)}
      />

      {error && <p className="text-error text-sm">{error}</p>}
      {hasPending && (
        <p className="text-xs text-base-content/60">Generating optimized image sizes...</p>
      )}
      {hasFailed && (
        <p className="text-xs text-error">
          Some images failed to process. Retry to generate optimized versions.
        </p>
      )}
      <p className="text-xs text-base-content/50">
        {images.length}/{max} images · stored in Cloudflare R2
      </p>
    </div>
  );
}
