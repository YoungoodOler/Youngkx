import { expect, test } from '@playwright/test';
import photos from '../../app/gallery/photos.json';
import { films } from '../../app/gallery/media';

test('影像分类水滴可中途折返，后退与减少动态效果时选中项跟随页面', async ({ page }) => {
  const ready = page.waitForResponse('**/api/gallery');
  await page.goto('/gallery/');
  await ready;
  const nav = page.getByRole('navigation', { name: '影像分类' });
  const video = nav.getByRole('link', { name: '视频' });
  const photos = nav.getByRole('link', { name: '摄影' });
  const liquid = nav.locator('.gallery-liquid');
  await expect(video).toHaveAttribute('aria-current', 'page');
  await expect(liquid).toBeHidden();

  // Pause the droplet timeline so the second click always lands in mid-flight.
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
  await photos.click();
  await expect(photos).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.photo-wall')).toBeVisible();
  await page.clock.runFor(340);
  await expect(liquid).toBeVisible();
  const mask = nav.locator('mask path');
  const midway = await mask.getAttribute('d');
  expect(midway?.match(/M/g)).toHaveLength(15);
  await video.click();
  await expect(video).toHaveAttribute('aria-current', 'page');
  await expect(mask).toHaveAttribute('d', midway!);
  await page.clock.runFor(400);
  await expect(liquid).toBeHidden();
  await expect(page.locator('.gallery-stage')).toBeVisible();

  await page.goBack();
  await expect(photos).toHaveAttribute('aria-current', 'page');
  await expect(liquid).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(liquid).toBeHidden();
  await video.focus();
  await page.keyboard.press('Enter');
  await expect(video).toHaveAttribute('aria-current', 'page');
  await expect(liquid).toBeHidden();
  expect(await page.locator('.gallery-content').evaluate((el) => el.getAnimations().length)).toBe(
    0,
  );
});

test('视频依分类分行，精选与列表封面铺满卡片', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gallery/');
  const groups = page.locator('.film-group');
  await expect(groups.locator('h2')).toHaveText(['一些短片', '剪辑作品', '自制MV']);
  await expect(groups.nth(0).locator('strong')).toHaveText(['Sail', 'Zwischen den Wänden']);
  await expect(groups.nth(1).locator('strong')).toHaveText(['回顾 2026']);
  await expect(groups.nth(2).locator('strong')).toHaveText(['逃亡', '落叶归根', '无条件']);
  const boxes = await groups.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()));
  expect(boxes[1].top).toBeGreaterThan(boxes[0].bottom);
  expect(boxes[2].top).toBeGreaterThan(boxes[1].bottom);
  const stage = page.locator('.gallery-stage');
  for (const film of films) {
    await expect(stage.locator('h2')).toHaveText(film.title);
    const cover = stage.locator('img');
    await expect(cover).toHaveCSS('object-fit', 'cover');
    await cover.evaluate((img: HTMLImageElement) => img.decode());
    expect(await cover.boundingBox()).toEqual(await stage.boundingBox());
    if (film.id === 'luo-ye-gui-gen' || film.id === 'wu-tiao-jian') {
      await stage.screenshot({ path: testInfo.outputPath(film.id + '.png') });
    }
    await stage.getByRole('button', { name: '下一件作品' }).click();
  }
  for (const img of await groups.locator('img').all()) {
    await expect(img).toHaveCSS('object-fit', 'cover');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
});

test('影像馆分开浏览视频与摄影，保留原有的分享链接', async ({ page }, testInfo) => {
  const videos: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/media/gallery/')) videos.push(request.url());
  });
  await page.goto('/gallery/');
  await expect(page.locator('.gallery-item')).toHaveCount(films.length);
  await expect(page.locator('.photo-wall')).toHaveCount(0);
  await page.locator('.gallery-stage').getByRole('button', { name: '上一件作品' }).click();
  await expect(page.locator('.gallery-stage h2')).toHaveText(films[films.length - 1].title);
  await page.getByRole('link', { name: '摄影' }).click();
  await expect(page).toHaveURL(/gallery\/photos\/$/);
  await expect(page.locator('.gallery-stage,.gallery-item')).toHaveCount(0);
  const tiles = page.locator('.photo-tile');
  await expect(tiles).toHaveCount(0);
  await expect(page.locator('.album-info')).not.toContainText([/张照片/]);
  await expect(page.locator('.album h2')).toHaveText(['港澳', '海', '成都', '城市漫游', '美食']);
  await page
    .locator('.album-stack img')
    .evaluateAll((imgs) =>
      Promise.all(
        imgs
          .filter((img) => img.getBoundingClientRect().top < innerHeight)
          .map((img) => (img as HTMLImageElement).decode()),
      ),
    );
  await page.screenshot({ path: testInfo.outputPath('albums.png'), animations: 'disabled' });
  await page.getByRole('button', { name: '展开港澳相册' }).click();
  await expect(tiles).toHaveCount(photos.filter((p) => p.subtitle === '港澳').length);
  await page.evaluate(() => document.fonts.ready);
  await expect(tiles.first().locator('img')).toHaveJSProperty('complete', true);
  await page.screenshot({ path: testInfo.outputPath('photos.png'), animations: 'disabled' });
  await tiles.first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('澳门暮色');
  await dialog.getByRole('button', { name: '下一件作品' }).click();
  await expect(dialog).toHaveAccessibleName('室内晴天');
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/photos\/#macau$/);
  await page.reload();
  await expect(dialog).toHaveAccessibleName('澳门暮色');
  await expect
    .poll(() => dialog.locator('img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBe(1086);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/photos\/$/);
  await page.goto('/gallery/#bay');
  await expect(page).toHaveURL(/photos\/#bay$/);
  await expect(dialog).toHaveAccessibleName('山海之间');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog).toHaveAccessibleName('岬角');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toHaveAccessibleName('山海之间');
  expect(videos).toEqual([]);
});

