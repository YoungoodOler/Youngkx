import photos from './photos.json';
export { photos };
export const films = [
  { id: 'sail', title: 'Sail', subtitle: '一些短片', duration: '00:15' },
  { id: 'escape', title: '逃亡', subtitle: '自制MV', duration: '04:45' },
  { id: 'recap', title: '回顾 2026', subtitle: '剪辑作品', duration: '03:39' },
  {
    id: 'zwischen-den-waenden',
    title: 'Zwischen den Wänden',
    subtitle: '一些短片',
    duration: '01:00',
  },
  { id: 'luo-ye-gui-gen', title: '落叶归根', subtitle: '自制MV', duration: '05:14' },
  { id: 'wu-tiao-jian', title: '无条件', subtitle: '自制MV', duration: '03:50' },
];

export type Photo = (typeof photos)[number];
export type AlbumData = { name: string; items: Photo[] };
function groupBySubtitle<T extends Work>(items: T[], order: string[] = []) {
  const groups = new Map<string, T[]>(order.map((name) => [name, []]));
  for (const item of items) {
    const group = groups.get(item.subtitle);
    if (group) group.push(item);
    else groups.set(item.subtitle, [item]);
  }
  return Array.from(groups, ([name, items]) => ({ name, items })).filter(
    (group) => group.items.length,
  );
}
export function groupPhotos(items: Photo[]): AlbumData[] {
  return groupBySubtitle(items);
}
export function groupFilms(items: Film[]) {
  return groupBySubtitle(items, ['一些短片', '剪辑作品', '自制MV']);
}
export type Film = (typeof films)[number];
export type Work = Film | Photo;
export function galleryImage(id: string, thumb = false) {
  return (
    (id.startsWith('u-') ? '/media/gallery/' : '/gallery/') + id + (thumb ? '-thumb' : '') + '.webp'
  );
}

export function filmPoster(work: Film) {
  return galleryImage(work.id, work.id.startsWith('u-'));
}

export function posterRatio(work: Film) {
  return work.id === 'recap' ? 4 / 3 : 16 / 9;
}
