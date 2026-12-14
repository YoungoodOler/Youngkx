'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const forms = ['cross-prism', 'loop', 'iris'];
const descriptions = ['交错光带构成的 X', '无限循环的光带', '花瓣状光带'];
const imagePath = (index: number) => `/signal/${forms[index]}`;
const sizes =
  '(max-width: 760px) min(99vw,55svh,490px), (max-width: 1050px) 54vw, min(54vw,79svh,860px)';
const avifSources = (path: string) =>
  `${path}-sm.avif 840w, ${path}-md.avif 1288w, ${path}.avif 1680w`;

export default function Signal() {
  const [index, setIndex] = useState(0);
  const [requested, setRequested] = useState(0);
  const [failed, setFailed] = useState(false);
  const node = useRef<HTMLDivElement>(null);
  const length = forms.length;
  const step = (by: number) => {
    setFailed(false);
    setRequested((i) => (i + by + length) % length);
  };
  useEffect(() => {
    const stage = node.current;
    const photo = stage?.querySelector<HTMLImageElement>('.signal-image');
    if (!stage || !photo) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let controller: AbortController;
    function sync() {
      controller?.abort();
      controller = new AbortController();
      if (media.matches || !stage || !photo) return;
      const { signal } = controller;
      // Keep the poster if the GPU is unavailable or the user leaves during decoding.
      Promise.all([photo.decode(), import('./signal-light')])
        .then(([, mod]) => {
          if (!signal.aborted) mod.lightUp(stage, photo, signal);
        })
        .catch(() => controller.signal === signal && controller.abort());
    }
    sync();
    media.addEventListener('change', sync);
    return () => {
      controller.abort();
      media.removeEventListener('change', sync);
    };
  }, [index]);

  function picture(i: number, pending: boolean) {
    const path = imagePath(i);
    return (
      <picture key={i}>
        <source type="image/avif" srcSet={avifSources(path)} sizes={sizes} />
        <img
          src={path + '.webp'}
          srcSet={`${path}-sm.webp 840w, ${path}.webp 1680w`}
          sizes={sizes}
          className={pending ? 'signal-pending' : 'signal-image'}
          alt=""
          width="1680"
          height="1440"
          fetchPriority="high"
          onLoad={pending ? () => setIndex(i) : undefined}
          onError={() => {
            setRequested(index);
            setFailed(true);
          }}
        />
      </picture>
    );
  }

  return (
    <div
      className="signal"
      role="group"
      aria-label="光带图形"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="signal-art" ref={node} aria-hidden="true">
        <div className="signal-layer" key={index}>
          {picture(index, false)}
        </div>
        {index !== requested && picture(requested, true)}
      </div>
      <div className="signal-ctrl">
        <span aria-live="polite" className="sr-only">
          {failed ? '图形加载失败，请重试' : descriptions[index]}
        </span>
        <div className="signal-count" aria-hidden="true">
          0{index + 1}
          <span>
            <i style={{ transform: `translateX(${index * 100}%)` }} />
          </span>
          <small>0{length}</small>
        </div>
        <button type="button" aria-label="上一个图形" onClick={() => step(-1)}>
          <Icon name="left" size={18} />
        </button>
        <button type="button" aria-label="下一个图形" onClick={() => step(1)}>
          <Icon name="right" size={18} />
        </button>
      </div>
    </div>
  );
}
