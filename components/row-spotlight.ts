import type { PointerEvent } from 'react';
import './row-spotlight.css';

let hoverMotion: MediaQueryList | undefined;

export function trackRowPointer({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  hoverMotion ??= window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  );
  if (!hoverMotion.matches) return;

  const box = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--spot-x', `${clientX - box.left}px`);
  currentTarget.style.setProperty('--spot-y', `${clientY - box.top}px`);
}
