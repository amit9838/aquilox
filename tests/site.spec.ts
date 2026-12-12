import { expect, test, type Page } from '@playwright/test';

/** Collects console errors and uncaught exceptions for the page's lifetime. */
function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

for (const theme of ['dark', 'light'] as const) {
  test(`landing page renders cleanly in the ${theme} theme`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    const errors = trackErrors(page);
    const res = await page.goto('');
    expect(res?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Well-crafted software for everyday life.',
    );
    for (const name of [
      'Mousam',
      'Wayfare',
      'BrewLens',
      'Splitly',
      'Mousam in the press',
      'Hi, I’m Amit.',
    ])
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, 'no horizontal scrolling').toBe(0);
    expect(errors).toEqual([]);
  });
}

test('unknown routes show the 404 page', async ({ page }) => {
  const res = await page.goto('this-page-does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page Not Found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('theme toggle switches and remembers the theme', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('theme', 'dark');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('');
  if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
  await page
    .locator(isMobile ? '#site-drawer [data-theme-toggle]' : 'header [data-theme-toggle]')
    .click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('section links jump to their section', async ({ page, isMobile }) => {
  await page.goto('');
  for (const [label, id] of [
    ['Reviews', 'reviews'],
    ['Apps', 'apps'],
    ['About', 'about'],
  ] as const) {
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    const nav = page
      .getByRole(isMobile ? 'dialog' : 'banner')
      .getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: label }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    if (isMobile) await expect(page.locator('#site-drawer')).toBeHidden();
    await expect(page.locator(`#${id}`)).toBeInViewport();
  }
});

test('logo types itself once per session', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('html')).toHaveAttribute('data-typing', '');
  await expect(page.locator('[data-prompt]')).toHaveText('aquilox');
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-typing');
});

test('mobile drawer opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the drawer only exists on small screens');
  await page.goto('');
  const drawer = page.locator('#site-drawer');
  for (const close of ['Escape', 'button', 'backdrop'] as const) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(drawer).toBeVisible();
    if (close === 'Escape') await page.keyboard.press('Escape');
    if (close === 'button') await page.getByRole('button', { name: 'Close menu' }).click();
    if (close === 'backdrop') await page.mouse.click(10, 300);
    await expect(drawer).toBeHidden();
  }
});

test('desktop has no menu button', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only');
  await page.goto('');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
});

test('Mousam screenshot dialog opens and closes', async ({ page }) => {
  await page.goto('');
  const dialog = page.locator('dialog[id^="evidence-"]');
  await page.getByRole('button', { name: 'See screenshot' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('external links open in a new tab, internal ones do not', async ({ page }) => {
  for (const path of ['', 'missing-page']) {
    await page.goto(path);
    const links = await page.locator('a[href]').evaluateAll((as) =>
      as.map((a) => ({
        href: a.getAttribute('href')!,
        target: a.getAttribute('target'),
        rel: a.getAttribute('rel') ?? '',
      })),
    );
    for (const l of links) {
      if (/^https?:/.test(l.href)) {
        expect(l.target, l.href).toBe('_blank');
        expect(l.rel, l.href).toContain('noopener');
      } else if (!l.href.endsWith('.png')) {
        expect(l.target, l.href).toBeNull();
      }
    }
  }
});

test('phone hero leads with the apps and keeps Mousam below the first screen', async ({
  page,
  isMobile,
}) => {
  await page.goto('');
  const lineup = page.locator('#apps ul').first();
  if (!isMobile) {
    await expect(page.getByRole('link', { name: 'Explore the apps' })).toBeHidden();
    return;
  }
  await expect(page.getByRole('link', { name: 'Explore the apps' })).toBeVisible();
  for (const name of ['Mousam', 'Wayfare', 'BrewLens', 'Splitly']) {
    await expect(lineup.getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
  const mousam = await page.locator('#mousam').boundingBox();
  expect(mousam!.y).toBeGreaterThan(page.viewportSize()!.height);
});

test('about links to the portfolio, each social and email', async ({ page }) => {
  await page.goto('');
  const about = page.locator('#about');
  for (const name of ['Portfolio', 'GitHub', 'LinkedIn', 'X', 'Email'])
    await expect(
      about.getByRole('link', { name: new RegExp(`^${name}( \\(opens in a new tab\\))?$`) }),
    ).toBeVisible();
});

test('has link-preview tags and structured data', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://aquilox.com/og.png',
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://aquilox.com/',
  );
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(ld['@type']).toBe('Organization');
  expect(ld.name).toBe('Aquilox');
  expect(ld.founder.name).toBe('Amit Chaudhary');
});

test('live numbers show in full', async ({ page }) => {
  await page.goto('');
  // Refreshed at build time, so match the shape: "128,573 downloads · 499 GitHub stars".
  await expect(page.getByText(/^\d{1,3}(,\d{3})+ downloads · /)).toBeVisible();
  await expect(page.locator('main')).not.toContainText('{');
});

test('each app gets its own section, with its own colours', async ({ page }) => {
  await page.goto('');
  for (const [name, hue, action] of [
    ['Wayfare', 'copper', 'Download'],
    ['BrewLens', 'green', 'Website'],
    ['Splitly', 'gold', 'Website'],
  ]) {
    const section = page.locator(`section[data-hue="${hue}"]`);
    await expect(section.getByRole('heading', { level: 2, name, exact: true })).toBeVisible();
    await expect(section.getByRole('link', { name: new RegExp(action) })).toBeVisible();
  }
  const bg = (hue: string) =>
    page
      .locator(`section[data-hue="${hue}"]`)
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await bg('green')).not.toBe(await bg('gold'));
  expect(await bg('copper')).not.toBe(await bg('gold'));
});

test('Wayfare shows a different screenshot in each theme', async ({ page }) => {
  const shown = async (theme: string) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto('');
    const img = page.locator('#wayfare img[alt="Wayfare screenshot"]:visible');
    await expect(img).toHaveCount(1);
    return img.getAttribute('src');
  };
  const dark = await shown('dark');
  expect(await shown('light')).not.toBe(dark);
});
