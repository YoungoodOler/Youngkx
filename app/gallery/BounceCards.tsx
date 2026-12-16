'use client';

import Image from 'next/image';
import { useEffect, useRef, type CSSProperties } from 'react';
import { galleryImage, type Photo } from './media';
import './BounceCards.css';

// React Bits BounceCards, adapted for uncropped prints.
const tilts = [10, 5, -3, -10, 2];
const popDamping = 2 * (1 - 0.85 * 0.6) * Math.sqrt(170);
const moveDamping = 2 * 0.72 * Math.sqrt(210);

function spring(value: number) {
  let velocity = 0;
  return {
    get value() {
      return value;
    },
    step(target: number, dt: number, pop = false) {
      const stiffness = pop ? 170 : 210;
      const damping = pop ? popDamping : moveDamping;
      const steps = Math.ceil(dt * 240);
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        velocity += ((target - value) * stiffness - velocity * damping) * h;
        value += velocity * h;
      }
      if (Math.abs(velocity) + Math.abs(target - value) > 0.001) return true;
      velocity = 0;
      value = target;
      return false;
    },
  };
}

export default function BounceCards({
  photos,
  open,
}: {
  photos: Photo[];
  open: (photo: Photo) => void;
}) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const stack = root.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = Array.from(stack.children, (child, i) => ({
      el: child as HTMLElement,
      offset: i - (stack.childElementCount - 1) / 2,
      push: spring(0),
      lift: spring(0),
      scale: spring(0),
    }));
    let active = -1;
    let elapsed = 0;
    let last = 0;
    let raf = 0;
    let visible = false;

    function frame(now: number) {
      raf = 0;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      elapsed += dt;
      let moving = false;
      cards.forEach(({ el, push, lift, scale }, i) => {
        const appeared = elapsed >= 0.5 + i * 0.06;
        const selected = active === i;
        const direction = active < 0 ? 0 : Math.sign(i - active);
        if (push.step(direction, dt)) moving = true;
        if (lift.step(selected ? 1 : 0, dt)) moving = true;
        if (scale.step(appeared ? (selected ? 1.06 : 1) : 0, dt, true) || !appeared) moving = true;
        el.style.transform = `translate3d(calc(var(--push) * ${push.value}), ${-4 * lift.value}%, 0) rotate(${tilts[i] * (1 - lift.value)}deg) scale(${scale.value})`;
      });
      if (moving) raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (raf || !visible || reduced.matches) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function select(index: number) {
      if (index === active) return;
      active = index;
      cards.forEach(({ el }, i) => el.toggleAttribute('data-active', i === active));
      wake();
    }

    function pick(event: PointerEvent) {
      if (event.pointerType === 'touch' || reduced.matches) return;
      const rect = stack.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      // Hit-test resting positions so the moving cards cannot retrigger hover.
      const spread = Math.min(85, rect.width * 0.13);
      const middle = (cards.length - 1) / 2;
      const index = Math.max(0, Math.min(cards.length - 1, Math.round(x / spread + middle)));
      const { el, offset } = cards[index];
      const gap = Math.abs(x - offset * spread);
      if (gap > el.offsetWidth / 2 + 12 || Math.abs(y) > el.offsetHeight / 2 + 12) return leave();
      if (active >= 0 && Math.abs(x - cards[active].offset * spread) - gap < 6) return;
      select(index);
    }

    function leave() {
      select(-1);
    }

    function focus(event: FocusEvent) {
      if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
        select(cards.findIndex(({ el }) => el === event.target));
      }
    }

    function updateMotion() {
      if (!reduced.matches) return wake();
      leave();
      cancelAnimationFrame(raf);
      raf = 0;
      cards.forEach(({ el }) => el.style.removeProperty('transform'));
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      visible = true;
      observer.disconnect();
      wake();
    });
    observer.observe(stack);
    reduced.addEventListener('change', updateMotion);
    stack.addEventListener('focusin', focus);
    stack.addEventListener('focusout', leave);
    stack.addEventListener('pointermove', pick);
    stack.addEventListener('pointerleave', leave);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      reduced.removeEventListener('change', updateMotion);
      stack.removeEventListener('focusin', focus);
      stack.removeEventListener('focusout', leave);
      stack.removeEventListener('pointermove', pick);
      stack.removeEventListener('pointerleave', leave);
    };
  }, [photos]);

  const covers = photos.slice(0, tilts.length);
  return (
    <span ref={root} className="bounce-cards">
      {covers.map((photo, i) => (
        <button
          type="button"
          aria-label={photo.title}
          onClick={() => open(photo)}
          className="bounce-cards__card"
          key={photo.id}
          style={
            {
              '--slot': i - (covers.length - 1) / 2,
              '--ratio': photo.width / photo.height,
              '--tilt': tilts[i] + 'deg',
            } as CSSProperties
          }
        >
          <Image
            src={galleryImage(photo.id, true)}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            draggable={false}
          />
        </button>
      ))}
    </span>
  );
}
