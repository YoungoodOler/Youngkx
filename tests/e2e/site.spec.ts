import { expect, test, type Page } from '@playwright/test';
import { createDefaultFriendLinksPayload } from '../../lib/useful-links';

async function useStoredTheme(page: Page, theme: 'dark' | 'light' = 'dark') {
  await page.addInitScript((storedTheme) => {
    localStorage.setItem('youngkx-theme', storedTheme);
    sessionStorage.clear();
  }, theme);
}

async function openPage(page: Page, pathname: string) {
  await page.goto(pathname);
  if (new URL(pathname, 'http://localhost').pathname === '/') {
    await expect(page.getByRole('region', { name: '站点入口' })).toBeVisible();
  }
}

test('首页展示人物插画、阅读入口和三篇最新文章，不请求旧光带', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await useStoredTheme(page);
  await openPage(page, '/');
  await expect(page.getByRole('heading', { name: 'Youngkx Blog' })).toBeInViewport();
  await expect(page.getByRole('link', { name: '浏览文章' })).toBeInViewport();
  await expect(page.locator('.intro-art svg')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.intro-art [data-view="profile"]')).toBeVisible();
  expect(requests).toContain('/illustrations/paper-grain.webp');
  expect(requests.filter((url) => url.startsWith('/fonts/youngkx-sans-'))).toEqual([]);
  await expect(page.locator('.intro')).toHaveCSS('background-image', 'none');
  await expect(page.locator('.brand')).toHaveAttribute('data-sticker-peel', '');
  expect(requests.filter((p) => /\/signal\/|archive-pass|article-titles\.json/.test(p))).toEqual(
    [],
  );
  await page.getByRole('link', { name: '浏览文章' }).click();
  await expect(page).toHaveURL(/#posts$/);
  await expect(page.locator('#posts .recent')).toHaveCount(3);
  await expect(page.locator('#posts h3').first()).toBeInViewport();
  const title = await page.locator('.recent h3').first().innerText();
  await page.locator('.recent').first().click();
  await expect(page.locator('.modern-article-hero h1')).toHaveText(title);
});

test('首页插画从侧脸打字转到正面落下，抓住文章上沿，再走到主题卡旁', async ({ page }) => {
  await openPage(page, '/');
  await page.evaluate(() => document.fonts.ready);
  const art = page.locator('.intro-art');
  const face = art.locator('[data-view]');
  const topic = page.locator('.topic-actor');
  const distance = await page.locator('.intro-sequence').evaluate((el) => el.clientHeight);
  const extra = distance - (await page.locator('.intro').evaluate((el) => el.clientHeight));
  const stage = await art.evaluate((el) => el.clientHeight);
  const takeoff = extra * 0.62;
  const landing = extra + stage * 0.22;
  expect(takeoff).toBeGreaterThan(800);
  expect(landing - takeoff).toBeGreaterThan(550);
  const stool = art.locator('[data-seat]');
  const thought = art.locator('.desk-thought');
  const bubble = thought.locator('.thought-bubble');
  const positions = () =>
    art.evaluate((el) => {
      const seat = el.querySelector('[data-seat]')!.getBoundingClientRect();
      const title = document.querySelector('#home-title')!.getBoundingClientRect();
      return [seat, title].map(({ x, y }) => ({ x, y }));
    });
  const [initialSeat, initialTitle] = await positions();
  const cardHeight = await page
    .locator('#posts .recent')
    .first()
    .evaluate((el) => el.clientHeight);
  const seek = async (frame: number) => {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' }),
      Math.round(
        frame <= 31
          ? (takeoff * frame) / 31
          : frame <= 50
            ? takeoff + ((landing - takeoff) * (frame - 31)) / 19
            : landing + ((distance - landing) * (frame - 50)) / 45,
      ),
    );
    await expect(art).toHaveAttribute('data-frame', String(frame));
  };
  let crouchX = 0;
  const heldPose = async (actor: typeof art, expected: number) => {
    const frames = await actor.evaluate(async (el) => {
      const next = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      await next();
      await next();
      const poses = [];
      for (let i = 0; i < 6; i++) {
        await next();
        poses.push(Number((el as HTMLElement).dataset.frame));
      }
      return poses;
    });
    expect(frames).toEqual(Array(6).fill(expected));
  };
  await expect(art).toHaveAttribute('data-frame', '0');
  const typing = () =>
    art.evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => a.effect?.getTiming().direction),
    );
  expect(await typing()).toEqual(['alternate-reverse', 'alternate']);
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), Math.round(takeoff));
  await heldPose(art, 31);
  expect(await typing()).toEqual([]);
  let wavePosition: number[] | undefined;
  for (const [frame, view] of [
    [0, 'profile'],
    [2, 'profile'],
    [8, 'turning'],
    [10, 'three-quarter'],
    [13, 'front'],
    [17, 'front'],
    [21, 'front'],
    [26, 'front'],
    [29, 'front'],
    [31, 'front'],
    [32, 'front'],
    [34, 'front'],
    [36, 'front'],
    [37, 'front'],
    [41, 'front'],
    [42, 'front'],
    [46, 'front'],
    [49, 'front'],
  ] as const) {
    await seek(frame);
    if (frame === 2) {
      await expect(bubble).toBeHidden();
      await thought.hover();
    }
    if (frame === 17) {
      await page.mouse.move(0, 0);
      await expect(bubble).toBeHidden();
      await thought.hover();
    }
    if (frame >= 2 && frame <= 34) {
      await expect(stool).toBeVisible();
      await expect(thought).toHaveAttribute('aria-expanded', 'true');
      await expect(bubble).toBeVisible();
    }
    if (frame === 36) {
      await expect(stool).toHaveCount(0);
      await expect(thought).toHaveCount(0);
      await page.mouse.move(0, 0);
    }
    if (frame === 46 || frame === 49) {
      const sequence = page.locator('.intro-sequence');
      await expect(sequence).toHaveCSS('overflow-y', 'clip');
      await expect(art.locator('svg > g').first()).not.toHaveAttribute('clip-path');
      const bounds = (await sequence.boundingBox())!;
      expect(bounds.y + bounds.height).toBeCloseTo(
        (await page.locator('#posts').boundingBox())!.y,
        1,
      );
    }
    await expect(face).toHaveAttribute('data-view', view);
    const height = await face.evaluate(
      (el) => el.closest('svg > g > g')!.getBoundingClientRect().height,
    );
    expect(height).toBeLessThanOrEqual(cardHeight);
    const head = (await face.boundingBox())!;
    const shirt = (await art.locator('[data-shirt]').boundingBox())!;
    const headX = head.x + head.width / 2;
    const chestX = shirt.x + shirt.width / 2;
    if (frame <= 32) {
      const [seat, heading] = await positions();
      if (frame <= 26) {
        expect(heading.y).toBeCloseTo(initialTitle.y, 1);
        expect(seat.y).toBeCloseTo(initialSeat.y, 1);
      }
      if (frame === 31) expect(heading.y).toBeLessThan(initialTitle.y - 2);
      expect(seat.y - heading.y).toBeCloseTo(initialSeat.y - initialTitle.y, 1);
      expect(seat.x - heading.x).toBeCloseTo(initialSeat.x - initialTitle.x, 1);
    }
    if (frame >= 13 && frame <= 21) {
      const seat = (await stool.boundingBox())!;
      const position = [headX, head.y - seat.y, chestX, shirt.y - seat.y];
      if (wavePosition)
        position.forEach((value, i) => expect(value).toBeCloseTo(wavePosition![i], 1));
      else wavePosition = position;
    }
    if (frame === 0) {
      expect(await typing()).toEqual(['alternate-reverse', 'alternate']);
      expect(headX).toBeGreaterThan(chestX);
      const keyboard = (await art.locator('[data-keyboard]').boundingBox())!;
      const fingers = art.locator('[data-fingers]');
      await expect(fingers).toHaveCount(2);
      for (const hand of await fingers.all()) {
        const box = (await hand.boundingBox())!;
        expect(box.x + box.width).toBeGreaterThan(keyboard.x);
        expect(box.x + box.width).toBeLessThan(keyboard.x + keyboard.width);
        expect(box.y + box.height).toBeGreaterThan(keyboard.y - 3);
        expect(box.y + box.height).toBeLessThan(keyboard.y + keyboard.height + 1);
      }
    }
    if (view === 'front') expect(Math.abs(headX - chestX)).toBeLessThan(head.width * 0.1);
    if (frame === 31) crouchX = headX;
    if (frame === 32) expect(Math.abs(headX - crouchX)).toBeLessThan(head.width * 0.05);
    if (frame === 37 || frame === 41) {
      const nav = (await page.locator('.nav').boundingBox())!;
      expect(head.y).toBeGreaterThan(nav.y + nav.height);
    }
  }
  const hands = art.locator('[data-grip]');
  await seek(50);
  await expect(hands).toHaveCount(2);
  const width = (await hands.first().boundingBox())!.width;
  await seek(57);
  await expect(art).toHaveAttribute('data-scene', 'catch');
  await seek(71);
  await expect(art).toHaveAttribute('data-scene', 'peek');
  await expect(face).toHaveAttribute('data-view', 'front');
  const edge = await page.locator('#posts').evaluate((el) => el.getBoundingClientRect().top);
  await expect(hands).toHaveCount(2);
  for (const hand of await hands.all()) {
    const rect = (await hand.boundingBox())!;
    expect(rect.y).toBeLessThan(edge);
    expect(rect.y + rect.height).toBeGreaterThan(edge);
  }
  await seek(82);
  await expect(art).toHaveAttribute('data-scene', 'drop');
  await expect(hands).toHaveCount(2);
  for (const hand of await hands.all()) {
    expect((await hand.boundingBox())!.width).toBeCloseTo(width, 1);
  }
  await seek(94);
  await expect(face).toHaveCount(0);
  const cardEdge = (await topic.boundingBox())!.x;
  const walker = topic.locator('[data-view]');
  const hidden = (await walker.boundingBox())!;
  expect(hidden.x + hidden.width).toBeLessThanOrEqual(cardEdge);
  const advance = async (frame: number) => {
    await topic.evaluate((stage, frame) => {
      const sequence = stage.closest<HTMLElement>('.topic-sequence')!;
      const track = stage.closest<HTMLElement>('.topic-stage')!;
      const top = sequence.getBoundingClientRect().top + scrollY;
      const start =
        top +
        stage.getBoundingClientRect().top -
        track.getBoundingClientRect().top -
        innerHeight +
        Math.min(95, innerHeight * 0.14);
      const end = Math.min(
        document.documentElement.scrollHeight - innerHeight,
        top + sequence.clientHeight - track.offsetHeight - parseFloat(getComputedStyle(track).top),
      );
      window.scrollTo({
        top: start + ((end - start) * frame) / 100,
        behavior: 'instant',
      });
    }, frame);
    await heldPose(topic, frame);
  };
  await advance(15);
  await expect(walker).toHaveAttribute('data-view', 'front');
  const peek = (await walker.boundingBox())!;
  expect(peek.x + peek.width * 0.5).toBeGreaterThan(cardEdge);
  await advance(32);
  const withdrawn = (await walker.boundingBox())!;
  expect(withdrawn.x + withdrawn.width).toBeLessThanOrEqual(cardEdge);
  await advance(68);
  await expect(topic.locator('[data-cadence]')).toHaveAttribute('data-cadence', 'walk');
  await expect(walker).toHaveAttribute('data-view', 'profile');
  const walkingHead = (await walker.boundingBox())!;
  const walkingShirt = (await topic.locator('[data-shirt]').boundingBox())!;
  expect(walkingHead.x + walkingHead.width / 2).toBeGreaterThan(
    walkingShirt.x + walkingShirt.width / 2,
  );
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect(topic).toHaveAttribute('data-frame', '100');
  await expect(walker).toHaveAttribute('data-view', 'profile');
  await expect(topic.locator('[data-cadence]')).toHaveAttribute('data-cadence', 'lean');
  const arm = (await topic.locator('[data-arm="-1"]').boundingBox())!;
  expect(Math.abs(arm.x - cardEdge)).toBeLessThan(7);
  const heels = await topic
    .locator('[data-shoe]')
    .evaluateAll((shoes) => shoes.map((s) => s.getBoundingClientRect().left));
  expect(Math.min(...heels) - cardEdge).toBeLessThan(10);
  await expect(topic).toHaveCSS('pointer-events', 'none');
  await seek(42);
  await expect(face).toHaveAttribute('data-view', 'front');
  await seek(0);
  await expect(face).toHaveAttribute('data-view', 'profile');
  await expect(thought).toHaveAttribute('aria-expanded', 'false');
  await expect(topic).toHaveAttribute('data-frame', '0');
});

