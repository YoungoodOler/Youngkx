import { expect, test } from '@playwright/test';

test('浏览器禁用存储时仍可切换主题及使用链接管理', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, key, {
        get() {
          throw new DOMException('Storage blocked', 'SecurityError');
        },
      });
    }
  });
  await page.route('**/api/links', (route) =>
    route.fulfill({
      json: { version: 1, updatedAt: null, groups: [] },
    }),
  );
  await page.route('**/api/admin', (route) =>
    route.fulfill({
      json: { authorized: route.request().headers().authorization === 'Bearer fixture-token' },
    }),
  );
  await page.goto('/links/manage/');
  const toggle = page.locator('.theme-toggle');
  await expect(toggle.locator('.theme-label')).toHaveText('Light');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const save = page.getByRole('button', { name: '保存更改' });
  await expect(save).toBeHidden();
  await page.getByRole('button', { name: '站长登录' }).click();
  await page.getByLabel('管理口令', { exact: true }).fill('fixture-token');
  await page.getByRole('button', { name: '登录', exact: true }).click();
  const actions = page.getByRole('dialog', { name: '站长操作' });
  await expect(actions).toBeVisible();
  await actions.getByRole('button', { name: '关闭' }).click();
  await expect(save).toBeVisible();
  await expect(page.getByLabel('站长手记')).toBeEditable();
  expect(errors).toEqual([]);
});
