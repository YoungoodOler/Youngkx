import Link from 'next/link';
import { author, githubProfileUrl, outlookEmail, type AuthorLink } from '@/lib/author';
import { LinkIcon } from '@/components/articles/ArticleAuthorCard';
import Icon from '@/components/ui/Icon';

const projects = [
  {
    name: 'Layer',
    description: 'Windows 侧栏，随手记便签、翻看剪贴板、查看系统占用。',
    href: `${githubProfileUrl}/Layer`,
    mark: 'layer',
  },
  {
    name: 'Youngkx Blog',
    description: '用 Next.js 和 Cloudflare 搭建的个人博客，收录学习笔记和校园随笔。',
    href: `${githubProfileUrl}/Youngkx`,
    mark: 'blog',
  },
];

const contacts: AuthorLink[] = [
  ...author.links,
  { kind: 'email', label: outlookEmail, href: `mailto:${outlookEmail}` },
];

export default function About() {
  return (
    <div className="about-content shell">
      <header className="about-profile">
        {/* eslint-disable-next-line @next/next/no-img-element -- Small local avatar. */}
        <img src={author.avatar} alt="" width="108" height="108" />
        <h1>
          Kian <span>{author.name}</span>
        </h1>
        <p>计算机科学与技术专业本科在读。平时主要写C++、学习算法、玩AI。</p>
      </header>

      <div className="about-work">
        <section aria-labelledby="projects-title">
          <h2 id="projects-title">
            项目展示 <small>Projects</small>
          </h2>
          <ul className="about-projects">
            {projects.map(({ name, description, href, mark }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <span className={`project-mark project-mark--${mark}`} aria-hidden="true" />
                  <div>
                    <h3>{name}</h3>
                    <p>{description}</p>
                  </div>
                  <Icon name="upRight" size={18} />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="timeline-title">
          <h2 id="timeline-title">
            个人经历 <small>Timeline</small>
          </h2>
          <ol className="about-timeline">
            <li>
              <time dateTime="2023-10">2023.10</time>
              <span>建立了这个 blog 网站</span>
            </li>
          </ol>
        </section>
      </div>

      <section className="about-contact" id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">联系我</h2>
        <ul>
          {contacts.map(({ href, kind, label }) => (
            <li key={href}>
              <a
                href={href}
                target={kind === 'email' ? undefined : '_blank'}
                rel="noopener noreferrer me"
              >
                <LinkIcon kind={kind} />
                {label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/links/#article-interactions" prefetch={false}>
              <Icon name="chat" size={17} />
              留言板
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