test('手机主题卡片等宽等高，人物不遮挡文字', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await openPage(page, '/');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 370, 375, 390, 430, 540, 760]) {
    await page.setViewportSize({ width, height: 844 });
    const cards = await page.locator('.topic-index a').evaluateAll((links) =>
      links.map((link) => {
        const r = link.getBoundingClientRect();
        const actor = document.querySelector('.topic-actor')!.getBoundingClientRect();
        return {
          width: r.width,
          height: r.height,
          clear: r.right <= actor.left + 0.1 && link.scrollWidth <= link.clientWidth,
        };
      }),
    );
    expect(cards.length).toBeGreaterThan(1);
    for (const card of cards) {
      expect(card.width).toBeCloseTo(cards[0].width, 1);
      expect(card.height).toBeCloseTo(cards[0].height, 1);
      expect(card.clear).toBe(true);
    }
  }
});

test('减少动效时保留静态插画、主题切换和旧锚点', async ({ page }) => {
  await useStoredTheme(page, 'light');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPage(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.intro-art svg')).toBeVisible();
  expect(
    await page.locator('.intro-art').evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 100));
  await expect(page.locator('.intro-art')).toHaveAttribute('data-frame', '0');
  await expect(page.locator('.topic-actor')).toHaveAttribute('data-frame', '100');
  await expect(page.locator('.intro-art canvas, .brand canvas')).toHaveCount(0);
  await page.getByRole('button', { name: '切换主题' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.site-transition')).toHaveCount(0);
  await page.goto('/#topics');
  await expect(page.getByRole('heading', { name: /主题索引/ })).toBeInViewport();
  const topic = page.locator('.topic-index a').first();
  await topic.click();
  await expect(page).toHaveURL(/\/articles\/#oi$/);
  const oi = page.getByRole('button', { name: 'OI', exact: true });
  await expect(oi).toHaveAttribute('aria-pressed', 'true');
  await expect(oi).toBeInViewport();
  await expect(page.locator('.directory-row').first()).toContainText('OI');
});

test('旧主题书签直达文章筛选，刷新和前进后退都保留筛选', async ({ page }) => {
  await openPage(page, '/categories/#tag-63-73');
  await expect(page).toHaveURL(/\/articles\/#tag-63-73$/);
  const filter = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(filter('CS')).toHaveAttribute('aria-pressed', 'true');
  const rows = page.locator('.directory-row');
  await expect(rows.first()).toBeVisible();
  await expect(rows.filter({ hasNotText: 'CS' })).toHaveCount(0);
  await filter('随笔').click();
  await expect(page).toHaveURL(/\/articles\/#talk$/);
  await page.reload();
  await expect(filter('随笔')).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(filter('CS')).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await expect(filter('随笔')).toHaveAttribute('aria-pressed', 'true');
  await filter('全部').click();
  await expect(page).toHaveURL(/\/articles\/$/);
  await expect(filter('全部')).toHaveAttribute('aria-pressed', 'true');
});

test('顶栏搜索悬停展开，点击后在原位显示下拉结果', async ({ page, isMobile }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/article-titles.json')) requests.push(request.url());
  });
  await openPage(page, '/');
  const trigger = page.getByRole('button', { name: '搜索文章' });
  const field = page.locator('.search-field');
  const input = page.getByRole('combobox', { name: '搜索文章标题' });
  const results = page.getByRole('listbox', { name: '匹配文章' });
  const width = () => field.evaluate((element) => element.clientWidth);
  const collapsed = await width();
  if (!isMobile) {
    await trigger.hover();
    await expect.poll(width).toBeGreaterThan(collapsed + 80);
    await expect(input).toBeVisible();
    await expect(input).not.toBeFocused();
    await expect(results).toBeHidden();
    await page.mouse.move(0, 0);
    await expect.poll(width).toBe(collapsed);
    await trigger.hover();
  }
  expect(requests).toHaveLength(0);
  if (isMobile) await trigger.tap();
  else await input.click();
  await expect(input).toBeFocused();
  await expect(results.getByRole('option').first()).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(width).toBeGreaterThan(collapsed + 80);
  const box = (await field.boundingBox())!;
  const list = (await results.boundingBox())!;
  expect(list.y).toBeGreaterThanOrEqual(box.y + box.height);
  expect(list.y - box.y - box.height).toBeLessThan(32);
  expect(list.x).toBeGreaterThanOrEqual(0);
  expect(list.x + list.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (!isMobile) expect(Math.abs(list.x + list.width - box.x - box.width)).toBeLessThan(2);
  await page.getByRole('button', { name: '切换主题' }).click();
  await expect(results).toBeHidden();
  await expect.poll(width).toBe(collapsed);
  await page.keyboard.press('/');
  await expect(input).toBeFocused();
  await page.getByRole('button', { name: '关闭搜索' }).click();
  await expect.poll(width).toBe(collapsed);
  expect(requests).toHaveLength(1);
});

test('标题搜索延迟加载，支持键盘、中文和子章节直达', async ({ page, isMobile }) => {
  await openPage(page, '/');
  const search = page.getByRole('combobox', { name: '搜索文章标题' });
  const menu = page.getByRole('button', { name: '切换菜单' });
  if (isMobile) await menu.tap();
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  if (isMobile) await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await search.dispatchEvent('keydown', { key: 'Escape', isComposing: true });
  await expect(search).toBeFocused();
  await search.fill('no-such-subject');
  await expect(page.getByText('没有匹配的文章，试试其他关键词。')).toBeVisible();
  await search.fill('C++');
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await search.press('ArrowDown');
  await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
  await search.press('Escape');
  await expect(search).toBeHidden();
  await expect(page.getByRole('button', { name: '搜索文章' })).toBeFocused();
  await page.keyboard.press('/');
  await expect(search).toHaveValue('');
  await search.fill('并查集');
  await search.press('Enter');
  await expect(page).toHaveURL(/disjoint-set-union\/$/);
  await expect(page.locator('.modern-article-hero h1')).toContainText('并查集');
  await page.getByRole('button', { name: '搜索文章' }).click();
  await search.fill('printf');
  await page.getByRole('option').first().click();
  await expect(page.locator('.modern-article-hero h1')).toContainText('printf');
});

test('文章归档按主题过滤，紧凑视图不改变结果', async ({ page }) => {
  await openPage(page, '/articles/');
  const rows = page.locator('.directory-row');
  const total = await rows.count();
  expect(total).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Web', exact: true }).click();
  await expect(rows.first()).toContainText('Web');
  const filtered = await rows.count();
  expect(filtered).toBeLessThan(total);
  const compact = page.getByRole('button', { name: '紧凑列表' });
  await compact.click();
  await expect(rows.locator('p, img')).toHaveCount(0);
  await expect(rows).toHaveCount(filtered);
  await compact.click();
  await expect(rows.locator('p').first()).toBeVisible();
  await expect(rows.locator('img').first()).toHaveAttribute('src', '/illustrations/response.svg');
  await page.getByRole('button', { name: '全部', exact: true }).click();
  await expect(rows).toHaveCount(total);
});

test('文章归档按文章配图，保留正文分段且图片和标签不遮住标题', async ({ page, isMobile }) => {
  await useStoredTheme(page);
  await openPage(page, '/articles/');
  const rows = page.locator('.directory-row');
  const sample = rows.filter({ hasText: 'C++随机化算法' });
  await expect(sample.locator('.archive-opening p').first()).toContainText('随机化，就是在程序');
  await expect(sample.locator('.archive-opening p').nth(1)).toContainText('例如，给定数组');
  await expect(sample.locator('time')).toHaveAttribute('datetime', '2026-11-19');
  await expect(sample).toHaveAccessibleName('C++随机化算法');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.directory-header h1')).toHaveText('Article Archive');
  await expect(page.locator('.page-backdrop, .directory-header img')).toHaveCount(0);
  await expect(sample.locator('.article-cover img')).toHaveAttribute(
    'src',
    '/illustrations/random-pivot.svg',
  );
  await expect(sample.locator('h2')).toHaveCSS('font-family', /Youngkx Sans SC/);
  await expect(sample.locator('h2')).toHaveCSS('font-weight', '700');
  for (const width of isMobile ? [390, 320, 740] : [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
    const failures = await rows.evaluateAll((links) =>
      links
        .filter((link) => {
          const rect = (selector: string) => link.querySelector(selector)!.getBoundingClientRect();
          const title = rect('h2');
          const overlaps = (box: DOMRect) =>
            box.right > title.left &&
            box.left < title.right &&
            box.bottom > title.top &&
            box.top < title.bottom;
          return (
            link.scrollWidth > link.clientWidth + 1 ||
            (link.querySelector('.article-cover') !== null && overlaps(rect('.article-cover'))) ||
            overlaps(rect('time')) ||
            overlaps(rect('.archive-tags'))
          );
        })
        .map((link) => link.getAttribute('href')),
    );
    expect(failures, '归档宽度 ' + width).toEqual([]);
  }
  await sample.click();
  await expect(page.locator('.article-illustration')).toHaveAttribute(
    'src',
    '/illustrations/random-pivot.svg',
  );
  for (const selector of ['.modern-article-hero h1', '.modern-article-content h2']) {
    const heading = page.locator(selector).first();
    await expect(heading).toHaveCSS('font-family', /Youngkx Sans SC/);
    await expect(heading).toHaveCSS('font-weight', '700');
  }
});

test('首页和内页导航一致，手机菜单支持键盘退出', async ({ page }) => {
  await openPage(page, '/');
  const menu = page.getByRole('button', { name: '切换菜单' });
  const nav = page.getByRole('navigation', { name: '主导航' });
  for (const [name, url] of [
    ['Articles', 'articles'],
    ['About', 'about'],
    ['Home', '#top'],
  ]) {
    if (await menu.isVisible()) {
      await expect(nav).toBeHidden();
      await menu.click();
      await expect(nav).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await menu.click();
    }
    await expect(nav.getByRole('link')).toHaveText([
      'Home',
      'Articles',
      'Gallery',
      'Links',
      'Repo',
      'About',
    ]);
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp('/' + url + (url[0] === '#' ? '' : '/') + '$'));
    await expect(page.locator('.nav-links [aria-current]')).toHaveText(name);
    await expect(page.locator('.menu')).toHaveAttribute('aria-expanded', 'false');
  }
});

test('首页常见宽度下插画与文字不重叠，页面无水平溢出', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPage(page, '/');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 430, 760, 768, 901, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const { gap, overflow } = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const art = box('.intro-art');
      const gap =
        window.innerWidth <= 760
          ? art.top - box('.intro-actions').bottom
          : art.left - box('.intro-copy .period').right;
      return { gap, overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    expect(gap, String(width)).toBeGreaterThan(0);
    expect(overflow, String(width)).toBeLessThan(2);
  }
});

test('首页友链卡片进入独立目录页', async ({ page }) => {
  await useStoredTheme(page);
  await page.route('**/api/links', async (route) => {
    await route.fulfill({
      json: createDefaultFriendLinksPayload(),
      headers: { 'Cache-Control': 'no-store' },
    });
  });
  await openPage(page, '/#interactive-cards');

  const linksCard = page.getByRole('link', { name: '打开友链' });
  await expect(linksCard).toHaveAttribute('href', '/links/');
  await expect(linksCard).toBeInViewport({ ratio: 0.9 });
  await linksCard.click();

  await expect(page).toHaveURL(/\/links\/$/, { timeout: 5_000 });
  await expect(page).toHaveTitle('Links | Youngkx');
  await expect(page.getByRole('heading', { level: 1, name: 'Links', exact: true })).toBeVisible();
  await expect(page.locator('.page-backdrop')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Contact Me' })).toBeVisible();
  await expect(page.getByText('朋友们的网站与博客。')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '申请友链' })).toHaveCount(0);
  await expect(page.locator('.global-particle-scene, .home-ascii-background')).toHaveCount(0);
});

test('友链目录将站点渲染为长方形小卡片', async ({ page }, testInfo) => {
  await useStoredTheme(page);
  await page.route('**/api/links', async (route) => {
    await route.fulfill({
      json: {
        version: 1,
        updatedAt: new Date(
          Date.parse(createDefaultFriendLinksPayload().updatedAt ?? '2026-08-14') + 1000,
        ).toISOString(),
        ownerNote: '这一段是站长写的手记。\n\n第二段。',
        groups: [
          {
            id: 'friends',
            title: 'Friends',
            description: '',
            links: Array.from({ length: 23 }, (_, index) => index + 1).map((index) => ({
              id: `friend-${index}`,
              title: `朋友 ${index} 的博客`,
              href: `https://example.com/friend-${index}`,
              label: '旧版标签',
              description: '记录编程与生活。',
              ...(index === 1 && { avatar: '/avatar.webp' }),
            })),
          },
        ],
      },
    });
  });
  await openPage(page, '/links/');

  await expect(page.getByRole('link', { name: /管理友链/ })).toHaveCount(0);
  await expect(page.locator('.friend-links-directory h2')).toHaveText([
    'Youngkx',
    'Friends',
    '友链',
  ]);
  const note = page.locator('.friend-links-directory > .friend-links-owner-note');
  await expect(note).toHaveText('这一段是站长写的手记。 第二段。');
  await expect(page.getByRole('heading', { name: '站长手记' })).toHaveCount(0);
  const cards = page.locator('.friend-link-card');
  await expect(cards).toHaveCount(23);
  const last = (await cards.last().boundingBox())!;
  expect((await note.boundingBox())!.y).toBeGreaterThan(last.y + last.height);
  await expect(cards.first()).toHaveAttribute('href', 'https://example.com/friend-1');
  await expect(cards.first()).toContainText('记录编程与生活。');
  await expect(cards.first()).not.toContainText(/旧版标签|↗/);
  const first = (await cards.nth(0).boundingBox())!;
  const second = (await cards.nth(1).boundingBox())!;
  const third = (await cards.nth(2).boundingBox())!;
  expect(first.width).toBeGreaterThan(first.height);
  if (testInfo.project.name.startsWith('mobile')) {
    expect(second.x).toBe(first.x);
    expect(second.y).toBeGreaterThan(first.y);
    expect(third.y).toBeGreaterThan(second.y);
  } else {
    expect(second.x).toBeGreaterThan(first.x);
    expect(second.y).toBe(first.y);
    expect(third.y).toBeGreaterThan(first.y);
  }
  const avatar = cards.first().locator('.friend-link-avatar');
  await expect(avatar).toBeVisible();
  await expect(avatar).toHaveCSS('width', '64px');
  expect((await avatar.boundingBox())!.x).toBeGreaterThan(first.x + first.width / 2);
  await expect(cards.nth(1).locator('img')).toHaveCount(0);
  if (!testInfo.project.name.startsWith('mobile')) {
    const sidebar = page.locator('.friend-links-sidebar');
    for (const top of [580, 660]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await expect.poll(async () => (await sidebar.boundingBox())?.y ?? 0).toBeCloseTo(114, 0);
    }
  }
});

test('友链页的右侧表单将留言发布到左侧列表', async ({ page, request }, testInfo) => {
  const query = new URLSearchParams({ article: '/links/' }).toString();
  const title = `访客博客 ${Date.now()}`;
  const application = `站点名称：${title}\n网址：https://example.com/\n简介：记录学习。`;
  let commentId: number | undefined;
  try {
    await openPage(page, '/links/');
    const contact = page.getByRole('region', { name: 'Contact Me' });
    const outlook = contact.getByRole('link', { name: 'ykx756474427@outlook.com' });
    await expect(outlook).toHaveAttribute('href', 'mailto:ykx756474427@outlook.com');
    await expect(outlook).toHaveCSS('text-decoration-line', 'none');
    expect(
      await outlook.evaluate((link) => {
        const text = document.createRange();
        text.selectNode(link.firstChild!);
        const arrow = link.querySelector('span')!;
        return arrow.getBoundingClientRect().left - text.getBoundingClientRect().right;
      }),
    ).toBeLessThan(10);
    await expect(contact.getByRole('link', { name: 'ykx756474427@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:ykx756474427@gmail.com',
    );
    const guestbook = page.getByRole('region', { name: /^留言板/ });
    await expect(guestbook).toBeVisible();
    const board = (await guestbook.boundingBox())!;
    const contactBounds = (await contact.boundingBox())!;
    const directory = (await page.locator('.friend-links-directory').boundingBox())!;
    const messages = page.locator('.friend-links-messages');
    const messageBounds = (await messages.boundingBox())!;
    expect(board.y).toBeGreaterThanOrEqual(contactBounds.y + contactBounds.height);
    expect(board.width).toBeCloseTo(contactBounds.width, 1);
    expect(board.x).toBeCloseTo(contactBounds.x, 1);
    expect(messageBounds.x).toBeCloseTo(directory.x, 1);
    if (testInfo.project.name.startsWith('mobile')) {
      for (const section of [contact, guestbook, messages]) {
        await expect(section).toHaveCSS('border-top-width', '1px');
        await expect(section).toHaveCSS('padding-top', '28px');
      }
    } else {
      expect(board.x).toBeGreaterThan(messageBounds.x);
    }
    await expect(page.getByRole('button', { name: '点赞文章' })).toHaveCount(0);
    await page.getByRole('textbox', { name: /^邮箱/ }).fill('reader@example.com');
    await page.getByPlaceholder('随便写点什么吧').fill(application);
    const pending = page.waitForResponse(
      (response) =>
        response.url().includes('/api/articles/comments?') &&
        response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: '发布留言' }).click();
    const response = await pending;
    expect(response.status()).toBe(201);
    commentId = (await response.json()).comment.id;
    await expect(page.getByText('留言已发布。')).toBeVisible();
    await expect(messages.getByText(/访客博客/).filter({ hasText: title })).toBeVisible();
    await page.goto(`/links/#comment-${commentId}`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const published = page.locator(`#comment-${commentId}`);
    await expect(published).toContainText('https://example.com/');
    await expect(published).toBeFocused();
    await expect(page.locator('.friend-link-card').filter({ hasText: title })).toHaveCount(0);
  } finally {
    if (commentId) await request.delete(`/api/articles/comments/${commentId}?${query}`);
  }
});

test('友链管理页能直接新增友链并保存发布', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), '桌面视口验证完整编辑流程');
  await useStoredTheme(page);
  let savedPayload = { version: 1, updatedAt: null as string | null, groups: [] };
  let publishStatus = 'queued';
  await page.route('**/api/admin', (route) => route.fulfill({ json: { authorized: true } }));
  await page.route('**/api/links', async (route) => {
    if (route.request().method() === 'PUT') {
      savedPayload = {
        ...route.request().postDataJSON(),
        updatedAt: new Date(
          Date.parse(createDefaultFriendLinksPayload().updatedAt ?? '2026-08-14') + 1000,
        ).toISOString(),
      };
    }
    await route.fulfill({
      json: savedPayload,
      headers: { 'X-Friend-Links-Publish': publishStatus },
    });
  });
  await openPage(page, '/links/manage/');

  await page.getByRole('button', { name: /新增站点/ }).click();
  await page.getByLabel('站点名称').fill('朋友的博客');
  await page.getByLabel('站点网址').fill('https://example.com/');
  await page.getByLabel('头像网址').fill('/avatar.webp');
  await page.getByLabel('站点简介').fill('记录学习和生活。');
  await page.getByLabel('分组', { exact: true }).selectOption('friends');
  await page.getByLabel('站长手记').fill('写给路过的朋友。');
  await page.getByRole('button', { name: '保存更改' }).click();

  await expect(page.getByText('已保存更改。')).toBeVisible();
  expect(savedPayload).toMatchObject({
    version: 1,
    ownerNote: '写给路过的朋友。',
    groups: [
      { title: 'Youngkx', links: [] },
      {
        title: 'Friends',
        links: [
          {
            title: '朋友的博客',
            href: 'https://example.com/',
            description: '记录学习和生活。',
            avatar: '/avatar.webp',
          },
        ],
      },
      { title: '友链', links: [] },
    ],
  });
  await page.getByRole('link', { name: '查看友链页' }).click();
  await expect(page.locator('.friend-links-directory > .friend-links-owner-note')).toHaveText(
    '写给路过的朋友。',
  );
  await expect(
    page.getByRole('region', { name: 'Friends' }).locator('.friend-link-avatar'),
  ).toBeVisible();

  await openPage(page, '/links/manage/');
  const uploaded = page.waitForRequest(
    (request) => request.url().endsWith('/api/links') && request.method() === 'PUT',
  );
  await page.locator('input[type="file"]').setInputFiles({
    name: 'friend-links.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...savedPayload, ownerNote: '从 JSON 上传的站长手记。' })),
  });
  expect((await uploaded).postDataJSON().ownerNote).toBe('从 JSON 上传的站长手记。');
  await expect(page.getByText('GitHub 已接收发布请求。')).toBeVisible();

  publishStatus = 'unconfirmed';
  await page.getByRole('button', { name: '保存更改' }).click();
  await expect(page.getByText('已保存更改。发布请求未确认')).toBeVisible();
});

test('主题切换不显示粒子幕并记住主题', async ({ page }) => {
  await useStoredTheme(page);
  await openPage(page, '/articles/');

  const header = page.locator('.inner-header');
  const themeToggle = header.getByRole('button', { name: '切换主题' });
  const menu = header.getByRole('button', { name: '切换菜单' });
  const mobile = await menu.isVisible();
  await expect(themeToggle).toBeInViewport({ ratio: 1 });
  await expect(page.locator('footer .theme-toggle')).toHaveCount(0);
  if (mobile) {
    await expect(page.locator('.status-bar-background')).toHaveCSS(
      'background-color',
      'rgb(8, 9, 13)',
    );
  }
  await themeToggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.site-transition, .site-transition-canvas')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('youngkx-theme'))).toBe('light');
  const lightBackground = 'rgb(247, 247, 250)';
  await expect(page.locator('body')).toHaveCSS('background-color', lightBackground);
  if (mobile) {
    await expect(page.locator('.status-bar-background')).toHaveCSS(
      'background-color',
      lightBackground,
    );
    await menu.click();
    await expect(header.locator('.header-nav-panel')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Article Archive' })).toBeVisible();
  await expect(
    page.locator('.global-particle-scene, .home-ascii-background, .dot-grid'),
  ).toHaveCount(0);
});

test('内页的 Sticker Peel Logo 可以返回首页', async ({ page }) => {
  await useStoredTheme(page);
  await page.goto('/articles/', { waitUntil: 'domcontentloaded' });

  const brand = page.getByRole('link', { name: 'Youngkx Blog 首页' });
  await expect(brand).toHaveAttribute('data-sticker-peel', '');
  await brand.click();
  await expect(page).toHaveURL(/\/#top$/, { timeout: 5_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Youngkx Blog' })).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(3);
});

test('贴纸 Logo 跟随鼠标和触点从四个方向卷边', async ({ page, context }, testInfo) => {
  await useStoredTheme(page);
  await page.goto('/articles/', { waitUntil: 'domcontentloaded' });
  const brand = page.getByRole('link', { name: 'Youngkx Blog 首页' });
  await expect(brand).toHaveAttribute('data-sticker-peel', '');
  const canvas = brand.locator('canvas');
  const box = await brand.boundingBox();
  if (!box) throw new Error('未找到顶栏 Logo 的位置');
  expect(
    await canvas.evaluate((element: HTMLCanvasElement) => element.width),
  ).toBeGreaterThanOrEqual(Math.round(box.width * 3));

  const touch = testInfo.project.name.startsWith('mobile')
    ? await context.newCDPSession(page)
    : undefined;
  try {
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const position = {
        x: box.width * (0.5 + 0.32 * x),
        y: box.height * (0.5 + 0.32 * y),
      };
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x: box.x + position.x, y: box.y + position.y }],
        });
      } else {
        await brand.hover({ position });
      }
      await expect
        .poll(() =>
          canvas.evaluate((element: HTMLCanvasElement) => {
            const gl = element.getContext('webgl2');
            const program = gl?.getParameter(gl.CURRENT_PROGRAM);
            if (!gl || !program) return null;
            const direction = gl.getUniformLocation(program, 'uDir');
            if (!direction) return null;
            const value = gl.getUniform(program, direction) as Float32Array;
            return Array.from(value, (axis) => (Math.abs(axis) > 0.4 ? Math.sign(axis) : 0));
          }),
        )
        .toEqual([-x, -y]);
      if (touch)
        await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    }
  } finally {
    await touch?.detach();
  }
});

