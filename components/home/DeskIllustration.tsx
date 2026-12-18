'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import thought from '@/content/首页泡泡.json';
import AtDesk, { Desk, takeoffNeck } from '@/components/mini-kian/AtDesk';
import { Paper, ease, progress } from '@/components/mini-kian/Drawing';
import { Grips, Jump, Ledge, reach, sink } from '@/components/mini-kian/InMotion';
import Walk from '@/components/mini-kian/Walk';

// Cache layout measurements. Recalculate the distances only when fonts,
// content or a change in viewport size affect the layout.
function useScene(topic: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState({
    frame: 0,
    height: 0,
    offset: 0,
  });
  useLayoutEffect(() => {
    const stage = ref.current!;
    const section = stage.closest('section')!;
    const sequence = stage.closest<HTMLElement>(topic ? '.topic-sequence' : '.intro-sequence')!;
    const cel = stage.querySelector('svg')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let start = 0,
      range = 1,
      height = 1,
      offset = 0,
      previous = -1;

    let stageHeight = 1,
      extra = 0;

    // The desktop has a single row. On mobile the copy occupies another
    // row, so keep the seated sequence inside the illustration's own space.
    function introFrame(y: number) {
      const takeoff = extra * 0.62;
      const landing = extra + stageHeight * 0.22;
      if (y < takeoff) return 31 * progress(y, 0, takeoff);
      if (y < landing) return 31 + 19 * progress(y, takeoff, landing);
      return 50 + 45 * progress(y, landing, range);
    }
    // At frame zero CSS animates the forearms independently of scroll.
    // A large jump goes straight to the matching pose, with no playback queue.
    function draw() {
      const frame = reduced.matches
        ? topic
          ? 100
          : 0
        : topic
          ? progress(window.scrollY, start, start + range) * 100
          : introFrame(window.scrollY);
      if (frame !== previous) {
        previous = frame;
        // The title and desk start moving together as his knees bend.
        if (!topic) {
          const rise = Math.min(120, stageHeight * 0.18) * ease(frame, 27, 47);
          section.style.setProperty('--intro-rise', `${rise}px`);
        }
        setScene((last) =>
          last.frame === frame && last.height === height && last.offset === offset
            ? last
            : { frame, height, offset },
        );
      }
    }
    function measure() {
      if (topic) {
        // Use the unpinned wrapper as the reference, even after a resize
        // or a deep link into the sticky part of the walk.
        const track = section.parentElement!;
        const top = sequence.getBoundingClientRect().top + window.scrollY;
        const offset = stage.getBoundingClientRect().top - track.getBoundingClientRect().top;
        start = top + offset - window.innerHeight + Math.min(95, window.innerHeight * 0.14);
        const inset = parseFloat(getComputedStyle(track).top) || 0;
        const end = top + sequence.clientHeight - track.offsetHeight - inset;
        const bottom = document.documentElement.scrollHeight - window.innerHeight;
        range = Math.max(1, Math.min(end, bottom) - start);
      } else {
        // Use the same CSS-sized drawing for the jump and the seated pose.
        const unit = 640 / Math.max(1, cel.getBoundingClientRect().width);
        stageHeight = stage.getBoundingClientRect().height;
        height = stageHeight * unit;
        offset = stage.clientWidth * unit * (100 / 640);
        extra = sequence.clientHeight - section.offsetHeight;
        range = sequence.clientHeight;
      }
      previous = -1;
      if (reduced.matches) window.removeEventListener('scroll', draw);
      else window.addEventListener('scroll', draw, { passive: true });
      draw();
    }
    const observer = new ResizeObserver(measure);
    [stage, section, sequence, document.body].forEach((el) => observer.observe(el));
    if (!topic) observer.observe(cel);
    window.addEventListener('resize', measure);
    reduced.addEventListener('change', measure);
    measure();
    return () => {
      if (!topic) section.style.removeProperty('--intro-rise');
      observer.disconnect();
      window.removeEventListener('scroll', draw);
      window.removeEventListener('resize', measure);
      reduced.removeEventListener('change', measure);
    };
  }, [topic]);
  return { ref, ...scene };
}

