import { publicPosts, archiveItem, featured } from '../utils/archive';
import { person, site } from '../utils/seo';

export async function GET() {
  const posts = await publicPosts();
  return Response.json({
    version: 1, site, author: person,
    collections: featured(posts).map(group => ({ title: group.title, ids: group.posts.map(p => p.id) })),
    items: posts.map(archiveItem),
  });
}
