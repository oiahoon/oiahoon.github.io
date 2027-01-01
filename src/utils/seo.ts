import { photoUrl } from './responsive-images';
import type { CollectionEntry } from 'astro:content';

export const site = 'https://notes.miaowu.org/';
export const absolute = (path: string) => new URL(path, site).href;
export const person = {
  '@type': 'Person',
  '@id': absolute('/about/#joey'),
  name: 'Joey Huang',
  alternateName: ['黄药师', 'Joey', 'oiahoon'],
  url: absolute('/about/'),
  image: absolute('/img/avatar-joey.jpg'),
  knowsAbout: ['软件工程', '工程管理', 'AI 辅助编程', '街头摄影', '胶片摄影'],
  sameAs: ['https://github.com/oiahoon', 'https://unsplash.com/@onice', 'https://weibo.com/desiver'],
};

export function authorFor(name: string) {
  return [person.name, ...person.alternateName].includes(name) ? person : { '@type': 'Person', name };
}

// Escape HTML delimiters before embedding JSON inside a script element.
export const jsonLD = (data: object) => JSON.stringify({
  '@context': 'https://schema.org', ...data,
}).replaceAll('<', '\\u003c');

export function generateWebsiteStructuredData() {
  return jsonLD({
    '@type': 'WebSite', '@id': absolute('/#website'), name: "Joey's Notes",
    description: 'Joey Huang 的摄影作品，以及关于技术和生活的随笔。',
    url: site, author: person,
  });
}

export function recordedLocation(location?: string) {
  return location && !['Unsplash Archive', '拍摄地未记录'].includes(location) ? location : undefined;
}

type Post = CollectionEntry<'posts'>['data'];
export function generateBlogPostStructuredData(data: Pick<Post, 'author' | 'date' | 'tags' | 'lang'> &
  Partial<Post> & { title: string; url: string; image?: string; related?: string[] }) {
  const photo = data.type === 'photography';
  const author = authorFor(data.author);
  const location = photo && recordedLocation(data.location);
  const image = photo ? data.gallery?.map(item => ({
    '@type': 'ImageObject', contentUrl: absolute(photoUrl(item.src)), caption: item.caption || item.alt,
    creator: author, creditText: data.unsplash?.photographer || data.author,
  })) : data.image ? absolute(data.image) : undefined;

  return jsonLD({
    '@type': photo ? 'Photograph' : 'BlogPosting',
    '@id': data.url + (photo ? '#photograph' : '#article'),
    url: data.url, inLanguage: data.lang,
    mainEntityOfPage: {
      '@type': 'WebPage', '@id': data.url,
      relatedLink: data.related?.length ? data.related.map(absolute) : undefined,
    },
    name: data.title, headline: data.title, description: data.description || data.title,
    isPartOf: { '@id': absolute('/#website') },
    author, creator: photo ? author : undefined,
    publisher: { '@type': 'Organization', name: "Joey's Notes", url: site, logo: absolute('/icons/512.png') },
    datePublished: data.date.toISOString(), dateModified: data.updated?.toISOString(),
    keywords: data.tags, image, sameAs: data.unsplash?.photoUrl,
    contentLocation: location ? { '@type': 'Place', name: location } : undefined,
  });
}
