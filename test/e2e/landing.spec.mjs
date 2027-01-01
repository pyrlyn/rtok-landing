import { test, expect } from '@playwright/test';

test('static landing content works without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('heading', {level: 1})).toHaveText('Fewer tokens across your AI coding workflow.');
    await expect(page.getByRole('heading', {name:'MCP server'})).toBeVisible();
    await expect(page.getByRole('heading', {name:'API proxy'})).toBeVisible();
    await expect(page.locator('a.brand').first().locator('.brand-mark')).toHaveCSS('background-image', /logo\.svg/);
    await expect(page.locator('a.github')).toHaveAttribute('href','https://github.com/pyrlyn/rtok');
    await page.getByRole('link', {name:'Install RTOK'}).click();
    await expect(page).toHaveURL(/#install$/);
    await expect(page.getByText('brew install pyrlyn/tap/rtok', {exact:false})).toBeVisible();
  } finally {
    await context.close();
  }
});

test('mobile follows system dark mode and stays still under reduced motion', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => {
      window.__rtokFrames = (window.__rtokFrames ?? 0) + 1;
      return raf(callback);
    };
  });
  await page.goto('/');
  await expect(page.locator('#theme')).toHaveValue('system');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
  await expect(page.locator('html')).toHaveCSS('scroll-behavior','auto');
  await expect(page.getByRole('button',{name:'Pause motion'})).toBeHidden();
  expect(await page.locator('canvas').evaluate(el => el.toDataURL().length)).toBeGreaterThan(2_000);
  expect(await page.evaluate(() => window.__rtokFrames ?? 0)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to content')).toBeFocused();
});

test('theme persists and the backdrop can be paused', async ({ page }) => {
  await page.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('html')).toHaveCSS('color-scheme','light');
  await page.getByLabel('Color theme').selectOption('dark');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
  await page.getByRole('button',{name:'Pause motion'}).click();
  await expect(page.getByRole('button',{name:'Resume motion'})).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Color theme')).toHaveValue('dark');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
  await page.getByRole('button',{name:'Resume motion'}).click();
  await expect(page.getByRole('button',{name:'Pause motion'})).toBeVisible();
});

test('a saved theme is set before the page script runs', async ({ page }) => {
  await page.emulateMedia({colorScheme:'light'});
  await page.addInitScript(() => localStorage.setItem('rtok-site-theme','dark'));
  await page.route('**/_astro/*.js',route => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
});

test('copy sends the published Homebrew instructions to the clipboard', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async text => { window.__copied = text; },
    }});
  });
  await page.goto('/#install');
  await page.getByRole('button',{name:'Copy Homebrew commands'}).click();
  await expect(page.getByText('Commands copied.')).toBeVisible();
  const content = await page.locator('#brew-command').textContent();
  expect(await page.evaluate(() => window.__copied)).toBe(content);
  expect(content).toContain('brew install pyrlyn/tap/rtok');
});
