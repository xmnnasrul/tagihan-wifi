'use client';

import { useEffect, useRef } from 'react';
import { peekCachedJson, subscribeApiCache } from '@/lib/api-cache.mjs';

type ApiCacheListener = (json: unknown, url: string) => void;

export function useApiCacheSubscription(url: string, listener: ApiCacheListener) {
  const listenerRef = useRef(listener);
  listenerRef.current = listener;

  useEffect(() => {
    if (!url) return;
    const cached = peekCachedJson(url);
    if (cached != null) listenerRef.current(cached, url);
    return subscribeApiCache(url, (json, changedUrl) => listenerRef.current(json, changedUrl));
  }, [url]);
}
