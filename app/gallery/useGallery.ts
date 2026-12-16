'use client';
import { useEffect, useMemo, useState } from 'react';
import { photos, films, groupPhotos, type Photo, type Film, type Work } from './media';

export function useGallery() {
  const [published, setPublished] = useState<Work[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/gallery', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const { items } = await response.json();
        if (!Array.isArray(items)) throw new Error();
        if (items.length) setPublished(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true);
      });
    return () => controller.abort();
  }, []);
  return useMemo(() => {
    const allPhotos = [...published.filter((item): item is Photo => 'width' in item), ...photos];
    return {
      photos: allPhotos,
      albums: groupPhotos(allPhotos),
      films: [...published.filter((item): item is Film => 'duration' in item), ...films],
      unavailable,
    };
  }, [published, unavailable]);
}
