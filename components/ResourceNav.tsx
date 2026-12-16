'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const sections = [
  ['', 'Home'],
  ['articles', 'Articles'],
  ['gallery', 'Gallery'],
  ['links', 'Links'],
  ['repo', 'Repo'],
  ['about', 'About'],
];

export default function ResourceNav() {
  const section = usePathname()?.split('/')[1] ?? '';
  const current = /^\d{4}$/.test(section) ? 'articles' : section;
  return (
    <nav className="nav-links" aria-label="主导航">
      {sections.map(([path, label]) => (
        <Link
          key={label}
          href={path ? `/${path}/` : '/#top'}
          prefetch={false}
          aria-current={current === path ? (current === section ? 'page' : 'location') : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
