import { publicPosts, archiveItem, featured } from '../utils/archive';
import { person, site } from '../utils/seo';

export async function GET() {
  const posts = await publicPosts();
  const groups = featured(posts);
  return Response.json({
    version: 1, site, author: person,
    revision: process.env.VERCEL_GIT_COMMIT_SHA,
    collections: groups.map(group => ({ title: group.title, ids: group.posts.map(p => p.id) })),
    items: posts.map(post => archiveItem(post, groups)),
  });
}
