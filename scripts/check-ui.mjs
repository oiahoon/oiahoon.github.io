import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const dist = resolve(import.meta.dirname, '../dist');
const screenshots = resolve(import.meta.dirname, '../.astro/ui-screenshots');
const origin = 'https://notes.test';
const externalPhotos = new Set();
const phone = { width: 390, height: 844 };
assert(existsSync(resolve(dist, 'index.html')), 'Build the site with npm run build first.');

// Serve the actual build through Playwright, with no port, CDN or analytics needed.
async function serve(route) {
  const url = new URL(route.request().url());
  if (url.hostname === 'images.unsplash.com') externalPhotos.add(url.href);
  if (url.origin !== origin && !url.pathname.startsWith('/photos/works/')) {
    if (route.request().resourceType() !== 'image') return route.abort();
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#786c61"/></svg>',
    });
  }
  const path = decodeURIComponent(url.pathname);
  const file = resolve(dist, '.' + path, path.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(dist + sep) || !existsSync(file)) return route.fulfill({ status: 404 });
  return route.fulfill({ path: file });
}

async function openPage(options = {}) {
  const page = await browser.newPage({
    baseURL: origin, viewport: phone, colorScheme: 'light', reducedMotion: 'reduce',
    serviceWorkers: 'block', ...options,
  });
  page.setDefaultTimeout(10_000);
  await page.route('**/*', serve);
  return page;
}

async function capture(page, name) {
  await page.screenshot({ path: resolve(screenshots, name + '.png'), animations: 'disabled' });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow on ' + name);
}

async function checkReading(page) {
  await page.goto('/');
  const notes = page.locator('.home-hero__actions a[href="/articles/"]');
  await notes.waitFor();
  assert(await notes.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), 'Notes below the fold');
  await notes.click();
  await page.locator('.articles-entry-title a').first().waitFor();

  // Select by content, so changing the newest post does not change the assertions.
  const article = await page.locator('.articles-entry-title a').evaluateAll(async links => {
    for (const link of links) {
      const html = await (await fetch(link.href)).text();
      const body = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-article-content]');
      if (body?.querySelector('h2') && body.querySelector('p a[href]')) return link.href;
    }
  });
  assert(article, 'Need a published article with a heading and inline link');
  await page.locator('.articles-topic-link--all').click();
  await page.waitForURL('**/tags/#articles');
  await page.locator('#articles .tag-index__item').first().waitFor();
  await page.locator('#photography .tag-index__item').first().waitFor();

  await page.addInitScript(() => {
    Object.defineProperty(navigator.connection, 'saveData', { value: true });
    // Inspect before the load event, even when all resources are cached.
    document.addEventListener('DOMContentLoaded', () => {
      const content = document.querySelector('[data-article-content]');
      window.readableAtDOMReady = content?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    }, { once: true });
  });
  await page.goto(article);
  assert(await page.evaluate(() => window.readableAtDOMReady), 'Save-Data hides static text until load');
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.waitForSelector('html[data-theme="' + colorScheme + '"]');
    await page.locator('[data-article-content] h2').first().evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture(page, 'article-' + colorScheme);
    const ratios = await page.locator('[data-article-content]').evaluate(body => {
      // Canvas converts both rgb() and color-mix() results to sRGB pixels.
      const ctx = document.createElement('canvas').getContext('2d');
      function luminance(color) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const pixel = ctx.getImageData(0, 0, 1, 1).data;
        return [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
          const c = pixel[index] / 255;
          return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        }, 0);
      }
      const background = luminance(getComputedStyle(document.documentElement).backgroundColor);
      return ['p', 'h2', 'p a[href]'].map(selector => {
        const text = luminance(getComputedStyle(body.querySelector(selector)).color);
        return [selector, (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)];
      });
    });
    for (const [selector, ratio] of ratios) assert(ratio >= 4.5, colorScheme + ' ' + selector + ' contrast ' + ratio);
  }
  await page.locator('[data-theme-toggle]').click();
  await page.waitForSelector('html[data-theme="light"]');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light', 'Manual preference lost');
  console.log('Passed discovery, Save-Data, article contrast and theme checks', article);
}

