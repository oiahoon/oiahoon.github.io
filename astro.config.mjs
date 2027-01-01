import { readFileSync } from 'node:fs';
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
    sitemap({
      filter: url => new URL(url).pathname !== '/offline/',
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
