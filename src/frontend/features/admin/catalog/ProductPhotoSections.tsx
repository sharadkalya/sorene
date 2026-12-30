'use client';

import { findImageAssetByUrl, type ImageAsset } from '@/common/media';
import Button from '@/frontend/components/Button';
import Radio from '@/frontend/components/Radio';
import ResponsiveImage from '@/frontend/components/ResponsiveImage';
import ImageUploader from './ImageUploader';

interface ProductLifestyleImageSectionProps {
  images: string[];
  imageAssets?: ImageAsset[];
  selected: string | null;
  onChange: (image: string | null) => void;
}

/** Admin picker for the lifestyle photo, limited to the uploaded product images. */
export function ProductLifestyleImageSection({
  images,
  imageAssets,
  selected,
  onChange,
}: ProductLifestyleImageSectionProps) {
  return (
    <section id="lifestyle-image" className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">Lifestyle photo</h2>
            <p className="text-sm text-base-content/70">
              Choose one of the uploaded photos to show as the lifestyle photo. It fills the whole
              frame instead of sitting on white.
            </p>
          </div>
          {selected && (
            <Button type="button" variant="ghost" size="xs" onClick={() => onChange(null)}>
              Clear selection
            </Button>
          )}
        </div>

        {images.length === 0 ? (
          <p className="text-sm text-base-content/50">
            No images uploaded yet. Add images in the Images section first.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((image, index) => {
              const isSelected = selected === image;
              return (
                <Radio
                  key={image}
                  name="lifestyle-image"
                  color="primary"
                  size="sm"
                  aria-label={`Lifestyle photo ${index + 1}`}
                  checked={isSelected}
                  onChange={() => onChange(image)}
                  className="absolute top-2 left-2 z-10 bg-base-100"
                  wrapperClassName="relative w-full"
                  labelClassName="block w-full"
                  label={
                    <ResponsiveImage
                      image={findImageAssetByUrl(imageAssets, image) ?? image}
                      alt=""
                      sizes="(min-width: 768px) 25vw, 50vw"
                      aspectRatio="1 / 1"
                      className={`w-full rounded-lg border-2 bg-base-200 object-contain ${
                        isSelected ? 'border-primary ring-2 ring-primary' : 'border-base-300'
                      }`}
                    />
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

interface ProductUploadImageSectionProps {
  id: string;
  title: string;
  description: string;
  image: string | null;
  accept?: string;
  onChange: (image: string | null) => void;
}

/** Admin single-image upload section for product photos stored outside the main gallery. */
export function ProductUploadImageSection({
  id,
  title,
  description,
  image,
  accept,
  onChange,
}: ProductUploadImageSectionProps) {
  return (
    <section id={id} className="card bg-base-100 border border-base-300 scroll-mt-6">
      <div className="card-body gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-base-content/70">{description}</p>
        </div>
        <ImageUploader
          images={image ? [image] : []}
          max={1}
          accept={accept}
          onChange={(images) => onChange(images[0] ?? null)}
        />
      </div>
    </section>
  );
}
