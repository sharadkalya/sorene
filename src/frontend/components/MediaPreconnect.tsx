"use client";

import ReactDOM from "react-dom";

/** Warms the DNS and TLS connection to the public media origin. */
export default function MediaPreconnect({ origin }: { origin?: string }) {
  if (origin) {
    ReactDOM.prefetchDNS(origin);
    ReactDOM.preconnect(origin);
  }
  return null;
}
