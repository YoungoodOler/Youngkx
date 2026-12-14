import type { Metadata } from 'next';
import About from '@/components/About';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import './about.css';

export const metadata: Metadata = {
  title: 'About | Youngkx',
  description: '我是 Kian，计算机科学与技术专业在读。这里整理了我的个人项目、学习经历和联系方式。',
  alternates: { canonical: '/about/' },
};

export default function Page() {
  return (
    <main className="about-page">
      <SiteHeader />
      <About />
      <SiteFooter backHref="/#top" backLabel="返回首页 ↗" />
    </main>
  );
}
