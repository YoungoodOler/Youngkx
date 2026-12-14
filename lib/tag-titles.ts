const tagTitles: Record<string, string> = {
  C: 'C / C++',
  WEB: 'Web',
  VLOG: 'Vlog',
  cs: 'CS',
  talk: '随笔',
};

export function normalizeTag(tag: string) {
  const trimmed = tag.trim().normalize('NFC');
  const compact = trimmed.replace(/\s+/g, '').toLowerCase();
  return /^(?:c|c\+\+|c\/c\+\+)$/.test(compact) ? 'C' : tag;
}

export function getTagTitle(tag: string) {
  const normalized = normalizeTag(tag);
  return tagTitles[normalized] ?? normalized;
}

export function categoryId(tag: string) {
  if (/^(oi|c|web|ai|vlog|cs|talk)$/i.test(tag)) return tag.toLowerCase();
  return `tag-${Array.from(tag.normalize('NFC'))
    .map((character) => character.codePointAt(0)?.toString(16))
    .join('-')}`;
}

export function archiveTopic(hash: string) {
  // Bookmarks from the former topic archive used encoded IDs for these two tags.
  if (hash === '#tag-63-73') return 'cs';
  if (hash === '#tag-74-61-6c-6b') return 'talk';
  return hash.slice(1);
}
