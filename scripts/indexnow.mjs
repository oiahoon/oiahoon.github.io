// Publish only the changed works present in the deployed, public archive.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

const site = 'https://notes.miaowu.org/';
const commit = /^[0-9a-f]{40}$/;
export function changedUrls(files, items) {
  const ids = new Set(files.flatMap(file => {
    const slug = file.match(/^src\/content\/posts\/([^/]+)\.mdx?$/i)?.[1];
    return slug ? [slug.toLowerCase()] : [];
  }));
  const posts = items.filter(p => ids.has(p.id) && p.url === site + 'posts/' + p.id + '/');
  if (!posts.length) return [];
  const sections = posts.map(p => p.type === 'photography' ? 'photography/' : 'articles/');
  return [...new Set([...posts.map(p => p.url), site, site + 'timeline/', ...sections.map(path => site + path)])];
}

export async function submit(urls, key, request = fetch) {
  if (!urls.length) return;
  if (!/^[a-f0-9]{48}$/.test(key) || urls.some(url => new URL(url).origin !== new URL(site).origin)) {
    throw Error('Invalid key or host');
  }
  // Never echo the key, its URL or the response body into public build logs.
  const proof = await request(site + key + '.txt', { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!proof.ok || (await proof.text()).trim() !== key) throw Error('IndexNow key verification failed');
  const response = await request('https://api.indexnow.org/indexnow', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).hostname, key, urlList: urls }),
  });
  if (![200, 202].includes(response.status)) throw Error('IndexNow HTTP ' + response.status);
  console.log('IndexNow HTTP', response.status, 'for', urls.length, 'URLs. Receipt does not imply indexing.');
}

async function main() {
  const { GITHUB_SHA: sha, BEFORE_SHA: before, INDEXNOW_KEY: key } = process.env;
  if (!commit.test(sha) || !commit.test(before) || !key) throw Error('Missing release inputs');
  const files = execFileSync('git', ['diff', '--name-only', '-z', '--diff-filter=ACMR', before, sha, '--', 'src/content/posts/'], { encoding: 'utf8' }).split('\0');
  if (!files.some(Boolean)) return;
  for (let i = 0; i < 32; i++) {
    const response = await fetch(site + 'archive.json', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (response.ok) {
      const data = await response.json();
      if (data.site === site && data.revision === sha) {
        const urls = changedUrls(files, data.items);
        if (!urls.length) return console.log('No changed public works.');
        console.log('New or changed public works and their archives:', urls);
        await submit(urls, key);
        return;
      }
    }
    await wait(10000);
  }
  throw Error('Production has not published this revision. No notification sent.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error.message.startsWith('IndexNow ') ? error.message : 'Check deployment revision, workflow inputs and connectivity. No receipt confirmed.');
    process.exitCode = 1;
  });
}
