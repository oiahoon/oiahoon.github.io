import test from 'node:test';
import assert from 'node:assert/strict';
import { changedUrls, submit } from './indexnow.mjs';

const site = 'https://notes.miaowu.org/';
const files = ['Note.md','note.md','draft.md','Cat.mdx'].map(s => 'src/content/posts/' + s);
const items = ['note','cat','old'].map(id => ({ id, type: id === 'cat' ? 'photography' : 'article', url: site + 'posts/' + id + '/' }));
const key = 'b'.repeat(48);

test('never submits unknown drafts, duplicates, foreign hosts or unchanged works', () => {
  assert.deepEqual(changedUrls(files, items), [items[0].url, items[1].url, site, site + 'timeline/', site + 'articles/', site + 'photography/']);
  assert.deepEqual(changedUrls(files, [{ id: 'cat', url: 'https://example.com/' }]), []);
  assert.deepEqual(changedUrls(['src/content/posts/draft.md'], items), []);
});

test('skip empty sets and refuse an invalid key or a non-matching proof before notification', async () => {
  await submit([], key, () => assert.fail());
  await assert.rejects(submit([site], 'bad'), /Invalid/);
  await assert.rejects(submit(['https://example.com/'], key), /Invalid/);
  await assert.rejects(submit([site], key, async () => new Response('other')), /verification failed/);
});

test('verify ownership, submit one batch and handle success, pending and throttling', async () => {
  for (const status of [200,202,429]) {
    const send = submit([site], key, async (url, options) => {
      if (url === site + key + '.txt') return new Response(key);
      assert.equal(url, 'https://api.indexnow.org/indexnow');
      assert.deepEqual(JSON.parse(options.body), { host: 'notes.miaowu.org', key, urlList: [site] });
      return new Response('', { status });
    });
    if (status === 429) await assert.rejects(send, /429/);
    else await send;
  }
});
