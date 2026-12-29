// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImageAsset } from '@/common/media';

const mocks = vi.hoisted(() => ({
  uploadCatalogImages: vi.fn(),
  getCatalogImageAsset: vi.fn(),
  retryCatalogImageAsset: vi.fn(),
}));

vi.mock('./api', () => mocks);
vi.mock('./image-compression', () => ({
  compressImageIfNeeded: vi.fn(async (file: File) => file),
}));

import ImageUploader from './ImageUploader';

const baseAsset: ImageAsset = {
  id: 'img1',
  originalKey: 'catalog/k.jpg',
  originalUrl: 'https://cdn.example.com/catalog/k.jpg',
  originalWidth: 1200,
  originalHeight: 800,
  originalFormat: 'jpeg',
  originalSize: 2048,
  variants: [],
  status: 'processing',
  error: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('ImageUploader processing states', () => {
  it('shows the admin image tips banner', () => {
    render(<ImageUploader images={[]} onChange={vi.fn()} />);

    expect(screen.getByRole('note').textContent).toContain(
      'Use 4:5 portrait images, ideally 2000 × 2500 px (minimum 1200 × 1500 px).',
    );
    expect(screen.getByText('JPEG, PNG and WebP supported. Max 10 MB.')).toBeTruthy();
  });

  it('shows processing status until variants are ready', () => {
    render(
      <ImageUploader
        images={[baseAsset.originalUrl]}
        imageAssets={[baseAsset]}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('status').textContent).toContain('Processing');
    expect(screen.getByText('Generating optimized image sizes...')).toBeTruthy();
  });

  it('shows failed processing and retries it', async () => {
    const failedAsset: ImageAsset = {
      ...baseAsset,
      status: 'failed',
      error: 'Image file is corrupted or could not be read.',
    };
    mocks.retryCatalogImageAsset.mockResolvedValue({
      ...baseAsset,
      status: 'uploaded',
      error: null,
    });

    render(
      <ImageUploader
        images={[failedAsset.originalUrl]}
        imageAssets={[failedAsset]}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Failed')).toBeTruthy();
    expect(screen.getByText(/Some images failed to process/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => expect(mocks.retryCatalogImageAsset).toHaveBeenCalledWith('img1'));
    expect(await screen.findByText('Processing')).toBeTruthy();
  });
});
