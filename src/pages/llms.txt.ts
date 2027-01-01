import { featured, permalink, publicPosts } from '../utils/archive';
import { absolute } from '../utils/seo';

export async function GET() {
  const posts = await publicPosts();
  const groups = featured(posts);
  const lines = [
    "# Joey's Notes", '',
    '> Joey Huang（黄药师）的个人博客。软件工程、AI 实践、生活随笔和摄影。', '',
    '## 目录', '',
    ...[['关于作者','/about/'], ['时间线','/timeline/'], ['文章','/articles/'],
        ['摄影','/photography/'], ['项目','/portfolio/'], ['公开作品与文章 Markdown 索引','/archive.json'],
        ['RSS','/rss.xml']].map(([name,path]) => `- [${name}](${absolute(path)})`),
  ];
  for (const group of groups) {
    lines.push('', '## ' + group.title, '');
    for (const {id, data} of group.posts) {
      lines.push(`- [${data.title}](${absolute(permalink(id))}) (${data.date.getUTCFullYear()})`);
    }
  }
  const selected = new Set(groups.flatMap(group => group.posts.map(post => post.id)));
  lines.push('', '## 更多文章', '');
  for (const { id, data } of posts) {
    if (data.type === 'article' && !selected.has(id)) {
      lines.push(`- [${data.title}](${absolute(permalink(id))}) (${data.date.getUTCFullYear()})`);
    }
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
