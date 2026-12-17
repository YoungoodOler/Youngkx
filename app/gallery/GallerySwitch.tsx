'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

const categories = [
  {
    href: '/gallery/',
    label: '视频',
    icon: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="4" />
        <path d="M10 9l5 3-5 3Z" fill="currentColor" />
      </>
    ),
  },
  {
    href: '/gallery/photos/',
    label: '摄影',
    icon: (
      <>
        <path d="M3 7h4l2-3h6l2 3h4v13H3z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
  },
];

function label(item: (typeof categories)[number]) {
  return (
    <>
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        {item.icon}
      </svg>
      {item.label}
    </>
  );
}

// React Bits GooeyNav, adapted to two stops. A single SVG mask merges the
// droplets and reveals the inverted icons and text without a WebGL context.
const clamp = (t: number) => Math.min(1, Math.max(0, t));

function bezier(a: number, b: number, c: number, d: number, t: number) {
  const u = 1 - t;
  return u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
}

function capsule(x: number, y: number, width: number, height: number) {
  const r = height / 2;
  const side = Math.max(0, width - height);
  return `M${x - side / 2} ${y - r}h${side}a${r} ${r} 0 0 1 0 ${height}h${-side}a${r} ${r} 0 0 1 0 ${-height}Z`;
}

function createLiquid(overlay: HTMLElement) {
  const box = overlay.getBoundingClientRect();
  const [left, right] = Array.from(overlay.children, (node) => {
    const rect = node.getBoundingClientRect();
    return { x: rect.left - box.left + rect.width / 2, width: rect.width, height: rect.height };
  });
  const y = box.height / 2;
  const { height } = left;
  const spread = height * 1.45;
  // Keep the arcs clear of the fixed header, including on small screens.
  const rise = height * 1.06;
  const drops = Array.from({ length: 15 }, (_, i) => {
    const out = (i * 2 * Math.PI) / 15;
    const into = Math.random() * 2 * Math.PI;
    const burst = spread * (1.1 + Math.random() * 0.9);
    const swing = spread * (0.8 + Math.random() * 0.9);
    return {
      start: left.x + (Math.random() - 0.5) * left.width * 0.55,
      end: right.x + (Math.random() - 0.5) * right.width * 0.55,
      x1: left.x + Math.cos(out) * burst,
      y1: Math.sin(out) * Math.min(burst, rise),
      x2: right.x + Math.cos(into) * swing,
      y2: Math.sin(into) * Math.min(swing, rise),
      delay: 0.03 + Math.random() * 0.24,
      finish: 0.73 + Math.random() * 0.24,
      size: height * (0.34 + Math.random() * 0.22),
    };
  });

  function pill(rect: typeof left, progress: number) {
    const t = clamp(progress / 0.4);
    if (!t) return '';
    const mass = 1 + 2.35 * (t * t - 1) ** 3 + 1.35 * (t * t - 1) ** 2;
    const h = height * Math.sqrt(mass);
    return capsule(rect.x, y, rect.width * mass ** 0.75, h);
  }

  return (progress: number) => {
    let path = pill(left, 0.4 - progress) + pill(right, progress - 0.6);
    for (const drop of drops) {
      const t = (progress - drop.delay) / (drop.finish - drop.delay);
      if (t <= 0 || t >= 1) continue;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const x = bezier(drop.start, drop.x1, drop.x2, drop.end, eased);
      const dy = bezier(0, drop.y1, drop.y2, 0, eased);
      const size = drop.size * Math.min(1, t * 5, (1 - t) * 5);
      path += capsule(x, y + dy, size * (1 + 0.5 * Math.sin(Math.PI * eased)), size);
    }
    return path;
  };
}

export default function GallerySwitch({ children }: { children: ReactNode }) {
  const active = useSelectedLayoutSegment() === 'photos' ? 1 : 0;
  const id = useId();
  const overlay = useRef<HTMLDivElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const motion = useRef<{ progress: number; draw?: ReturnType<typeof createLiquid> }>({
    progress: active,
  });

  useLayoutEffect(() => {
    const state = motion.current;
    const layer = overlay.current!;
    const bar = layer.parentElement!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (active === state.progress || reduced.matches) {
      state.progress = active;
      state.draw = undefined;
      return;
    }

    const direction = active ? 1 : -1;
    const enter = content.current!.animate(
      [
        { opacity: 0, transform: `translateX(${direction * 28}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 440, easing: 'cubic-bezier(.22,.7,.25,1)' },
    );
    bar.dataset.moving = '';
    // Reverse the same paths if the user switches again mid-flight.
    const draw = (state.draw ??= createLiquid(layer));
    const from = state.progress;
    const start = performance.now();
    let frame = 0;
    function stop() {
      cancelAnimationFrame(frame);
      delete bar.dataset.moving;
      reduced.removeEventListener('change', finish);
      window.removeEventListener('resize', finish);
    }
    function finish() {
      stop();
      state.progress = active;
      state.draw = undefined;
      if (reduced.matches) enter.cancel();
    }
    function tick(now: number) {
      state.progress = clamp(from + (direction * Math.max(0, now - start)) / 680);
      if (state.progress === active) return finish();
      shape.current!.setAttribute('d', draw(state.progress));
      frame = requestAnimationFrame(tick);
    }
    reduced.addEventListener('change', finish);
    window.addEventListener('resize', finish);
    tick(start);
    return () => {
      stop();
      enter.cancel();
    };
  }, [active]);

  return (
    <>
      <div className="gallery-heading shell">
        <h1>
          影像馆 <small>Gallery</small>
        </h1>
        <nav aria-label="影像分类" className="gallery-filters">
          {categories.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              aria-current={index === active ? 'page' : undefined}
            >
              {label(item)}
            </Link>
          ))}
          <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
            <defs>
              <filter id={id + '-goo'} x="-25%" y="-50%" width="150%" height="200%">
                <feGaussianBlur stdDeviation="3.2" />
                <feColorMatrix
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                />
              </filter>
              <mask id={id}>
                <path ref={shape} fill="white" filter={`url(#${id}-goo)`} />
              </mask>
            </defs>
          </svg>
          <div
            className="gallery-liquid"
            aria-hidden="true"
            ref={overlay}
            style={{ maskImage: `url("#${id}")` }}
          >
            {categories.map((item) => (
              <span key={item.href}>{label(item)}</span>
            ))}
          </div>
        </nav>
      </div>
      <div ref={content} className="gallery-content">
        {children}
      </div>
    </>
  );
}