test('影像馆相册内重排与弧形画廊拖动', async ({ page }, testInfo) => {
  await page.goto('/gallery/photos/');
  const tiles = page.locator('.photo-tile');
  await page.getByRole('button', { name: '展开海相册' }).click();
  await expect(tiles).toHaveCount(3);
  await page.getByRole('button', { name: '收起海', exact: true }).click();
  await expect(tiles).toHaveCount(0);
  await page.getByRole('button', { name: '展开港澳相册' }).click();
  const before = await tiles.evaluateAll((nodes) => nodes.map((el) => el.ariaLabel));
  await page.getByRole('button', { name: '打乱顺序' }).click();
  await expect
    .poll(() => tiles.evaluateAll((nodes) => nodes.map((el) => el.ariaLabel)))
    .not.toEqual(before);
  await page
    .locator('.photo-masonry')
    .evaluate(async (wall) =>
      Promise.all(wall.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))),
    );
  const overlaps = await tiles.evaluateAll((els) => {
    const rects = els.map((el) => el.getBoundingClientRect());
    return rects.some((a, i) =>
      rects
        .slice(i + 1)
        .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
    );
  });
  expect(overlaps).toBe(false);
  await page.reload();
  await page.getByRole('button', { name: '展开港澳相册' }).click();
  await page.getByRole('button', { name: '弧形画廊' }).click();
  const track = page.locator('.reel-track');
  await expect(page.locator('.reel-foot strong')).toHaveText('澳门暮色');
  await page.screenshot({ path: testInfo.outputPath('reel.png'), animations: 'disabled' });
  const rect = (await track.boundingBox())!;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(rect.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(rect.width / 2 - 120, y, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('.reel-foot strong')).toHaveText('室内晴天');
  await page.locator('.reel-card[tabindex="0"]').click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('室内晴天');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog')).toHaveAccessibleName('澳门暮色');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '瀑布流' }).click();
  await expect(tiles.first()).toBeVisible();
});
test('首页影像精选直接打开相册和影片，浏览首页不加载视频', async ({ page }, testInfo) => {
  const videos: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/media/gallery/')) videos.push(r.url());
  });
  await page.goto('/');
  const gallery = page.locator('.home-gallery');
  // Scroll past the pinned topic animation before checking the two media rows.
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await gallery.scrollIntoViewIfNeeded();
  await expect(page.locator('#topics + .home-gallery')).toHaveCount(1);
  await expect(gallery.locator('.home-films .home-frame')).toHaveCount(3);
  await expect(gallery.locator('.home-albums .home-frame')).toHaveCount(5);
  await expect(gallery).not.toContainText('张照片');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
  await gallery.locator('img').evaluateAll((imgs) =>
    Promise.all(
      imgs.map(async (node) => {
        const img = node as HTMLImageElement;
        img.loading = 'eager';
        await img.decode();
      }),
    ),
  );
  await gallery.screenshot({ path: testInfo.outputPath('featured.png'), animations: 'disabled' });
  expect(videos).toEqual([]);
  const photo = gallery.getByRole('button', { name: /港澳/ });
  await photo.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  await photo.click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('dialog')).toHaveAccessibleName('澳门暮色');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog')).toHaveAccessibleName('室内晴天');
  await page.getByRole('button', { name: '关闭' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL('/');
  await expect(photo).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(y, 0);
  await page.route('**/media/gallery/sail.mp4', (r) => r.abort());
  await gallery.getByRole('link', { name: /Sail/ }).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Sail');
  await expect(page).toHaveURL(/gallery\/#sail$/);
});

test('照片在首页、叠放封面和相册内保持完整比例', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const check = async (selector: string) => {
    const results = await page.locator(selector).evaluateAll(async (images) =>
      Promise.all(
        images.map(async (node) => {
          const img = node as HTMLImageElement;
          img.loading = 'eager';
          await img.decode();
          const style = getComputedStyle(img);
          const w = parseFloat(style.width),
            h = parseFloat(style.height);
          return {
            ratioError: Math.abs(w / h / (img.naturalWidth / img.naturalHeight) - 1),
            fit: style.objectFit,
            transform: style.transform,
          };
        }),
      ),
    );
    expect(results.length).toBeGreaterThan(0);
    for (const result of results) {
      expect(result.ratioError).toBeLessThan(0.003);
      expect(result.fit).not.toBe('cover');
      expect(result.transform).toBe('none');
    }
  };
  await page.goto('/');
  await check('.home-albums img');
  await page.goto('/gallery/photos/');
  await check('.album-stack img');
  await page.getByRole('button', { name: '展开成都相册' }).click();
  await page.locator('.photo-tile').first().hover();
  await check('.photo-tile img');
  await page.getByRole('button', { name: '爬上楼顶' }).click();
  const img = page.getByRole('dialog').locator('img');
  await expect(img).toHaveJSProperty('naturalHeight', 2160);
  await expect(img).toHaveCSS('object-fit', 'contain');
});

