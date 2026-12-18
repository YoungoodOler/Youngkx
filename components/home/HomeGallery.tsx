'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { galleryImage, posterRatio, type Photo } from '@/app/gallery/media';
import { useGallery } from '@/app/gallery/useGallery';
import Viewer from '@/app/gallery/Viewer';
import Icon from '@/components/ui/Icon';
import './home-gallery.css';

function stripStyle(ratio: number) {
  return { '--ratio': ratio } as CSSProperties;
}

export default function HomeGallery() {
  const { albums, films } = useGallery();
  const [viewer, setViewer] = useState<{ items: Photo[]; index: number }>();
  return (
    <div className="home-gallery shell">
      <section aria-labelledby="home-films">
        <div className="section-top">
          <h2 id="home-films">
            视频 <small>Films</small>
          </h2>
          <Link href="/gallery/" prefetch={false}>
            全部视频 <Icon name="upRight" size={16} />
          </Link>
        </div>
        <div className="media-strip home-films">
          {films.slice(0, 3).map((film) => (
            <Link
              key={film.id}
              style={stripStyle(posterRatio(film))}
              prefetch={false}
              href={'/gallery/#' + film.id}
            >
              <span className="home-frame">
                <Image src={galleryImage(film.id, true)} fill alt="" />
                <span className="home-duration">
                  <i />
                  {film.duration}
                </span>
              </span>
              <span className="media-caption">
                <strong>{film.title}</strong>
                {film.subtitle}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section aria-labelledby="home-photos">
        <div className="section-top">
          <h2 id="home-photos">
            摄影 <small>Photos</small>
          </h2>
          <Link href="/gallery/photos/" prefetch={false}>
            全部摄影 <Icon name="upRight" size={16} />
          </Link>
        </div>
        <div className="media-strip home-albums">
          {albums.slice(0, 5).map(({ name, items }) => {
            const cover = items[0];
            return (
              <button
                key={name}
                type="button"
                style={stripStyle(cover.width / cover.height)}
                aria-label={name + ' · ' + cover.title}
                onClick={() => setViewer({ items, index: 0 })}
              >
                <span className="home-frame">
                  <Image
                    src={galleryImage(cover.id, true)}
                    alt={cover.alt}
                    width={cover.width}
                    height={cover.height}
                  />
                </span>
                <span className="media-caption">
                  <strong>{name}</strong>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      {viewer && (
        <Viewer
          list={viewer.items}
          index={viewer.index}
          change={(index) => setViewer({ items: viewer.items, index })}
          onClose={() => setViewer(undefined)}
        />
      )}
    </div>
  );
}