const thoughts = Object.entries(thought.内容);

function DeskThought() {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className="desk-thought"
      aria-label={thought.标题}
      aria-expanded={open}
      aria-describedby={open ? 'desk-thought-text' : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setOpen(false);
      }}
      onClick={() => setOpen((visible) => !visible)}
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <span className="thought-bubble" id="desk-thought-text" aria-hidden={!open}>
        <strong>
          {thought.标题} <time dateTime={thought.月份.replace('.', '-')}>{thought.月份}</time>
        </strong>
        {thoughts.map(([label, value]) => (
          <span key={label}>
            <span>{label}</span>
            {value}
          </span>
        ))}
      </span>
    </button>
  );
}

export default function DeskIllustration() {
  const { ref, frame, height, offset } = useScene(false);
  const jump = progress(frame, 36, 50);
  // The desk and the wordmark share the page coordinate system. Only
  // the character leaves the desk, starting at this same baseline.
  const seated = frame <= 31;
  const deskVisible = frame < 35;
  const floor = seated ? 560 : 560 - height * 0.23;
  const [neckX, neckY] = takeoffNeck;
  const startX = 320 + (neckX - 310);
  const endX = 320 + offset;
  const neckXInScene = startX + (endX - startX) * ease(jump, 0, 1);
  // Straighten the knees with the soles planted, then let gravity take over.
  const push = ease(frame, 31, 36);

  const startY = floor + (neckY - 354 - 86 * push);
  const contact = 560 - reach;
  const jumpY =
    frame < 50
      ? startY + (contact - startY) * jump * jump - 166 * jump * (1 - jump)
      : 560 + sink(frame);
  const scene =
    frame < 5
      ? 'typing'
      : frame <= 22
        ? 'wave'
        : frame <= 31
          ? 'crouch'
          : frame < 50
            ? 'jump'
            : frame < 62
              ? 'catch'
              : frame < 77
                ? 'peek'
                : frame < 90
                  ? 'drop'
                  : 'hidden';
  return (
    <div
      ref={ref}
      className={seated ? 'intro-art seated' : 'intro-art'}
      data-frame={Math.round(frame)}
      data-scene={scene}
    >
      <svg viewBox="0 0 640 560" className="kian-cel" aria-hidden="true">
        <Paper />
        {/* Once the hands land, clip only the body so the fingers overlap the divider. */}
        <g clipPath={frame >= 50 ? 'url(#kian-edge)' : undefined}>
          {deskVisible && (
            <g
              transform={`translate(320 ${floor}) translate(-310 -354)`}
              opacity={1 - ease(frame, 31, 35)}
            >
              {frame <= 31 ? <AtDesk frame={frame} /> : <Desk />}
            </g>
          )}
          {frame > 31 && frame < 90 && (
            <g transform={`translate(${neckXInScene} ${jumpY})`}>
              {frame < 54 ? <Jump frame={frame} /> : <Ledge frame={frame} />}
            </g>
          )}
        </g>
        {frame >= 46 && frame < 85 && (
          <g transform={`translate(${neckXInScene} 560)`}>
            <Grips frame={frame} drop={jumpY - 560} />
          </g>
        )}
      </svg>
      {deskVisible && <DeskThought />}
    </div>
  );
}

export function TopicIllustration() {
  const { ref, frame } = useScene(true);
  return (
    <div className="topic-actor" aria-hidden="true" ref={ref} data-frame={Math.round(frame)}>
      <svg className="kian-cel" viewBox="0 0 330 550" preserveAspectRatio="xMinYMax meet">
        <g transform="translate(0 542)">
          <Walk frame={frame} />
        </g>
      </svg>
    </div>
  );
}