test('影像馆只读，关闭上传入口和分片接口', async ({ page, request }) => {
  await page.route('**/api/admin', (route) => route.fulfill({ json: { authorized: true } }));
  await page.goto('/gallery/');
  await expect(page.locator('.gallery-item')).toHaveCount(films.length);
  await expect(page.locator('a[href*="/gallery/upload"]')).toHaveCount(0);
  expect((await request.get('/gallery/upload/')).status()).toBe(404);
  expect((await request.get('/api/gallery')).status()).toBe(200);
  expect((await request.post('/api/gallery')).status()).toBe(405);
  for (const method of ['POST', 'PUT', 'DELETE']) {
    expect((await request.fetch('/api/gallery/uploads', { method })).status()).toBe(410);
  }
});

test('相册封面依次弹入，悬停展开并在移开后复位', async ({ page, isMobile }, testInfo) => {
  await page.goto('/gallery/photos/');
  const stack = page.locator('.bounce-cards').first();
  const cards = stack.locator('.bounce-cards__card');
  const covers = photos.filter((photo) => photo.subtitle === '港澳').slice(0, 5);
  await expect(cards).toHaveCount(covers.length);
  await expect(cards.last()).toHaveAttribute('style', /scale\(1\)/);
  await page.screenshot({ path: testInfo.outputPath('bounce.png') });
  if (isMobile) {
    await cards.last().tap();
    await expect(page.getByRole('dialog')).toHaveAccessibleName(covers[covers.length - 1].title);
    await expect(page.locator('.photo-tile')).toHaveCount(0);
    return;
  }
  const left = async () => (await cards.first().boundingBox())!.x;
  const initial = await left();
  await cards.nth(2).hover({ force: true });
  await expect(cards.nth(2)).toHaveAttribute('data-active', '');
  await expect(cards.nth(2)).toHaveAttribute('style', /rotate\(0deg\) scale\(1.06\)/);
  await expect.poll(left).toBeLessThan(initial - 50);
  await page.screenshot({ path: testInfo.outputPath('hover.png') });
  await page.mouse.move(0, 0);
  await expect(stack.locator('[data-active]')).toHaveCount(0);
  await expect.poll(left).toBeCloseTo(initial, 0);

  await cards.nth(2).hover({ force: true });
  await expect(cards.nth(2)).toHaveAttribute('data-active', '');
  await cards.nth(2).click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('棕榈与铁塔');
  await expect(page).toHaveURL(/#tower$/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(cards.nth(2)).toBeFocused();
});

test('弧形画廊向左循环时卡片保持连续', async ({ page }) => {
  await page.goto('/gallery/photos/');
  await page.getByRole('button', { name: '展开海相册' }).click();
  await page.getByRole('button', { name: '弧形画廊' }).click();
  const reel = page.locator('.photo-reel');
  const previous = reel.getByRole('button', { name: '上一件作品' });
  for (const title of ['岬角', '浪抵礁石', '山海之间']) {
    const prior = await reel.locator('.reel-card').elementHandles();
    await previous.click();
    await expect(reel.locator('.reel-foot strong')).toHaveText(title);
    const shifts = await Promise.all(
      prior.map((el) =>
        el.evaluate((node) =>
          node instanceof Element && node.parentElement
            ? Array.from(node.parentElement.children).indexOf(node)
            : -1,
        ),
      ),
    );
    expect(shifts).toEqual([1, 2, 3, 4, 5, 6, -1]);
  }
});
