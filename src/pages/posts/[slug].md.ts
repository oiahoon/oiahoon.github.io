import type { CollectionEntry } from 'astro:content';
import { markdownPath, permalink, publicPosts } from '../../utils/archive';
import { absolute } from '../../utils/seo';

export async function getStaticPaths() {
  return (await publicPosts()).filter(markdownPath).map(post => ({
    params: { slug: post.id }, props: { post },
  }));
}

export function GET({ props: { post } }: { props: { post: CollectionEntry<'posts'> } }) {
  const { title, subtitle, date, author } = post.data;
  const url = absolute(permalink(post.id));
  // Never export frontmatter, internal HTML notes, or executable MDX source.
  const body = (post.body ?? '').replace(/<!--[\s\S]*?(?:-->|$)/g, '')
    .replace(/<img\s+src="([^"]+)"\s+alt="([^"]*)"[^>]*>/g, '![$2]($1)')
    .replace(/\]\((\/(?!\/)[^\s)]*)\)/g, (_, path) => '](' + absolute(path) + ')');
  const text = ['# ' + title, subtitle, author + ' · ' + date.toISOString().slice(0,10),
    '[原文](' + url + ')', body.trim()].filter(Boolean).join('\n\n');
  return new Response(text + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
