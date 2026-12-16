import type { Metadata } from 'next';
import Gallery from '../Gallery';
export const metadata: Metadata = {
  title: '摄影 · 影像馆 | Youngkx',
  description: '旅行中的山海、城市与日常，Youngkx 的摄影作品集。',
  alternates: { canonical: '/gallery/photos/' },
  openGraph: { images: ['/gallery/bay.webp'] },
};
export default function Page() {
  return <Gallery photography />;
}
