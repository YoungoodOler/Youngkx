import Link from 'next/link';
import { articleSummaries, categorySummaries } from '@/lib/articles';
import { githubProfileUrl } from '@/lib/author';
import ArticleCover from './ArticleCover';
import { LinkIcon } from './ArticleAuthorCard';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import Icon from './Icon';
import DeskIllustration, { TopicIllustration } from './DeskIllustration';

export default function HomePage() {
  return (
    <main className="home-page" id="top">
      <SiteHeader />
      <div className="intro-sequence">
        <section className="intro shell" aria-labelledby="home-title">
          <div className="intro-copy">
            <div className="eyeline">
              <i />
              Personal Blog
            </div>
            <h1 id="home-title" aria-label="Youngkx Blog">
              Youngk<span className="last-letter">x</span>
              <span className="period">.</span>
            </h1>
            <p>记录算法、编程与生活中的点滴。</p>
            <div className="intro-actions">
              <a className="read-link" href="#posts">
                浏览文章 <Icon name="down" size={17} />
              </a>
              <a
                className="github-link"
                href={githubProfileUrl}
                target="_blank"
                rel="noopener noreferrer me"
              >
                <LinkIcon kind="github" />
                GitHub <Icon name="upRight" size={15} />
              </a>
            </div>
          </div>
          <DeskIllustration />
        </section>
      </div>
      <section className="latest shell" id="posts" aria-labelledby="recent-title">
        <div className="section-top">
          <h2 id="recent-title">
            最新文章 <small>Latest</small>
          </h2>
          <Link href="/articles/" prefetch={false}>
            全部文章 <Icon name="upRight" size={16} />
          </Link>
        </div>
        <div className="recent-grid">
          {articleSummaries.slice(0, 3).map((post, index) => (
            <Link className="recent" href={post.href} prefetch={false} key={post.href}>
              <ArticleCover href={post.href} label={post.tagLabel} number={`0${index + 1}`} />
              <div className="post-info">
                <time dateTime={post.date}>{post.dateLabel}</time>
                <span>{post.tagLabel}</span>
              </div>
              <h3>
                {post.title}
                <Icon name="upRight" />
              </h3>
              <p>{post.excerpt}</p>
            </Link>
          ))}
        </div>
        <div className="more-lines">
          {articleSummaries.slice(3, 7).map((post) => (
            <Link href={post.href} key={post.href} prefetch={false}>
              <time dateTime={post.date}>{post.dateLabel}</time>
              <h3>{post.title}</h3>
              <span>{post.tagLabel}</span>
              <Icon name="upRight" size={18} />
            </Link>
          ))}
        </div>
      </section>
      <div className="topic-sequence">
        <div className="topic-stage">
          <section className="home-topics shell" id="topics" aria-labelledby="topics-title">
            <div className="section-top">
              <h2 id="topics-title">
                主题索引 <small>Topics</small>
              </h2>
            </div>
            <div className="topic-index">
              <TopicIllustration />
              {categorySummaries.map(({ id, title, description, posts }) => (
                <Link href={`/articles/#${id}`} prefetch={false} key={id}>
                  <strong>
                    {title}
                    <sup>{String(posts.length).padStart(2, '0')}</sup>
                  </strong>
                  <p>{description}</p>
                </Link>
              ))}
            </div>
          </section>
          <section id="interactive-cards" aria-label="站点入口" className="shortcuts shell">
            <Link href="/links/" aria-label="打开友链" prefetch={false}>
              <span>友链与留言</span>Links
              <Icon name="upRight" />
            </Link>
            <Link href="/repo/" aria-label="打开文件仓库 Repo" prefetch={false}>
              <span>文件仓库</span>Repo
              <Icon name="upRight" />
            </Link>
            <Link href="/about/" prefetch={false}>
              <span>关于我</span>About
              <Icon name="upRight" />
            </Link>
          </section>
          <SiteFooter backHref="#top" backLabel="返回顶部 ↑" />
        </div>
      </div>
    </main>
  );
}
