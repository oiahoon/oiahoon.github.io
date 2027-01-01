import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const read = path => readFileSync(join('dist', path), 'utf8');
const data = JSON.parse(read('archive.json'));
const { items, author, site } = data;
const xml = read('sitemap-0.xml');
const imageLinks = new Set([...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m => m[1]));
const variants = new Set();
const sitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const ld = page => JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]);
const links = new Set(sitemap);
assert.equal(sitemap.length, links.size);
assert(!links.has(site + 'about') && links.has(site + 'about/'));
assert(!links.has(site + 'offline/'));
const tagCounts = new Map();
for (const item of items) for (const tag of new Set(item.tags)) {
  tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
}
const paths = new Set(sitemap.map(url => decodeURIComponent(new URL(url).pathname)));
const htmlFiles = readdirSync('dist', { recursive: true }).filter(file => file.endsWith('index.html'));
for (const file of htmlFiles) {
  const path = '/' + file.slice(0, -'index.html'.length);
  const tag = path.match(/^\/tags\/([^/]+)\/$/)?.[1];
  const skip = path === '/offline/' || path.startsWith('/page/') || (tag && tagCounts.get(tag) === 1);
  assert.equal(paths.has(path), !skip, 'Sitemap drift: ' + path);
  const html = read(file);
  assert(html.includes('<meta name="robots" content="' + (skip ? 'noindex' : 'index') + ', follow"'), path);
  if (path.startsWith('/posts/')) assert.equal((html.match(/<h1[ >]/g) || []).length, 1, path);
}
assert(read('about/index.html').includes('href="/portfolio/"'));
console.log('Verified indexing directives on', htmlFiles.length, 'pages.');
assert(read('offline/index.html').includes('noindex'));
assert.equal(ld(read('about/index.html')).mainEntity['@id'], author['@id']);
assert.equal(ld(read('index.html')).author['@id'], author['@id']);
const timeline = read('timeline/index.html');
const photos = read('photography/index.html');
for (const [, year] of timeline.matchAll(/href="\/photography\/#year-(\d+)"/g)) {
  assert(photos.includes('id="year-' + year + '"'), year);
}
const ids = new Set(items.map(p => p.id));
const byId = new Map(items.map(p => [p.id, p]));
const directory = readdirSync('dist/posts', { withFileTypes: true });
assert.deepEqual(new Set(directory.filter(p => p.isDirectory()).map(p => p.name)), ids);
assert.equal(directory.filter(p => p.name.endsWith('.md')).length, items.filter(p => p.markdown).length);
for (const group of data.collections) for (const id of group.ids) assert(ids.has(id), id);
for (const [,url] of read('llms.txt').matchAll(/\]\((https:[^)]+)\)/g)) {
  assert(links.has(url) || [site + 'rss.xml', site + 'archive.json'].includes(url), url);
}
for (const item of items) {
  assert(links.has(item.url), item.url);
  const page = read('posts/' + item.id + '/index.html');
  const meta = ld(page);
  assert(page.includes('rel="canonical" href="' + item.url + '"'));
  assert.equal(meta.author.name, item.author);
  assert.equal(meta.dateModified, item.updated);
  assert.equal(meta.url, item.url);
  assert.equal(meta.mainEntityOfPage['@id'], item.url);
  assert.deepEqual(meta.mainEntityOfPage.relatedLink ?? [], item.related.map(id => site + 'posts/' + id + '/'));
  for (const id of item.related) {
    assert(id !== item.id && byId.get(id)?.related.includes(item.id), id);
  }
  if (item.type === 'article') assert(read('llms.txt').includes('(' + item.url + ')'));
  if (item.type === 'photography') {
    assert.equal(meta['@type'], 'Photograph');
    assert.equal(meta.sameAs, item.source);
    if (item.source) assert(page.includes('href="' + item.source), item.id);
    assert(!page.includes('images.unsplash.com/'), item.id);
    const gallery = JSON.parse(page.match(/data-photo-gallery="([^"]+)"/)[1]
      .replaceAll('&quot;', '"').replaceAll('&#34;', '"').replaceAll('&amp;', '&'));
    for (const [index, image] of item.images.entries()) {
      assert.equal(meta.image[index].contentUrl, image.src);
      assert(imageLinks.has(image.src), image.src);
      const path = new URL(image.src).pathname;
      if (!path.startsWith('/photos/works/')) continue;
      const photo = gallery[index];
      assert.equal(new URL(photo.src, site).href, image.src);
      assert.equal(photo.thumb, photo.src.replace('/1600.webp', '/448.webp'));
      const names = ['448.avif', '768.avif', '1152.avif', '1600.avif', '448.webp', '1600.webp'];
      if (photo.full.endsWith('/2400.avif')) names.push('2400.avif');
      const hash = createHash('sha256');
      for (const name of names) {
        const file = path.replace('1600.webp', name);
        variants.add(file);
        hash.update(name).update(readFileSync(join('dist', file)));
      }
      assert.equal(path.split('/').at(-2), hash.digest('hex').slice(0, 12), path);
    }
    assert(!item.markdown);
  } else {
    assert.equal(meta['@type'], 'BlogPosting');
    assert(timeline.includes('href="/posts/' + item.id + '/"'));
    if (item.markdown) {
      const text = read(new URL(item.markdown).pathname);
      assert(text.startsWith('# ') && text.includes(item.url));
      assert(!text.includes('<!--') && !text.includes('Unsplash views rank at import'));
      assert(page.includes('type="text/markdown"'));
    }
  }
}
if (variants.size) {
  for (const file of readdirSync('dist/photos/works', { recursive: true, withFileTypes: true })) {
    if (file.isFile()) {
      const path = join(file.parentPath, file.name).slice('dist'.length);
      assert(variants.has(path), 'Unexpected public photo file: ' + path);
    }
  }
  console.log('Verified', variants.size, 'photo files and their content hashes.');
}
console.log('Verified', items.length, 'public works,', items.filter(p => p.markdown).length, 'Markdown editions and', links.size, 'canonical sitemap entries.');
