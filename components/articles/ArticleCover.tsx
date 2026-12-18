import { getArticleArtwork } from '@/lib/article-artwork';
import './article-cover.css';

export default function ArticleCover({
  href,
  label,
  number,
}: {
  href: string;
  label?: string;
  number?: string;
}) {
  const art = getArticleArtwork(href);
  if (!art && !label) return null;
  return (
    <div className="article-cover" aria-hidden="true" style={{ backgroundColor: art?.color }}>
      {art ? (
        // eslint-disable-next-line @next/next/no-img-element -- Local, hand-drawn SVG.
        <img loading="lazy" decoding="async" alt="" width="640" height="360" src={art.src} />
      ) : (
        <strong>{label}</strong>
      )}
      {number && <span>{number}</span>}
    </div>
  );
}
