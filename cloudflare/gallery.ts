import { jsonResponse } from './http';

const prefix = 'gallery/covers/';

export async function listGallery(bucket: R2Bucket) {
  const items = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix, include: ['customMetadata'], cursor });
    for (const obj of page.objects) {
      const record = obj.customMetadata?.record;
      if (record)
        items.push({ ...JSON.parse(decodeURIComponent(record)), created: obj.uploaded.getTime() });
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  items.sort((a, b) => b.created - a.created);
  return jsonResponse({ items });
}
