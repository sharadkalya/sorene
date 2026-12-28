'use client';

import { useRef, useState } from 'react';
import { MAX_IMAGE_UPLOAD_BYTES } from '@/common/media';
import Button from '@/frontend/components/Button';
import FileInput from '@/frontend/components/FileInput';
import { uploadCatalogImages } from './api';
import { compressImageIfNeeded } from './image-compression';

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  max?: number;
}

/**
 * Reusable R2-backed image uploader for the admin catalog. Large photos are
 * compressed in the browser, then uploaded directly to R2 via presigned URLs
 * and appended as public URLs.
 */
export default function ImageUploader({ images, onChange, max = 12 }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((file) => file.type.startsWith('image/'));
    if (files.length === 0) {
      setError('Please choose image files.');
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

  const removeImage = (url: string) => {
    onChange(images.filter((image) => image !== url));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        {images.map((image) => (
          <div key={image} className="relative">
            <img
              src={image}
              alt="Uploaded"
              className="w-20 h-20 object-cover rounded-lg border border-base-300"
            />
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
        ))}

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
        accept="image/*"
        multiple
        onChange={(event) => handleFiles(event.target.files)}
      />

      {error && <p className="text-error text-sm">{error}</p>}
      <p className="text-xs text-base-content/50">
        {images.length}/{max} images · stored in Cloudflare R2
      </p>
    </div>
  );
}
