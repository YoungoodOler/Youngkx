import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import './gallery.css';

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="top" className="gallery">
      <SiteHeader />
      {children}
      <SiteFooter backHref="#top" backLabel="返回顶部 ↑" />
    </main>
  );
}
