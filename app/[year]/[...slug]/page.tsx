import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getArticleArtwork } from '@/lib/article-artwork';
import ArticleView from '@/components/articles/ArticleView';
import { articles, getArticleByPath } from '@/lib/articles';
import './article-shell.css';
import './code-highlighting.css';
import './article-content.css';
import './article-interactions.css';

type RouteProps = { params: Promise<{ year: string; slug: string[] }> };

function decodePath(year: string, slug: string[]) {
  return [year, ...slug].map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
}

export function generateStaticParams() {
  return articles.map((article) => ({ year: article.path[0], slug: article.path.slice(1) }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const { year, slug } = await params;
  const article = getArticleByPath(decodePath(year, slug));
  if (!article) return {};
  const canonical = `/${article.path.join('/')}/`;
  return {
    title: `${article.title} | Youngkx`,
    description: article.excerpt,
    // Keep article URLs private when loading third-party X previews.
    ...(article.content.includes('data-x-post=') && { referrer: 'same-origin' as const }),
    alternates: { canonical },
    ...(article.parentPath && { robots: { index: false } }),
    openGraph: {
      type: 'article',
      title: article.title,
      description: article.excerpt,
      url: canonical,
      publishedTime: article.date,
      tags: article.tags,
    },
  };
}

export default async function Page({ params }: RouteProps) {
  const { year, slug } = await params;
  const article = getArticleByPath(decodePath(year, slug));
  if (!article) notFound();
  const art = getArticleArtwork('/' + article.path.join('/') + '/');
  return <ArticleView article={article} illustration={art?.src} />;
}
