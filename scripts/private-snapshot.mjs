// Local only. Never write the bundle, media cache or offline copy to the deployment.
import { createHash } from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import sharp from 'sharp';

process.umask(0o077);
const root = join(homedir(), 'JoeyNotesBackups');
const cache = join(root, 'media');
const dist = resolve('dist');
const hash = data => createHash('sha256').update(data).digest('hex');
const files = dir => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort();
const media = /https:\/\/(?:images\.unsplash\.com|ws[123]\.sinaimg\.cn)\/[\w./-]+(?:\?(?:[\w.%+=-]|&amp;|&(?!quot;|#))*)?/g;
const key = url => url.split('?')[0];
const requested = new Set();
const localPhotos = files(join(dist, 'photos/works')).length;
console.log('Including', localPhotos, 'local photo files in the snapshot.');
const pages = files(dist).filter(path => path.endsWith('.html'));
if (!pages.length) throw Error('Run npm run build first');
for (const path of pages) {
  for (const url of readFileSync(path, 'utf8').match(media) ?? []) {
    // Strip CDN transformations so all resolutions share the same public image.
    requested.add(key(url));
  }
}
mkdirSync(cache, { recursive: true });
const saved = new Map();
const pending = [...requested];
const missing = [];
async function worker() {
  while (pending.length) {
    const url = pending.pop();
    const file = join(cache, hash(url));
    try {
      const bytes = existsSync(file) ? readFileSync(file) : (await promisify(execFile)('curl', [
        '-q', '--fail', '--silent', '--show-error', '--max-time', '35', '--retry', '2',
        '--max-filesize', '20971520', '-H', 'Accept: image/jpeg', url,
      ], { encoding: 'buffer', maxBuffer: 20971520 })).stdout;
      const info = await sharp(bytes).metadata();
      if (!['jpeg','png','webp'].includes(info.format) || info.width < 30) throw Error('Unexpected image');
      if (!existsSync(file)) writeFileSync(file, bytes);
      saved.set(url, { url, file, width: info.width, height: info.height, path: '/snapshot-media/' + hash(url) + '.' + info.format });
    } catch (err) {
      missing.push(url);
      console.warn('Unavailable:', url, err.message.split('\n').at(-1));
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log('Downloaded or verified', saved.size, 'of', requested.size, 'images.');
if (process.argv.includes('--cache-only')) process.exit(missing.length ? 1 : 0);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (git('status', '--porcelain', '--', 'src', 'public', 'astro.config.mjs', 'package*.json', 'scripts')) throw Error('Commit tracked changes before taking a snapshot');
const sha = git('rev-parse', 'HEAD');
const out = join(root, new Date().toISOString().replaceAll(':','-') + '-' + sha.slice(0,8));
const tmp = out + '.partial';
mkdirSync(tmp);
const site = join(tmp,'site');
cpSync(dist, site, { recursive: true });
mkdirSync(join(site,'snapshot-media'));
for (const item of saved.values()) cpSync(item.file, join(site, item.path));
for (const page of pages) {
  const html = readFileSync(page, 'utf8').replace(media, url => saved.get(key(url))?.path ?? '/img/photo-placeholder.svg')
    .replaceAll('data-service-worker="enabled"', 'data-service-worker="disabled"');
  writeFileSync(join(site,relative(dist,page)), html);
}
git('bundle','create', join(tmp,'history.bundle'), 'HEAD');
git('bundle','verify', join(tmp,'history.bundle'));
writeFileSync(join(tmp, 'manifest.json'), JSON.stringify({
  sha, pages: pages.length, localPhotos, missing, media: [...saved.values()].map(({ file, ...info }) => info)
}, null, 2));
writeFileSync(join(tmp, 'README.txt'), [
  'Joey’s Notes · 私人快照 ' + sha,
  '在本目录运行 python3 -m http.server 8173 --bind 127.0.0.1 --directory site',
  '浏览器打开 http://127.0.0.1:8173/ ，按 Ctrl+C 停止。外部参考链接仍需要联网。',
  '检查完整性 shasum -a 256 -c SHA256SUMS',
  '恢复历史 git clone history.bundle restored',
  'manifest.json 记录本地照片文件数、网络图片的实际尺寸和缺失列表。备份包含 Git 历史，请勿公开。',
].join('\n'));
writeFileSync(join(tmp,'SHA256SUMS'), files(tmp).map(file => hash(readFileSync(file)) + '  ' + relative(tmp,file) + '\n').join(''));
renameSync(tmp, out);
console.log(out);
if (missing.length) process.exitCode = 1;
