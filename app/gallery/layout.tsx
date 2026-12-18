import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import GallerySwitch from './GallerySwitch';
import './gallery.css';

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="top" className="gallery">
      <SiteHeader />
      <GallerySwitch>{children}</GallerySwitch>
      <SiteFooter backHref="#top" backLabel="返回顶部 ↑" />
    </main>
  );
}
