import type { Metadata } from 'next';
import Gallery from './Gallery';
export const metadata: Metadata = {
  title: '视频 · 影像馆 | Youngkx',
  description: 'Youngkx 的像素 MV、短片与年度剪辑。',
  alternates: { canonical: '/gallery/' },
  openGraph: { images: ['/gallery/feature.webp'] },
};
export default function Page() {
  return <Gallery />;
}
