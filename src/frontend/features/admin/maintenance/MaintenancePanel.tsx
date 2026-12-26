'use client';

import { useState } from 'react';
import Button from '@/frontend/components/Button';
import { cleanupImages, type ImageCleanupResult } from './api';

function resultMessage(result: ImageCleanupResult): string {
  if (result.failed > 0) {
    return `Deleted ${result.deleted} of ${result.scanned} scanned images. ${result.failed} could not be deleted.`;
  }
  if (result.deleted === 0) {
    return `No orphaned images found. Scanned ${result.scanned} images.`;
  }
  return `Deleted ${result.deleted} orphaned ${result.deleted === 1 ? 'image' : 'images'} out of ${result.scanned} scanned.`;
}

/** Admin manual maintenance actions, starting with orphaned R2 image cleanup. */
export default function MaintenancePanel() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ImageCleanupResult | null>(null);
  const [error, setError] = useState('');

  const handleCleanup = async () => {
    setRunning(true);
    setError('');
    setResult(null);

    try {
      setResult(await cleanupImages());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clean up images. Please try again.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Maintenance</h1>
        <p className="text-base-content/70">Manual storage and housekeeping tasks.</p>
      </div>

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="card-title">Cleanup images</h2>
            <p className="text-base-content/70">
              Deletes images in Cloudflare R2 storage that are no longer referenced by any product,
              category, collection, blog post, customer profile, or order.
            </p>
          </div>

          {error && (
            <div className="alert alert-error">
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className={`alert ${result.failed > 0 ? 'alert-warning' : 'alert-success'}`}>
              <span>{resultMessage(result)}</span>
            </div>
          )}

          <div className="card-actions">
            <Button onClick={handleCleanup} variant="primary" disabled={running}>
              {running ? <span className="loading loading-spinner loading-sm"></span> : 'Cleanup images'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
