'use client';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { filmPoster, galleryImage, groupFilms, type Photo, type Work } from './media';
import { useGallery } from './useGallery';
import PhotoWall from './PhotoWall';
import Controls from './Controls';
import Viewer from './Viewer';

export default function Gallery({ photography = false }: { photography?: boolean }) {
  const { photos, films, albums, unavailable } = useGallery();
  const [sequence, setSequence] = useState<Photo[]>([]);
  const [featured, setFeatured] = useState(0);
  const [selected, setSelected] = useState<Work>();
  const list: Work[] = photography ? sequence : films;
  const hero = films[featured];
  useEffect(() => {
    function sync() {
      const id = location.hash.slice(1);
      const photo = photos.find((item) => item.id === id);
      const film = films.find((item) => item.id === id);
      if ((photo && !photography) || (film && photography)) {
        location.replace((photo ? '/gallery/photos/' : '/gallery/') + location.hash);
        return;
      }
      setSelected(photo || film);
      if (photo) setSequence(albums.find((album) => album.name === photo.subtitle)!.items);
      if (film) setFeatured(films.indexOf(film));
    }
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [photography, photos, films, albums]);
  function open(work: Work) {
    setSelected(work);
    window.history.replaceState(window.history.state, '', '#' + work.id);
  }
  return (
    <>
      {unavailable && <p className="shell">暂时无法获取新作品，请稍后刷新。</p>}
      {photography ? (
        <PhotoWall
          albums={albums}
          open={(photo, items) => {
            setSequence(items);
            open(photo);
          }}
        />
      ) : (
        <>
          <section className="gallery-stage shell" aria-label="精选影像">
            <Image
              key={hero.id}
              src={hero.id === 'sail' ? '/gallery/feature.webp' : filmPoster(hero)}
              alt=""
              fill
              priority
              className={'stage-image stage-' + hero.id}
            />
            <div className="stage-copy">
              <div className="stage-label">Featured</div>
              <h2 className={hero.id === 'sail' ? 'sail-title' : ''}>{hero.title}</h2>
              <div className="stage-meta">
                {hero.subtitle} <span>/</span> {hero.duration}
              </div>
              <button className="stage-open" onClick={() => open(hero)}>
                <i />
                播放影片
              </button>
            </div>
            <Controls index={featured} count={films.length} change={setFeatured} />
          </section>

          <section className="gallery-library shell" aria-label="作品列表">
            {groupFilms(films).map(({ name, items }) => (
              <section className="film-group" key={name} aria-label={name}>
                <h2>{name}</h2>
                <div className="gallery-grid">
                  {items.map((work) => (
                    <button key={work.id} className="gallery-item" onClick={() => open(work)}>
                      <span className="gallery-cover">
                        <Image src={galleryImage(work.id, true)} fill alt="" />
                        <span className="gallery-length">
                          <i />
                          {work.duration}
                        </span>
                      </span>
                      <strong className="gallery-caption">{work.title}</strong>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </section>
        </>
      )}
      {selected && (
        <Viewer
          list={list}
          index={list.indexOf(selected)}
          change={(index) => open(list[index])}
          onClose={() => {
            setSelected(undefined);
            if (location.hash === '#' + selected.id)
              window.history.replaceState(
                window.history.state,
                '',
                location.pathname + location.search,
              );
          }}
        />
      )}
    </>
  );
}
