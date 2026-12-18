import type { ArticleSummary } from '@/lib/articles';
import DirectoryHeader from '@/components/site/DirectoryHeader';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import ArticleIndex from './ArticleIndex';
import './article-index.css';

export default function ArticlesPage({
  posts,
}: {
  posts: (ArticleSummary & { opening: string[] })[];
}) {
  const firstYear = posts.at(-1)?.date.slice(0, 4);
  const lastYear = posts[0]?.date.slice(0, 4);
  return (
    <main className="articles-page">
      <SiteHeader />
      <DirectoryHeader page="articles" title="Article Archive">
        <span>文章归档</span>
        {firstYear && (
          <span className="archive-years">
            {firstYear === lastYear ? firstYear : firstYear + ' – ' + lastYear}
          </span>
        )}
        <span className="archive-total">{posts.length} 篇</span>
      </DirectoryHeader>
      <ArticleIndex
        posts={posts.map(({ href, date, title, tags, opening }) => ({
          href,
          date,
          title,
          tags,
          opening: opening.slice(0, 3),
        }))}
      />
      <SiteFooter backHref="/#top" backLabel="返回首页 ↗" />
    </main>
  );
}
