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
  const frames = root.querySelectorAll<HTMLElement>('[data-video-frame]');
  if (!frames.length) return;
  const controller = new AbortController();
  const { signal } = controller;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const video = entry.target.querySelector('video');
      if (!video?.hasAttribute('src')) continue;
      if (entry.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    }
  });

  frames.forEach((frame) => {
    const video = frame.querySelector('video')!;
    const status = frame.querySelector<HTMLElement>('[role="status"]')!;
    let timer: number | undefined;

    function update(state: 'failed' | 'ready') {
      clearTimeout(timer);
      frame.dataset.state = state;
      status.textContent = state === 'failed' ? '视频加载失败' : '';
    }
    video.addEventListener('error', () => update('failed'), { signal });
    video.addEventListener('loadeddata', () => update('ready'), { signal });
    if (video.error) update('failed');
    else if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) update('ready');

    const preload = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || signal.aborted) return;
        preload.disconnect();
        if (frame.hasAttribute('data-x-post') && !video.hasAttribute('src')) {
          const src = await resolveXVideo(frame, signal).catch(() => undefined);
          if (signal.aborted) return;
          if (!src) return update('failed');
          video.src = src;
        }
        if (!frame.dataset.state) {
          video.preload = 'auto';
          timer = window.setTimeout(() => update('failed'), 15000);
        }
        observer.observe(frame);
      },
      { rootMargin: '400px 0px' },
    );
    preload.observe(frame);
    signal.addEventListener('abort', () => {
      preload.disconnect();
      clearTimeout(timer);
      video.pause();
      delete frame.dataset.state;
      status.textContent = '视频加载中…';
    });
  });
  return () => {
    observer.disconnect();
    controller.abort();
  };
}
