import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

let works;
export default defineConfig({
  site: 'https://notes.miaowu.org',
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover'
  },
  integrations: [
    mdx(),
    {
      name: 'indexnow-verification',
      hooks: {
        'astro:build:done': ({ dir }) => {
          if (process.env.VERCEL_ENV !== 'production') return;
          const key = process.env.INDEXNOW_KEY;
          if (!key) return;
          if (!/^[a-f0-9]{48}$/.test(key)) throw Error('Invalid IndexNow verification value');
          writeFileSync(new URL(key + '.txt', dir), key);
        },
      },
    },
    sitemap({
      // Use the same robots directive the crawler will see, including dynamic tags.
      filter(url) {
        const path = decodeURIComponent(new URL(url).pathname);
        const page = readFileSync('dist' + path + 'index.html', 'utf8');
        return !page.includes('<meta name="robots" content="noindex');
      },
      serialize(item) {
        // A deployment is not an editorial update. Omit dates we can't substantiate.
        works ??= new Map(JSON.parse(readFileSync('dist/archive.json', 'utf8')).items
          .map(post => [post.url, post]));
        const work = works.get(item.url);
        if (work?.updated) item.lastmod = work.updated;
        if (work?.type === 'photography') item.img = work.images.map(({ src }) => ({ url: src }));
        return item;
      }
    })
  ],
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true
    }
  },
  vite: {
    plugins: [tailwindcss()]
  },
  build: {
    format: 'directory',
    inlineStylesheets: 'auto'
  },
  compressHTML: true
});
