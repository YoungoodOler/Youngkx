import Image from 'next/image';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { galleryImage, type Photo, type AlbumData } from './media';
import BounceCards from './BounceCards';
import Controls from './Controls';
import './photos.css';

type Collection = { photos: Photo[]; open: (photo: Photo) => void };
type OpenPhoto = (photo: Photo, items: Photo[]) => void;

function Thumbnail({ photo }: { photo: Photo }) {
  return (
    <Image
      draggable={false}
      src={galleryImage(photo.id, true)}
      alt={photo.alt}
      width={photo.width}
      height={photo.height}
    />
  );
}

function Masonry({ photos, open }: Collection) {
  const wall = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = wall.current!;
    const tiles = Array.from(root.querySelectorAll('button'));
    // Use the intrinsic ratios before any thumbnail has finished loading.
    function place() {
      const width = root.clientWidth;
      const columns = Math.min(photos.length, width >= 1050 ? 4 : width >= 680 ? 3 : 2);
      const gap = width >= 680 ? 16 : 9;
      const size = (width - gap * (columns - 1)) / columns;
      const heights = Array<number>(columns).fill(0);
      for (const [i, el] of tiles.entries()) {
        const photo = photos[i];
        const col = heights.indexOf(Math.min(...heights));
        el.style.width = size + 'px';
        el.style.transform = 'translate3d(' + col * (size + gap) + 'px,' + heights[col] + 'px,0)';
        heights[col] += (size * photo.height) / photo.width + gap;
      }
      root.style.height = Math.max(...heights) - gap + 'px';
      root.dataset.ready = 'true';
    }
    place();
    const resize = new ResizeObserver(place);
    resize.observe(root);
    const show = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute('data-visible', 'true');
          show.unobserve(target);
        }
      },
      { rootMargin: '80px' },
    );
    tiles.forEach((el) => show.observe(el));
    return () => {
      resize.disconnect();
      show.disconnect();
    };
  }, [photos]);
  return (
    <div className="photo-masonry" ref={wall}>
      {photos.map((photo, i) => (
        <button
          key={photo.id}
          className="photo-tile"
          aria-label={photo.title}
          onClick={() => open(photo)}
          style={{ '--delay': (i % 5) * 55 + 'ms' } as CSSProperties}
        >
          <span className="photo-print">
            <Thumbnail photo={photo} />
            <span className="photo-note">
              {photo.title}
              <span aria-hidden>↗</span>
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

function Reel({ photos, open }: Collection) {
  const [position, setPosition] = useState(0);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const track = useRef<HTMLDivElement>(null);
  const n = photos.length;
  const wrap = (i: number) => ((i % n) + n) % n;
  const index = wrap(position);
  function move(step: number) {
    if (n > 1) setPosition((current) => current + step);
  }
  useLayoutEffect(() => {
    const root = track.current;
    if (root?.contains(document.activeElement)) {
      root.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus({ preventScroll: true });
    }
  }, [position, photos]);
  const active = photos[index];
  // Key by continuous position. Wrapped copies enter offscreen instead of crossing the track.
  const slots = n === 1 ? [0] : [-3, -2, -1, 0, 1, 2, 3];
  return (
    <div
      className="photo-reel"
      role="region"
      aria-label="弧形画廊"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div
        ref={track}
        className="reel-track"
        data-drag={drag !== 0}
        onPointerDown={(e) => {
          if (n === 1 || e.button !== 0 || !e.isPrimary) return;
          start.current = e.clientX;
          moved.current = false;
        }}
        onPointerMove={(e) => {
          if (start.current === null || !e.isPrimary) return;
          if (e.buttons === 0) {
            start.current = null;
            setDrag(0);
            return;
          }
          const distance = e.clientX - start.current;
          if (Math.abs(distance) < 6 && !moved.current) return;
          moved.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(
            Math.max(-1, Math.min(1, distance / Math.min(400, e.currentTarget.clientWidth * 0.64))),
          );
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || start.current === null) return;
          start.current = null;
          if (Math.abs(drag) > 0.13) move(-Math.sign(drag));
          setDrag(0);
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
      >
        {slots.map((offset) => {
          const item = photos[wrap(index + offset)];
          const x = offset + drag;
          return (
            <button
              key={position + offset}
              aria-hidden={Math.abs(offset) > 1}
              aria-label={item.title}
              tabIndex={offset === 0 ? 0 : -1}
              className="reel-card"
              style={{
                transform: `translate(-50%,-50%) translate(${x * 95}%,${Math.min(48, x * x * 8)}%) rotate(${x * 7}deg) scale(${1 - Math.abs(x) * 0.095})`,
                opacity: Math.max(0, 1 - Math.abs(x) * 0.27),
                zIndex: 10 - Math.round(Math.abs(x) * 2),
              }}
              onClick={(event) => {
                if (moved.current && event.detail) return;
                if (offset) move(offset);
                else open(item);
              }}
            >
              <Thumbnail photo={item} />
            </button>
          );
        })}
      </div>
      <div className="reel-foot shell">
        <div aria-live="polite">
          <strong>{active.title}</strong>
          <span>{active.subtitle}</span>
        </div>
        <Controls index={index} count={n} change={(_, step) => move(step)} />
      </div>
    </div>
  );
}

const batch = 32;

function Album({ album, number, open }: { album: AlbumData; number: number; open: OpenPhoto }) {
  const { name, items } = album;
  const [expanded, setExpanded] = useState(false);
  const [photos, setPhotos] = useState(items);
  const [reel, setReel] = useState(false);
  const [limit, setLimit] = useState(batch);
  const id = 'album-' + items[0].id;
  function shuffle() {
    const next = photos.slice();
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    if (next.length > 1 && next.every((item, index) => item === photos[index]))
      next.push(next.shift()!);
    setPhotos(next);
  }
  function view(photo: Photo) {
    open(photo, photos);
  }
  return (
    <section className="album" id={id} aria-labelledby={id + '-title'} data-expanded={expanded}>
      <div className="album-row shell">
        <div className="album-info">
          <span className="album-number">{String(number).padStart(2, '0')}</span>
          <h2 id={id + '-title'}>{name}</h2>
        </div>
        {!expanded && (
          <div className="album-stack">
            <BounceCards photos={items} open={(photo) => open(photo, items)} />
          </div>
        )}
        {expanded && (
          <div className="photo-actions">
            <button title="打乱顺序" aria-label="打乱顺序" onClick={shuffle}>
              <svg viewBox="0 0 24 24">
                <path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 5-3h2m-3-3 3 3-3 3" />
              </svg>
            </button>
            <button
              title="瀑布流"
              aria-label="瀑布流"
              aria-pressed={!reel}
              onClick={() => setReel(false)}
            >
              <svg viewBox="0 0 24 24">
                <path d="M3 3h7v10H3zm0 14h7v4H3zm11-14h7v4h-7zm0 8h7v10h-7z" />
              </svg>
            </button>
            <button
              title="弧形画廊"
              aria-label="弧形画廊"
              aria-pressed={reel}
              onClick={() => setReel(true)}
            >
              <svg viewBox="0 0 24 24">
                <path d="M8 4h8v16H8zm-3 2-3 1v10l3 1M19 6l3 1v10l-3 1" />
              </svg>
            </button>
          </div>
        )}
        <button
          className="album-toggle"
          aria-label={expanded ? '收起' + name : '展开' + name + '相册'}
          aria-expanded={expanded}
          aria-controls={id + '-contents'}
          onClick={() => setExpanded(!expanded)}
        >
          <span>{expanded ? '收起' : '展开'}</span>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="none"
            aria-hidden="true"
          >
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
      </div>
      <div id={id + '-contents'} hidden={!expanded} className="album-contents">
        {expanded &&
          (reel ? (
            <Reel photos={photos} open={view} />
          ) : (
            <div className="shell">
              <Masonry photos={photos.slice(0, limit)} open={view} />
              {limit < photos.length && (
                <button className="photo-more" onClick={() => setLimit(limit + batch)}>
                  加载更多
                </button>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}
export default function PhotoWall({ albums, open }: { albums: AlbumData[]; open: OpenPhoto }) {
  return (
    <section className="photo-wall" aria-label="摄影作品">
      {albums.map((album, i) => (
        <Album key={album.name + album.items[0].id} album={album} number={i + 1} open={open} />
      ))}
    </section>
  );
}
