// Encode a photographer-supplied file locally. No network access or build-time conversion.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

export async function preparePhoto(filename, slug, root = 'public') {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) throw Error('Provide a lowercase photo slug');
  const source = await readFile(filename);
  const original = sharp(source, { failOn: 'warning' }).rotate();
  const { autoOrient: { width, height } } = await original.metadata();
  if (width < 1600) throw Error('Use an export at least 1600 pixels wide.');
  const settings = [
    [448, 'avif', 62], [768, 'avif', 65], [1152, 'avif', 68], [1600, 'avif', 71],
    [448, 'webp', 82], [1600, 'webp', 89],
  ];
  if (width >= 2400) settings.push([2400, 'avif', 72]);
  const files = [];
  for (const [size, format, quality] of settings) {
    const image = original.clone().resize({ width: size, withoutEnlargement: true }).toColourspace('srgb');
    const encoded = format === 'avif'
      ? image.avif({ quality, effort: 4, chromaSubsampling: '4:4:4' })
      : image.webp({ quality, smartSubsample: true });
    files.push([size + '.' + format, await encoded.toBuffer()]);
  }
  const [r, g, b] = await original.clone().resize(1, 1, { fit: 'fill' }).toColourspace('srgb').raw().toBuffer();
  const color = Buffer.from([r, g, b]).toString('hex');
  const hash = createHash('sha256');
  for (const [name, bytes] of files) hash.update(name).update(bytes);
  const base = '/photos/works/' + slug + '/' + hash.digest('hex').slice(0, 12);
  const dir = join(root, base);
  await mkdir(dir, { recursive: true });
  for (const [name, bytes] of files) await writeFile(join(dir, name), bytes);
  return { src: base + '/1600.webp', width, height, color: '#' + color };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [filename, slug] = process.argv.slice(2);
  if (!filename || !slug) throw Error('Usage: npm run photos:prepare -- /path/to/export.jpg photo-slug');
  const { src, width, height, color } = await preparePhoto(filename, slug);
  console.log(`  - src: "${src}"\n    width: ${width}\n    height: ${height}\n    color: "${color}"`);
}