async function checkPhotography(page) {
  await page.goto('/photography/');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.locator('[data-photo-filter="trees"]').click();
  // Regression fixture: "A Person Is Petting A Cat On The Street".
  const cat = page.locator('[data-photo-filter-groups]:has(a[href*="flr_3xwcmm4"])');
  assert.match(await cat.getAttribute('data-photo-filter-groups'), /\bstreet\b/);
  assert(await cat.isHidden(), 'street must not match tree');
  const cards = page.locator('[data-photo-filter-groups]:not([hidden])');
  const card = cards.nth(Math.floor(await cards.count() / 2));
  const year = await card.getAttribute('data-photo-year');
  await page.locator('[data-photo-year-link="' + year + '"]').click();
  await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const archive = page.url();
  const top = await page.evaluate(() => scrollY);
  assert(top > 0 && archive.includes('?tag=trees#year-'), 'Need a scrolled and filtered archive');
  await card.locator('a').first().click();
  await page.locator('[data-photo-archive-back]').waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  const work = page.url();
  const hero = page.locator('.photo-hero__image img.progressive-image__high');
  await hero.evaluate(el => el.decode());
  assert.match(await hero.evaluate(el => el.currentSrc), /\/photos\/works\/.*\.avif$/);
  assert.equal(await page.locator('[data-lightbox-avif]').getAttribute('srcset'), null);
  await page.locator('[data-open-lightbox]').first().click();
  const full = page.locator('[data-lightbox-image]');
  await full.waitFor();
  await full.evaluate(el => el.decode());
  assert([1600, 2400].includes(await full.evaluate(el => el.naturalWidth)));
  await page.keyboard.press('Escape');
  await full.waitFor({ state: 'hidden' });
  assert.equal(externalPhotos.size, 0, 'Unexpected image request to Unsplash');
  const hint = page.locator('.photo-work-strip__hint');
  await hint.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture(page, 'photo-strip');
  assert(await hint.evaluate(el => [...el.children].every(child => {
    const range = document.createRange();
    range.selectNodeContents(child);
    return range.getBoundingClientRect().height < 1.5 * parseFloat(getComputedStyle(child).lineHeight);
  })), 'Photo strip direction or counter wraps');
  assert.match(await page.locator('[data-work-link] img').first().getAttribute('srcset'), /448w/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('[data-random-photo]').click();
  await page.waitForURL(url => url.href !== work && url.pathname.startsWith('/posts/'));
  const destination = new URL(page.url()).pathname;
  await page.locator('[data-current-photo-path="' + destination + '"] [data-photo-archive-back]').click();
  await page.waitForURL(archive);
  await page.locator('[data-photo-filter="trees"][aria-current="page"]').waitFor();
  await page.waitForFunction(y => Math.abs(scrollY - y) <= 2, top);
  assert(await card.evaluate(el => el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0));
  await page.goto('/articles/');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light', 'Gallery overwrote theme');
  await page.locator('[data-theme-reset]').click();
  await page.waitForSelector('html[data-theme="dark"]');
  console.log('Passed mobile photography, random navigation, archive restoration and system reset');
}

const browser = await chromium.launch();
try {
  const page = await openPage();
  await checkReading(page);
  await checkPhotography(page);
  const noJS = await openPage({ javaScriptEnabled: false });
  await noJS.goto('/');
  const image = noJS.locator('.progressive-image__high').first();
  assert(await image.evaluate(el => el.naturalWidth > 0 && getComputedStyle(el).opacity === '1'),
    'Full image should remain visible without JS');
  console.log('Passed script-free image check');
} finally {
  await browser.close();
}
