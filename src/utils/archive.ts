import { photoUrl } from './responsive-images';
import { getCollection, type CollectionEntry } from 'astro:content';
import { absolute, authorFor, recordedLocation } from './seo';

type Post = CollectionEntry<'posts'>;
export const permalink = (id: string) => '/posts/' + id + '/';
export const markdownPath = (post: Post) =>
  !post.data.draft && post.data.type === 'article' && post.filePath?.endsWith('.md')
    ? '/posts/' + post.id + '.md' : undefined;

export async function publicPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a,b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

// Only public entries can resolve to links, even if a featured work returns to draft.
export const selections = [
  { title: 'AI、工作与时间', ids: ['briefly-talk-about-agile-n-scrum', '2026-12-28-whose-time-does-ai-save', '2026-12-31-will-i-be-an-exception'] },
  { title: '用 AI 写代码', ids: ['2026-05-01-agentic-coding-context-system', '2026-05-01-spec-driven-development-for-ai'] },
  { title: '离开成都之前', ids: ['2026-12-28-before-moving-to-the-us', '2026-12-30-aching',
    '2026-10-01-photography-ezuiucoes9s', '2026-03-01-photography-juuj62txlxi'] },
  { title: '街头与日常', ids: ['2023-09-01-photography-ol4pb29zkdo', '2025-03-01-photography-deer-at-the-crosswalk', '2025-04-20-photography-both-sides-of-the-cafe', '2026-10-12-photography-xychawcgh60'] },
];

export function featured(posts: Post[]) {
  const byId = new Map(posts.map(p => [p.id, p]));
  return selections.map(group => ({
    title: group.title, posts: group.ids.map(id => byId.get(id)).filter((p): p is Post => !!p),
  })).filter(group => group.posts.length);
}

export function relatedWorks(id: string, groups: ReturnType<typeof featured>) {
  const matches = groups.filter(group => group.posts.some(p => p.id === id));
  return [...new Set(matches.flatMap(group => group.posts.map(p => p.id)))].filter(other => other !== id);
}

export function archiveItem(post: Post, groups: ReturnType<typeof featured>) {
  const { id, data } = post;
  const markdown = markdownPath(post);
  const author = authorFor(data.author);
  return {
    id, related: relatedWorks(id, groups), url: absolute(permalink(id)), markdown: markdown && absolute(markdown),
    type: data.type, title: data.title, description: data.description || data.subtitle,
    author: author.name, byline: data.author, date: data.date, updated: data.updated,
    lang: data.lang, tags: data.tags, location: recordedLocation(data.location),
    camera: data.camera, source: data.unsplash?.photoUrl,
    images: data.gallery?.map(({ src, alt, caption }) => ({ src: absolute(photoUrl(src)), alt, caption })),
  };
}
