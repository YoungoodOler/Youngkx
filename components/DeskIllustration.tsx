'use client';

import { useEffect, useRef, useState } from 'react';
import AtDesk, { Desk, takeoffNeck } from './mini-kian/AtDesk';
import { Paper, ease, progress } from './mini-kian/Drawing';
import { Grips, Jump, Ledge, reach, sink } from './mini-kian/InMotion';
import Walk from './mini-kian/Walk';

// Cache layout measurements. Recalculate the distances only when fonts,
// article covers or a change in viewport size affect the layout.
function useScene(topic: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState({
    frame: 0,
    height: 680,
    scale: 0.7,
  });
  useEffect(() => {
    const stage = ref.current!;
    const section = stage.closest('section')!;
    const sequence = stage.closest<HTMLElement>(topic ? '.topic-sequence' : '.intro-sequence')!;
    const card = document.querySelector<HTMLElement>('#posts .recent')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let start = 0,
      range = 1,
      height = 1,
      scale = 1,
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
    // All poses, including typing, are sampled at the current scroll offset.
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
        setScene({ frame, height, scale });
      }
    }
    function measure() {
      const unit = 640 / Math.max(1, stage.clientWidth);
      stageHeight = stage.clientHeight;
      height = stageHeight * unit;
      // The seated pose is 478 units tall. Leave space for the raised hand
      // and for the larger silhouette during takeoff.
      // On wide screens the fixed navigation occupies part of the jump arc.
      const headroom = stageHeight === section.clientHeight ? 0.43 : 0.49;
      scale = Math.min(0.97, (height * headroom) / 478, (card.clientHeight * 0.8 * unit) / 478);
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
        extra = sequence.clientHeight - section.offsetHeight;
        range = sequence.clientHeight;
      }
      previous = -1;
      if (reduced.matches) window.removeEventListener('scroll', draw);
      else window.addEventListener('scroll', draw, { passive: true });
      draw();
    }
    const observer = new ResizeObserver(measure);
    [stage, section, sequence, card, document.body].forEach((el) => observer.observe(el));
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

export default function DeskIllustration() {
  const { ref, frame, height, scale } = useScene(false);
  const jump = progress(frame, 36, 50);
  // The desk and the wordmark share the page coordinate system. Only
  // the character leaves the desk, starting at this same baseline.
  const floor = 560 - height * 0.23;
  const [neckX, neckY] = takeoffNeck;
  const startX = 320 + (neckX - 310) * scale;
  const endX = 420;
  const neckXInScene = startX + (endX - startX) * ease(jump, 0, 1);
  // Straighten the knees with the soles planted, then let gravity take over.
  const push = ease(frame, 31, 36);

  const startY = floor + (neckY - 354 - 86 * push) * scale;
  const contact = 560 - reach * scale;
  const jumpY =
    frame < 50
      ? startY + (contact - startY) * jump * jump - 166 * scale * jump * (1 - jump)
      : 560 + sink(frame) * scale;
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
      className="intro-art"
      aria-hidden="true"
      data-frame={Math.round(frame)}
      data-scene={scene}
    >
      <svg viewBox="0 0 640 560" className="kian-cel">
        <Paper />
        <g clipPath="url(#kian-edge)">
          {frame < 35 && (
            <g
              transform={`translate(320 ${floor}) scale(${scale}) translate(-310 -354)`}
              opacity={1 - ease(frame, 31, 35)}
            >
              {frame <= 31 ? <AtDesk frame={frame} /> : <Desk />}
            </g>
          )}
          {frame > 31 && frame < 90 && (
            <g transform={`translate(${neckXInScene} ${jumpY}) scale(${scale})`}>
              {frame < 54 ? <Jump frame={frame} /> : <Ledge frame={frame} />}
            </g>
          )}
        </g>
        {frame >= 46 && frame < 85 && (
          <g transform={`translate(${neckXInScene} 560) scale(${scale})`}>
            <Grips frame={frame} drop={(jumpY - 560) / scale} />
          </g>
        )}
      </svg>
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
