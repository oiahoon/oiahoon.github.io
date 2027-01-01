import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const postsCollection = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    author: z.string().default('Joey'),
    date: z.date(),
    updated: z.date().optional(),
    tags: z.array(z.string()).default([]),
    lang: z.enum(['zh', 'en']).default('zh'),
    header_img: z.string().optional(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
    // Photography specific fields
    type: z.enum(['article', 'photography']).default('article'),
    gallery: z.array(z.object({
      src: z.string(),
      color: z.string().regex(/^#[a-f0-9]{6}$/i).optional(),
      alt: z.string().optional(),
      caption: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
    })).optional(),
    camera: z.object({
      model: z.string().optional(),
      lens: z.string().optional(),
      settings: z.string().optional(),
    }).optional(),
    location: z.string().optional(),
    publishedDate: z.string().optional(),
    unsplash: z.object({
      id: z.string().min(1),
      photoUrl: z.string().url(),
      profileUrl: z.string().url(),
      photographer: z.string().min(1),
    }).optional(),
  }).superRefine((data, ctx) => {
    if (data.updated && data.updated < data.date) {
      ctx.addIssue({ code: 'custom', path: ['updated'], message: 'Update predates publication' });
    }
    if (data.draft || data.type !== 'photography') return;

    const invalidText = new Set(['undefined', 'null', 'untitled', '未命名作品']);
    const hasText = (value: unknown) => {
      const text = String(value || '').trim();
      return text.length > 0 && !invalidText.has(text.toLowerCase());
    };

    if (!hasText(data.title)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['title'],
        message: 'published photography posts need a concrete title',
      });
    }

    if (!hasText(data.description)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['description'],
        message: 'published photography posts need a description',
      });
    }

    if (!hasText(data.location)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['location'],
        message: 'published photography posts need a location',
      });
    }

    const gallery = data.gallery || [];
    if (gallery.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gallery'],
        message: 'published photography posts need at least one gallery image',
      });
    }

    gallery.forEach((item, index) => {
      if (!hasText(item.alt)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['gallery', index, 'alt'],
          message: 'published photography images need meaningful alt text',
        });
      }

      if (!hasText(item.caption)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['gallery', index, 'caption'],
          message: 'published photography images need captions',
        });
      }

      if (!item.width || !item.height) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['gallery', index],
          message: 'published photography images need width and height',
        });
      }
    });

    const usesUnsplash = gallery.some((item) => {
      try {
        return new URL(item.src).hostname === 'images.unsplash.com';
      } catch {
        return false;
      }
    });

    if (usesUnsplash) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gallery'],
        message: 'Use photos:prepare on your own export before publishing an Unsplash draft',
      });
    }
  }),
});

export const collections = {
  posts: postsCollection,
};
