async function resolveXVideo(post: HTMLElement, signal: AbortSignal) {
  const id = post.dataset.xPost;
  if (!id || !/^[1-9]\d{0,19}$/.test(id)) return;
  const response = await fetch('https://api.fxtwitter.com/i/status/' + id, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) return;
  const data = await response.json();
  const src = data?.tweet?.media?.videos?.[Number(post.dataset.videoIndex) - 1]?.url;
  if (typeof src !== 'string') return;
  const url = new URL(src);
  if (url.origin === 'https://video.twimg.com' && /\.mp4$/i.test(url.pathname)) return url.href;
}

export function observeArticleVideos(root: HTMLElement) {
  const targets = root.querySelectorAll<HTMLElement>('video[data-article-video], [data-x-post]');
  if (!targets.length) return;
  const controller = new AbortController();
  const { signal } = controller;
  const visible = new Set<HTMLElement>();
  const previews = new Map<HTMLElement, HTMLVideoElement>();

  function play(video: HTMLVideoElement) {
    video.muted = true;
    void video.play().catch((error) => {
      if (error.name !== 'AbortError') video.controls = true;
    });
  }

  async function load(post: HTMLElement) {
    const video = document.createElement('video');
    previews.set(post, video);
    const src = await resolveXVideo(post, signal).catch(() => undefined);
    if (!src || signal.aborted) return;
    video.dataset.articleVideo = '';
    video.loop = video.playsInline = video.muted = true;
    video.setAttribute('aria-label', post.textContent || 'X 视频');
    video.addEventListener(
      'error',
      () => {
        video.removeAttribute('src');
        video.remove();
      },
      { signal },
    );
    video.addEventListener('loadeddata', () => video.classList.add('ready'), { signal });
    video.preload = 'none';
    video.src = src;
    post.prepend(video);
    if (visible.has(post)) play(video);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const target = entry.target as HTMLElement;
      const video = target instanceof HTMLVideoElement ? target : previews.get(target);
      if (!entry.isIntersecting) {
        visible.delete(target);
        video?.pause();
      } else {
        visible.add(target);
        if (video?.hasAttribute('src')) play(video);
        else if (!video) void load(target);
      }
    }
  });
  targets.forEach((target) => observer.observe(target));
  return () => {
    observer.disconnect();
    controller.abort();
    targets.forEach((target) => {
      if (target instanceof HTMLVideoElement) target.pause();
    });
    previews.forEach((video) => {
      video.pause();
      video.remove();
    });
  };
}
