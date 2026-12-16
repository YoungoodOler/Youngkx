'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { galleryImage, filmPoster, type Work } from './media';
import Controls from './Controls';
import './viewer.css';

type ViewerProps = {
  list: Work[];
  index: number;
  change: (index: number) => void;
  onClose: () => void;
};

export default function Viewer({ list, index, change, onClose }: ViewerProps) {
  const selected = list[index];
  const [failed, setFailed] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<React.Touch | null>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function stepBy(delta: number) {
    change((index + delta + list.length) % list.length);
  }
  return (
    <dialog
      ref={dialog}
      aria-label={selected.title}
      className="gallery-viewer"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onTouchStart={(event) => {
        touch.current = event.touches.length === 1 ? event.touches[0] : null;
      }}
      onTouchEnd={(event) => {
        const start = touch.current;
        if (!start || 'duration' in selected || event.touches.length) return;
        const end = event.changedTouches[0];
        const dx = start.clientX - end.clientX;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(start.clientY - end.clientY) * 1.5)
          stepBy(dx > 0 ? 1 : -1);
      }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLVideoElement) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const step = event.key === 'ArrowRight' ? 1 : -1;
          stepBy(step);
        }
      }}
    >
      <div className="viewer-top">
        <strong>{selected.title}</strong>
        <span>{selected.subtitle}</span>
        <button aria-label="关闭" onClick={() => dialog.current?.close()}>
          ×
        </button>
      </div>
      {failed === selected.id ? (
        <p role="alert">
          暂时无法加载作品。<button onClick={() => setFailed(undefined)}>重试</button>
        </p>
      ) : 'duration' in selected ? (
        <video
          key={selected.id}
          controls
          autoPlay
          playsInline
          poster={filmPoster(selected)}
          src={'/media/gallery/' + selected.id + '.mp4'}
          onError={() => setFailed(selected.id)}
          aria-label={selected.title}
        />
      ) : (
        <Image
          key={selected.id}
          width={selected.width}
          height={selected.height}
          src={galleryImage(selected.id)}
          alt={selected.alt ?? selected.title}
          onError={() => setFailed(selected.id)}
        />
      )}
      <Controls index={index} count={list.length} change={change} />
    </dialog>
  );
}
