// Read-only production check. Never impersonate a bot or count these probes as search traffic.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';

const run = promisify(execFile);
const site = 'https://notes.miaowu.org/';
const failures = [];
const allowed = new Set([new URL(site).origin]);
if (process.env.PUBLIC_PHOTO_ORIGIN) allowed.add(new URL(process.env.PUBLIC_PHOTO_ORIGIN).origin);
async function get(url, head = false) {
  const parsed = new URL(url);
  assert(allowed.has(parsed.origin) && !parsed.username && !parsed.password, 'Unexpected host');
  const { stdout } = await run('curl', ['-q', '-sS', '--compressed', '--max-time', '16', '--retry', '1',
    '-A', 'JoeyNotesSiteCheck/1.0', '--proto', '=https', '--suppress-connect-headers',
    '-D', '-', ...(head ? ['-I'] : []), parsed.href], { maxBuffer: 4 * 1024 * 1024 });
  const split = stdout.indexOf('\r\n\r\n');
  const headers = stdout.slice(0,split).toLowerCase();
  assert.match(headers.split('\r\n')[0], /^http\/\S+ 200\b/);
  return { headers, body: stdout.slice(split + 4) };
}

const read = async path => (await get(site + path)).body;
const [robots, index, llms, json, rss] = await Promise.all(
  ['robots.txt','sitemap-index.xml','llms.txt','archive.json','rss.xml'].map(read));
assert(robots.includes('Sitemap: ' + site + 'sitemap-index.xml'));
assert(robots.includes('User-agent: *\nAllow: /'));
assert(llms.includes(site + 'archive.json') && rss.includes('<rss'));
const { items, revision } = JSON.parse(json);
assert(items.length > 0);
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const maps = await Promise.all(locs(index).map(async url => (await get(url)).body));
const pages = new Set(maps.flatMap(locs));
const images = new Set(maps.flatMap(xml => [...xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m => m[1])));
const markdown = items.flatMap(i => i.markdown ? [i.markdown] : []);
const tags = new Map();
const works = new Set(items.map(item => item.url));
for (const item of items) {
  if (!pages.has(item.url)) failures.push('Missing work: ' + item.url);
  if (item.type === 'photography') for (const image of item.images) {
    if (!images.has(image.src)) failures.push('Missing sitemap image: ' + image.src);
  }
  if (item.type === 'article' && !llms.includes('(' + item.url + ')')) failures.push('Not in llms.txt: ' + item.url);
  for (const tag of new Set(item.tags)) tags.set(tag, (tags.get(tag) ?? 0) + 1);
}
const skip = [site + 'offline/', site + 'page/1/'];
for (const [tag,count] of tags) {
  const url = site + 'tags/' + encodeURIComponent(tag) + '/';
  if (count === 1) skip.push(url);
  else if (!pages.has(url)) failures.push('Missing tag: ' + url);
}
for (const path of ['', 'about/', 'timeline/', 'articles/', 'photography/', 'portfolio/', 'tags/']) {
  if (!pages.has(site + path)) failures.push('Missing section: ' + path);
}
assert(![...pages].some(url => url.startsWith(site + 'page/')));
const queue = [...pages, ...images, ...markdown, ...skip];
async function check(url) {
  const { headers, body } = await get(url, images.has(url));
  if (images.has(url)) return assert(headers.includes('content-type: image/'), 'Unexpected image type');
  if (markdown.includes(url)) {
    assert(headers.includes('content-type: text/markdown') && headers.includes('x-robots-tag: noindex') && headers.includes('rel="canonical"'), 'Markdown headers');
    return;
  }
  const noindex = skip.includes(url);
  assert.equal(pages.has(url), !noindex);
  assert(body.includes('<meta name="robots" content="' + (noindex ? 'noindex' : 'index') + ', follow"'), 'Robots metadata');
  if (noindex) return;
  assert(!/x-robots-tag: .*noindex/.test(headers), 'Unexpected noindex');
  assert(body.includes('rel="canonical" href="' + url + '"'), 'Incorrect canonical');
  assert(/<title>[^<]+<\/title>/.test(body) && /name="description" content="[^"]+"/.test(body), 'Title or description missing');
  if (works.has(url)) {
    const ld = JSON.parse(body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]);
    assert.equal(ld.url, url);
    assert.equal(ld.mainEntityOfPage['@id'], url);
    assert.equal((body.match(/<h1[ >]/g) ?? []).length, 1);
  }
}
async function worker() {
  while (queue.length) {
    const url = queue.shift();
    try { await check(url); }
    catch (err) { failures.push(url + ' ' + err.message.split('\n')[0].slice(0,120)); }
  }
}
console.log('Production', revision?.slice(0,8), 'works', works.size, 'sitemap', pages.size, 'images', images.size, 'Markdown', markdown.length, 'noindex probes', skip.length);
await Promise.all(Array.from({ length: 4 }, worker));
console.log('Failed checks:', failures.length);
if (failures.length) {
  console.error(failures.slice(0,15).join('\n'));
  process.exitCode = 1;
}
