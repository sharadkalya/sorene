'use client';

import type { AnalyticsEventMap, PageViewEventName } from '@/lib/analytics/events';
import { useTrackPageView } from '@/lib/analytics/useAnalytics';

interface TrackOnViewProps<K extends PageViewEventName> {
  event: K;
  payload: AnalyticsEventMap[K];
  enabled?: boolean;
}

/** Declarative view tracker so Server Components can fire analytics on mount. */
export default function TrackOnView<K extends PageViewEventName>({
  event,
  payload,
  enabled,
}: TrackOnViewProps<K>) {
  useTrackPageView(event, payload, { enabled });
  return null;
}
