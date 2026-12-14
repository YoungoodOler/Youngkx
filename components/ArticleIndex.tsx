'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ArticleSummary } from '@/lib/articles';
import { archiveTopic, categoryId, getTagTitle } from '@/lib/tag-titles';
import ArticleCover from './ArticleCover';
import Icon from './Icon';
import { trackRowPointer } from './row-spotlight';

type Post = Pick<ArticleSummary, 'href' | 'date' | 'title' | 'tags'> & {
  opening: string[];
};

export default function ArticleIndex({ posts }: { posts: Post[] }) {
  const [topic, setTopic] = useState('');
  const [compact, setCompact] = useState(false);
  const tags = ['', ...new Set(posts.flatMap((p) => p.tags))];
  const filter = tags.find((tag) => tag && categoryId(tag) === topic) ?? '';
  const visible = filter ? posts.filter((post) => post.tags.includes(filter)) : posts;

  useEffect(() => {
    const readTopic = () => setTopic(archiveTopic(window.location.hash));
    readTopic();
    window.addEventListener('hashchange', readTopic);
    window.addEventListener('popstate', readTopic);
    return () => {
      window.removeEventListener('hashchange', readTopic);
      window.removeEventListener('popstate', readTopic);
    };
  }, []);

  function selectTopic(tag: string) {
    const id = tag ? categoryId(tag) : '';
    const url = new URL(window.location.href);
    url.hash = id;
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    setTopic(id);
  }

  return (
    <section className="article-directory shell" aria-label="文章列表">
      <div className="archive-toolbar">
        <div role="group" aria-label="按主题筛选">
          {tags.map((tag) => (
            <button
              type="button"
              key={tag}
              aria-pressed={tag === filter}
              onClick={() => selectTopic(tag)}
            >
              {tag ? getTagTitle(tag) : '全部'}
            </button>
          ))}
        </div>
        <div className="archive-view">
          <span role="status">{visible.length} 篇文章</span>
          <button
            type="button"
            aria-label="紧凑列表"
            aria-pressed={compact}
            title={compact ? '显示摘要' : '紧凑列表'}
            onClick={() => setCompact((v) => !v)}
          >
            <Icon name={compact ? 'grid' : 'list'} />
          </button>
        </div>
      </div>
      <div data-compact={compact} className="archive-list">
        {visible.map((post) => (
          <Link
            className="directory-row"
            onPointerMove={trackRowPointer}
            key={post.href}
            href={post.href}
            aria-label={post.title}
            prefetch={false}
          >
            <time dateTime={post.date} aria-label={post.date}>
              <span>{post.date.slice(0, 4)}</span>
              <span>{post.date.slice(5).replace('-', '.')}</span>
            </time>
            <span className="archive-tags">{post.tags.map(getTagTitle).join(' / ')}</span>
            <h2>{post.title}</h2>
            {!compact && <ArticleCover href={post.href} />}
            {!compact && (
              <div className="archive-opening">
                {post.opening.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            )}
            <Icon name="upRight" size={21} />
          </Link>
        ))}
      </div>
    </section>
  );
}
