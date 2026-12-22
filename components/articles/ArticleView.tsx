'use client';

import Icon from '@/components/ui/Icon';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArticleRecord } from '@/lib/articles';
import { getTagTitle } from '@/lib/tag-titles';
import ArticleAuthorCard from './ArticleAuthorCard';
import ArticleInteractions from './ArticleInteractions';
import SiteFooter from '@/components/site/SiteFooter';
import SiteHeader from '@/components/site/SiteHeader';

type TocItem = { id: string; text: string; level: number };

const languageNames: Record<string, string> = {
  bash: 'Shell',
  c: 'C',
  'c++': 'C++',
  cpp: 'C++',
  csharp: 'C#',
  cs: 'C#',
  css: 'CSS',
  go: 'Go',
  html: 'HTML',
  http: 'HTTP',
  java: 'Java',
  javascript: 'JavaScript',
  js: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  markdown: 'Markdown',
  md: 'Markdown',
  plaintext: 'Plain text',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  py: 'Python',
  python: 'Python',
  rust: 'Rust',
  scss: 'SCSS',
  sh: 'Shell',
  shell: 'Shell',
  sql: 'SQL',
  text: 'Plain text',
  ts: 'TypeScript',
  tsx: 'TSX',
  typescript: 'TypeScript',
  xml: 'XML',
  yaml: 'YAML',
  yml: 'YAML',
};

function displayLanguage(token: string) {
  const normalized = token.trim().toLowerCase();
  return (
    languageNames[normalized] ??
    normalized
      .split(/[-_]/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() + part.slice(1))
      .join(' ') ??
    'Plain text'
  );
}

