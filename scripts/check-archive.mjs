import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const read = path => readFileSync(join('dist', path), 'utf8');
const data = JSON.parse(read('archive.json'));
const { items, author, site } = data;
const sitemap = [...read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const ld = page => JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]);
const links = new Set(sitemap);
assert.equal(sitemap.length, links.size);
assert(!links.has(site + 'about') && links.has(site + 'about/'));
assert(!links.has(site + 'offline/'));
assert(read('offline/index.html').includes('noindex'));
assert.equal(ld(read('about/index.html')).mainEntity['@id'], author['@id']);
assert.equal(ld(read('index.html')).author['@id'], author['@id']);
const timeline = read('timeline/index.html');
const photos = read('photography/index.html');
for (const [, year] of timeline.matchAll(/href="\/photography\/#year-(\d+)"/g)) {
  assert(photos.includes('id="year-' + year + '"'), year);
}
const ids = new Set(items.map(p => p.id));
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
  if (item.type === 'photography') {
    assert.equal(meta['@type'], 'Photograph');
    assert.equal(meta.image[0].contentUrl, item.images[0].src);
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
console.log('Verified', items.length, 'public works,', items.filter(p => p.markdown).length, 'Markdown editions and', links.size, 'canonical sitemap entries.');
