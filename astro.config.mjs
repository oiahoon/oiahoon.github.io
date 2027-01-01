import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

let updates;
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
        updates ??= new Map(JSON.parse(readFileSync('dist/archive.json', 'utf8')).items
          .filter(post => post.updated).map(post => [post.url, post.updated]));
        const updated = updates.get(item.url);
        return updated ? { ...item, lastmod: updated } : item;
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
