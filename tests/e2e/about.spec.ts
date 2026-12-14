import { expect, test } from '@playwright/test';
import { author, githubProfileUrl } from '../../lib/author';

test('关于页直接展示个人简介、项目与个人经历，不加载首屏特效', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/about/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kian Youngkx');
  await expect(
    page.getByText('计算机科学与技术专业本科在读。平时主要写C++、学习算法、玩AI。', {
      exact: true,
    }),
  ).toBeInViewport();
  const projects = page.getByRole('region', { name: /项目展示/ });
  await expect(projects.getByRole('heading', { name: 'Layer' })).toBeInViewport();
  await expect(projects.getByRole('link', { name: /Layer/ })).toHaveAttribute(
    'href',
    githubProfileUrl + '/Layer',
  );
  await expect(projects.getByRole('link', { name: /Youngkx Blog/ })).toHaveAttribute(
    'href',
    githubProfileUrl + '/Youngkx.github.oi',
  );
  await expect(projects.getByRole('link', { name: /简单计算机/ })).toHaveAttribute(
    'href',
    '/demos/simple-computer/',
  );
  await expect(
    page.locator('.about-content canvas, .page-backdrop, .tech-text, .lanyard'),
  ).toHaveCount(0);
  expect(requests.filter((path) => /^\/(signal|archive-pass)\//.test(path))).toEqual([]);

  const timeline = page.getByRole('region', { name: /个人经历/ });
  const milestone = timeline.getByRole('listitem');
  await expect(milestone).toHaveCount(1);
  await expect(milestone.locator('time')).toHaveAttribute('datetime', '2023-10');
  await expect(milestone).toHaveText(/2023\.10\s*建立了这个 blog 网站/);
  await expect(timeline.getByRole('link')).toHaveCount(0);
  const demoHref = await projects.getByRole('link', { name: /简单计算机/ }).getAttribute('href');
  expect((await page.request.get(demoHref!)).status()).toBe(200);
});

test('关于页保留联系方式和留言入口，窄屏下各区块顺序正确', async ({ page }) => {
  await page.goto('/about/#contact');
  const contact = page.getByRole('region', { name: '联系我' });
  await expect(contact).toBeInViewport();
  for (const { label, href } of author.links) {
    await expect(contact.getByRole('link', { name: label })).toHaveAttribute('href', href);
  }
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 821, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const profile = rect('.about-profile');
      const work = rect('.about-work');
      const contact = rect('#contact');
      return {
        gap:
          window.innerWidth <= 820
            ? Math.min(work.top - profile.bottom, contact.top - work.bottom)
            : work.left - Math.max(profile.right, contact.right),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(layout.gap, String(width)).toBeGreaterThan(0);
    expect(layout.overflow, String(width)).toBeLessThan(2);
  }
  await contact.getByRole('link', { name: '留言板' }).click();
  await expect(page).toHaveURL(/\/links\/#article-interactions$/);
  await expect(page.locator('#article-interactions')).toBeVisible();
});
