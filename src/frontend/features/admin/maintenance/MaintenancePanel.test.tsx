// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  cleanupImages: vi.fn(),
}));

vi.mock('./api', () => ({
  cleanupImages: mocks.cleanupImages,
}));

import MaintenancePanel from './MaintenancePanel';

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe('MaintenancePanel', () => {
  it('runs the image cleanup and shows the result', async () => {
    mocks.cleanupImages.mockResolvedValue({ scanned: 8, deleted: 2, failed: 0 });
    render(<MaintenancePanel />);

    expect(screen.getByRole('heading', { name: 'Cleanup images' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cleanup images' }));

    await waitFor(() => expect(mocks.cleanupImages).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Deleted 2 orphaned images out of 8 scanned.')).toBeTruthy();
  });

  it('shows an error when cleanup fails', async () => {
    mocks.cleanupImages.mockRejectedValue(new Error('Could not clean up images.'));
    render(<MaintenancePanel />);

    fireEvent.click(screen.getByRole('button', { name: 'Cleanup images' }));

    expect(await screen.findByText('Could not clean up images.')).toBeTruthy();
  });
});