function detectLanguage(container: HTMLElement, codeElement: HTMLElement, code: string) {
  const classTokens = [codeElement, codeElement.parentElement, container].flatMap((element) =>
    element ? [...element.classList] : [],
  );

  for (const token of classTokens) {
    const declared = token.match(/^(?:language|lang)-(.+)$/i)?.[1];
    if (declared) return displayLanguage(declared);
    if (languageNames[token.toLowerCase()]) return displayLanguage(token);
  }

  const source = code.trim();
  if (!source) return 'Plain text';
  if (/^[\[{]/.test(source)) {
    try {
      JSON.parse(source);
      return 'JSON';
    } catch {
      // Continue with syntax heuristics when the fragment is not complete JSON.
    }
  }
  if (/^(?:GET|POST|PUT|PATCH|DELETE|HEAD)\s+\S+\s+HTTP\/\d|^HTTP\/\d\.\d\s+\d{3}/m.test(source))
    return 'HTTP';
  if (/<(?:!doctype|html|head|body|main|section|div|span|a|p|script|style)\b/i.test(source))
    return 'HTML';
  if (
    /(?:^|\n)\s*#include\b|\bstd::|\bcout\s*<<|\bcin\s*>>|\bint\s+main\s*\(|\b(?:printf|scanf)\s*\(/.test(
      source,
    )
  )
    return /\bstd::|\biostream\b|\bcout\b|\bcin\b|\btemplate\s*</.test(source) ? 'C++' : 'C';
  if (/\b(?:using\s+System|Console\.WriteLine|namespace\s+\w+\s*\{)\b/.test(source)) return 'C#';
  if (/\b(?:interface|type)\s+\w+|:\s*(?:string|number|boolean)\b|\bas const\b/.test(source))
    return 'TypeScript';
  if (
    /\b(?:const|let|var)\s+\w+|=>|console\.(?:log|error|warn)\b|\bfunction\s+\w+\s*\(/.test(source)
  )
    return 'JavaScript';
  if (/(?:^|\n)\s*(?:def\s+\w+|from\s+\S+\s+import|import\s+\S+|print\s*\()/m.test(source))
    return 'Python';
  if (/\b(?:fn\s+\w+|let\s+mut|println!|impl\s+\w+)\b/.test(source)) return 'Rust';
  if (/\b(?:package\s+main|func\s+\w+\s*\(|fmt\.Print)\b/.test(source)) return 'Go';
  if (/\b(?:public\s+static\s+void\s+main|System\.out\.println)\b/.test(source)) return 'Java';
  if (
    /\b(?:SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b[\s\S]*\b(?:FROM|VALUES|SET|WHERE)\b/i.test(
      source,
    )
  )
    return 'SQL';
  if (/(?:^|\n)\s*(?:Get-|Set-|Write-Host|\$\w+\s*=)/m.test(source)) return 'PowerShell';
  if (/(?:^|\n)\s*(?:npm|npx|pnpm|yarn|git|curl|wget|cd|mkdir)\b/m.test(source)) return 'Shell';
  if (/(?:^|\n)\s*(?:[.#][\w-]+|@media|[a-z][\w-]*)[^{]*\{[\s\S]*[\w-]+\s*:/i.test(source))
    return 'CSS';
  if (/^(?:---\s*\n)?(?:[\w-]+:\s*.+\n){2,}/m.test(source)) return 'YAML';
  if (/^(?:#{1,6}\s+\S|[-*+]\s+\S|\d+\.\s+\S)/m.test(source)) return 'Markdown';
  return 'Plain text';
}

function readCode(element: HTMLElement) {
  return (element.innerText || element.textContent || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\n+$/, '');
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand('copy');
    input.remove();
    if (!copied) throw new Error('copy failed');
  }
}

export default function ArticleView({
  article,
  illustration,
}: {
  article: ArticleRecord;
  illustration?: string;
}) {
  const contentRef = useRef<HTMLElement>(null);
  const [toc, setToc] = useState<TocItem[]>([]);
  const tocRef = useRef<HTMLElement>(null);
  const tocButton = useRef<HTMLButtonElement>(null);
  const [activeHeading, setActiveHeading] = useState('');
  const [tocOpen, setTocOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const articleMarkup = useMemo(() => ({ __html: article.content }), [article.content]);
  const characters = useMemo(
    () =>
      article.content
        .replace(/<annotation\b[^>]*>[\s\S]*?<\/annotation>|<[^>]+>/g, '')
        .replace(/\s+/g, '').length,
    [article.content],
  );
  const minutes = Math.max(1, Math.ceil(characters / 500));

  useEffect(() => {
    const headings = [
      ...(contentRef.current?.querySelectorAll<HTMLHeadingElement>('h2, h3') ?? []),
    ];
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = 'section-' + (index + 1);
    });
    setToc(
      headings.map((heading) => ({
        id: heading.id,
        text: heading.innerText,
        level: heading.tagName === 'H3' ? 3 : 2,
      })),
    );
    if (!headings.length) return;
    // Find the last heading above the reading line, even on large scroll jumps.
    let frame = 0;
    let current = -1;
    let readingLine = 130;
    const update = () => {
      frame = 0;
      let lo = 0,
        hi = headings.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (headings[mid].getBoundingClientRect().top <= readingLine) lo = mid + 1;
        else hi = mid;
      }
      const next = Math.max(0, lo - 1);
      if (next !== current) {
        current = next;
        setActiveHeading(headings[current].id);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Match native anchor positioning, including the sticky toolbar and safe inset.
    const measure = () => {
      const margin = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0;
      const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      readingLine = margin + inset + 20;
      schedule();
    };
    const observer = new ResizeObserver(measure);
    if (contentRef.current) observer.observe(contentRef.current);
    window.addEventListener('scroll', schedule, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, [article.content]);

  useEffect(() => {
    const list = tocRef.current;
    const current = list?.querySelector('a[aria-current]');
    if (!list || !current) return;
    const item = current.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) list.scrollTop += item.top - box.top - 48;
  }, [activeHeading, tocOpen]);

  useEffect(() => {
    if (!tocOpen) return;
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTocOpen(false);
        tocButton.current?.focus({ preventScroll: true });
      }
    };
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest('.modern-toc,.article-toc-toggle'))
        setTocOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', outside);
    };
  }, [tocOpen]);

  useEffect(() => {
    const videos = contentRef.current?.querySelectorAll<HTMLVideoElement>(
      'video[data-article-video]',
    );
    if (!videos?.length) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (!entry.isIntersecting) {
          video.pause();
          continue;
        }
        video.muted = true;
        void video.play().catch((error) => {
          // Scrolling out during startup aborts play. Only show controls for genuine failures.
          if (error.name !== 'AbortError') video.controls = true;
        });
      }
    });
    videos.forEach((video) => observer.observe(video));
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
    };
  }, [article.content]);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;

    const cleanup: Array<() => void> = [];

    const frame = window.requestAnimationFrame(() => {
      const legacyBlocks = [...root.querySelectorAll<HTMLElement>('figure.highlight')];
      const modernBlocks = [...root.querySelectorAll<HTMLPreElement>('pre')].filter(
        (pre) => !pre.closest('figure.highlight'),
      );

      const enhance = (
        container: HTMLElement,
        codeElement: HTMLElement,
        pre: HTMLPreElement,
        wrapped: boolean,
      ) => {
        const code = readCode(codeElement);
        const language = detectLanguage(container, codeElement, code);
        const toolbar = document.createElement('div');
        const dots = document.createElement('span');
        const languageLabel = document.createElement('span');
        const copyButton = document.createElement('button');
        let feedbackTimer = 0;

        toolbar.className = 'code-toolbar';
        dots.className = 'code-window-dots';
        dots.setAttribute('aria-hidden', 'true');
        dots.append(
          document.createElement('i'),
          document.createElement('i'),
          document.createElement('i'),
        );
        languageLabel.className = 'code-language';
        languageLabel.textContent = language;
        copyButton.className = 'code-copy';
        copyButton.type = 'button';
        copyButton.textContent = '⧉ 复制';
        copyButton.setAttribute('aria-label', `复制${language}代码`);
        copyButton.setAttribute('aria-live', 'polite');

        const handleCopy = async () => {
          window.clearTimeout(feedbackTimer);
          try {
            await copyText(code);
            copyButton.textContent = '✓ 已复制';
            copyButton.classList.add('copied');
          } catch {
            copyButton.textContent = '复制失败';
          }
          feedbackTimer = window.setTimeout(() => {
            copyButton.textContent = '⧉ 复制';
            copyButton.classList.remove('copied');
          }, 1400);
        };

        copyButton.addEventListener('click', handleCopy);
        toolbar.append(dots, languageLabel, copyButton);
        container.dataset.language = language;
        container.classList.add('code-enhanced');
        container.prepend(toolbar);

        cleanup.push(() => {
          window.clearTimeout(feedbackTimer);
          copyButton.removeEventListener('click', handleCopy);
          toolbar.remove();
          container.classList.remove('code-enhanced');
          delete container.dataset.language;
          if (wrapped) {
            container.before(pre);
            container.remove();
          }
        });
      };

      legacyBlocks.forEach((figure) => {
        const codePre =
          figure.querySelector<HTMLPreElement>('.code pre') ??
          [...figure.querySelectorAll<HTMLPreElement>('pre')].at(-1);
        if (codePre) enhance(figure, codePre, codePre, false);
      });

      modernBlocks.forEach((pre) => {
        const codeElement = pre.querySelector<HTMLElement>('code') ?? pre;
        const wrapper = document.createElement('figure');
        wrapper.className = 'code-block-shell';
        pre.before(wrapper);
        wrapper.append(pre);
        enhance(wrapper, codeElement, pre, true);
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
      cleanup.reverse().forEach((dispose) => dispose());
    };
  }, [article.content]);

  useEffect(() => {
    const demo = contentRef.current?.querySelector<HTMLDetailsElement>(
      'details[data-simple-computer]',
    );
    if (!demo) return;

    let frame: HTMLIFrameElement | undefined;
    const openDemo = () => {
      if (!demo.open || frame) return;
      frame = document.createElement('iframe');
      frame.title = '简单计算机三维实验台';
      frame.src = '/demos/simple-computer/';
      demo.append(frame);
    };

    demo.addEventListener('toggle', openDemo);
    openDemo();
    return () => {
      demo.removeEventListener('toggle', openDemo);
      frame?.remove();
    };
  }, [article.content]);

  const copyLink = async () => {
    const link = window.location.href;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const input = document.createElement('textarea');
      input.value = link;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <main className="modern-article-page">
      <div className="progress" aria-hidden="true" />
      <SiteHeader />

      <header className="modern-article-hero">
        <div className="shell">
          {illustration && (
            // eslint-disable-next-line @next/next/no-img-element -- Decorative SVG accompanying the title.
            <img
              className="article-illustration"
              width="640"
              height="360"
              src={illustration}
              alt=""
            />
          )}
          <span className="article-breadcrumb">
            <Link href="/articles/" prefetch={false}>
              文章归档
            </Link>
            <span>/</span>
            {article.tags.map(getTagTitle).join(' / ')}
          </span>
          <h1>{article.title}</h1>
          <div className="article-meta">
            <span>发布于 {article.date}</span>
            <span>{characters.toLocaleString()} 字</span>
            <span>约 {minutes} 分钟</span>
          </div>
        </div>
      </header>

      <div className="modern-article-tools">
        <Link href="/#top" prefetch={false} title="返回主页" aria-label="返回主页">
          <Icon name="home" size={17} />
        </Link>
        {toc.length > 0 && (
          <button
            ref={tocButton}
            aria-controls="article-toc"
            className={tocOpen ? 'article-toc-toggle active' : 'article-toc-toggle'}
            onClick={() => setTocOpen(!tocOpen)}
            aria-expanded={tocOpen}
            title="Contents"
            aria-label="Contents"
          >
            <Icon name="list" size={17} />
          </button>
        )}
        <button onClick={copyLink} title="复制链接" aria-label="复制链接">
          <Icon name={copied ? 'check' : 'copy'} size={17} />
        </button>
        <button onClick={() => window.scrollTo({ top: 0 })} title="返回顶部" aria-label="返回顶部">
          <Icon name="up" size={17} />
        </button>
        <a
          href="#article-interactions"
          title="直达评论"
          aria-label="直达评论"
          onClick={() => setTocOpen(false)}
        >
          <Icon name="chat" size={17} />
        </a>
      </div>

      <div className="modern-article-layout shell">
        <div className="modern-article-main">
          <article
            ref={contentRef}
            className="modern-article-content"
            dangerouslySetInnerHTML={articleMarkup}
          />
          <div className="modern-copyright">
            <span>作者</span>
            <strong>Youngkx</strong>
            <span>许可</span>
            <p className="modern-copyright-license">
              除另有说明外，本文原创文字采用{' '}
              <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans">
                CC BY-NC-SA 4.0
              </a>{' '}
              许可。分享时请署名 Youngkx，并附上原文链接。
            </p>
          </div>
          <ArticleInteractions
            key={article.path.join('/')}
            articlePath={`/${article.path.join('/')}/`}
          />
        </div>

        {/* Wide screens: sticky column with the author card, then the contents.
            Narrower screens: the card hides and the contents become the floating panel. */}
        <div className="article-sidebar">
          <div className="article-sidebar-inner">
            <ArticleAuthorCard />
            {toc.length > 0 && (
              <nav
                ref={tocRef}
                id="article-toc"
                className={tocOpen ? 'modern-toc open' : 'modern-toc'}
                aria-label="文章目录"
              >
                <div>
                  <strong>Contents</strong>
                  <small>{toc.filter((item) => item.level === 2).length} Sections</small>
                  <button
                    type="button"
                    aria-label="关闭目录"
                    onClick={() => {
                      setTocOpen(false);
                      tocButton.current?.focus({ preventScroll: true });
                    }}
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
                {toc.map((item) => (
                  <a
                    className={item.level === 3 ? 'level-3' : ''}
                    href={`#${item.id}`}
                    key={item.id}
                    aria-current={item.id === activeHeading ? 'location' : undefined}
                    onClick={() => setTocOpen(false)}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>

      <SiteFooter
        backHref={article.parentPath ? `/${article.parentPath.join('/')}/` : '/articles/'}
        backLabel={article.parentPath ? '返回总览 ↗' : '全部文章 ↗'}
      />
    </main>
  );
}
