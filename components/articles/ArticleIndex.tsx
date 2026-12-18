'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ArticleSummary } from '@/lib/articles';
import { archiveTopic, categoryId, getTagTitle } from '@/lib/tag-titles';
import ArticleCover from './ArticleCover';
import Icon from '@/components/ui/Icon';
import { trackRowPointer } from '@/components/ui/row-spotlight';

type Post = Pick<ArticleSummary, 'href' | 'date' | 'title' | 'tags'> & {
  opening: string[];
};

export default function ArticleIndex({ posts }: { posts: Post[] }) {
  const [topic, setTopic] = useState('');
  const [compact, setCompact] = useState(false);
  const [closing, setClosing] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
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

  function toggleView() {
    const container = list.current;
    if (!container) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>('.directory-row'));
    const animate =
      rows.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const heights = rows.map((row) => row.getBoundingClientRect().height);
    const previews = () =>
      container.querySelectorAll<HTMLElement>('.archive-opening, .article-cover');
    // Keep outgoing previews in their old positions while the compact grid takes over.
    const positions = new Map<HTMLElement, Keyframe>();
    previews().forEach((el) => {
      positions.set(el, {
        top: el.offsetTop + 'px',
        left: el.offsetLeft + 'px',
        width: el.offsetWidth + 'px',
        opacity: getComputedStyle(el).opacity,
      });
    });
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
    flushSync(() => {
      setClosing(animate && !compact);
      setCompact(!compact);
    });
    if (!animate) return;

    // Freeze the destination grid tracks so the contents don't stretch with the row.
    const targets = rows.map((row) => ({
      height: row.getBoundingClientRect().height,
      gridTemplateRows: getComputedStyle(row).gridTemplateRows,
    }));
    const timing = { duration: 340, easing: 'cubic-bezier(0.22, 0.75, 0.25, 1)' };
    rows.forEach((row, index) => {
      const { height, gridTemplateRows } = targets[index];
      animations.current.push(
        row.animate(
          {
            height: [heights[index] + 'px', height + 'px'],
            gridTemplateRows: [gridTemplateRows, gridTemplateRows],
            overflow: ['clip', 'clip'],
          },
          timing,
        ),
      );
    });
    previews().forEach((el) => {
      const start = positions.get(el);
      const frames = compact
        ? [{ opacity: start?.opacity ?? 0 }, { opacity: 1 }]
        : [start!, { ...start, opacity: 0 }];
      animations.current.push(el.animate(frames, timing));
    });
    const active = animations.current;
    active[0].onfinish = () => {
      if (animations.current !== active) return;
      animations.current = [];
      setClosing(false);
    };
  }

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
            onClick={toggleView}
          >
            <Icon name={compact ? 'grid' : 'list'} />
          </button>
        </div>
      </div>
      <div ref={list} data-compact={compact} className="archive-list">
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
            {(!compact || closing) && <ArticleCover href={post.href} />}
            {(!compact || closing) && (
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
