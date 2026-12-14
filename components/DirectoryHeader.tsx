import type { ReactNode } from 'react';
import './directory-header.css';

export default function DirectoryHeader({
  page,
  title,
  children,
}: {
  page: 'articles' | 'links' | 'repo';
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="directory-header shell" data-page={page}>
      <h1 id={`${page}-title`}>{title}</h1>
      {children != null && <div className="directory-details">{children}</div>}
    </header>
  );
}