test('文章代码块能够识别语言并复制', async ({ page }) => {
  await useStoredTheme(page);
  await openPage(page, '/2023/11/05/printf用法详解/');

  const copyButton = page.locator('.code-copy').first();
  const language = page.locator('.code-language').first();
  await expect(copyButton).toBeVisible();
  await expect(language).not.toHaveText('');
  await copyButton.click();
  await expect(copyButton).toContainText('已复制');
});
test('长文目录追踪当前标题，移动端浮层可关闭', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/2026/11/19/cpp-randomization/');
  await page.evaluate(() => document.fonts.ready);
  const headings = page.locator('.modern-article-content :is(h2,h3)');
  await expect(page.locator('.modern-toc a').first()).toHaveAttribute('aria-current', 'location');
  const target = headings.nth(5);
  await target.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
  const active = page.locator('.modern-toc [aria-current]');
  await expect(active).toHaveAttribute('href', '#' + (await target.getAttribute('id')));
  const button = page.locator('.article-toc-toggle');
  if (await button.isVisible()) {
    await button.click();
    await expect(active).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
    if ((page.viewportSize()?.width ?? 0) <= 900) {
      await button.click();
      await page.getByRole('button', { name: '关闭目录' }).click();
      await expect(button).toBeFocused();
      await button.click();
      await page.locator('.modern-toc a').nth(2).click();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(active).toHaveAttribute(
        'href',
        '#' + (await headings.nth(2).getAttribute('id')),
      );
      await expect
        .poll(() =>
          headings.nth(2).evaluate((el) => {
            const bar = document.querySelector('.modern-article-tools')!;
            return el.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
          }),
        )
        .toBeGreaterThan(0);
    }
  }
});

test('首页脚本接管前后和站内返回时人物尺寸稳定', async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/*.js', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const pose = () =>
    page.locator('.intro-art [data-view], .intro-art [data-seat]').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return [x, y, width, height];
      }),
    );
  await expect(page.locator('.intro-art [data-seat]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const initial = await pose();
  release();
  await page.waitForLoadState('load');
  await expect(page.locator('.brand')).toHaveAttribute('data-sticker-peel', '');
  expect(await pose()).toEqual(initial);
  await page.locator('.section-top a[href="/articles/"]').click();
  await expect(page).toHaveURL(/articles\/$/);
  await page.locator('.brand').click();
  await expect(page.locator('.intro-art')).toHaveAttribute('data-frame', '0');
  await expect.poll(pose).toEqual(initial);
});
