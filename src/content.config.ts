import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const works = defineCollection({
  loader: glob({
    pattern: '*.json',
    base: './src/content/works',
    generateId: ({ entry }) => entry.replace(/\.json$/, ''),
  }),
  schema: z.object({
    order: z.number(),
    category: z.enum(['solo', 'team']).default('solo'),
    teamName: z.string().optional(),
    event: z.string().optional(),
    name: z.string(),
    pageTitle: z.string(),
    metaDescription: z.string(),
    descJa: z.string(),
    descEn: z.string(),
    thumbnail: z.string(),
    thumbnailAlt: z.string(),
    links: z.array(
      z.object({
        kind: z.enum(['github', 'releases', 'gumroad']),
        href: z.string().url(),
      }),
    ),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    title_en: z.string().optional(),
    date: z.coerce.date(),
    tags: z
      .string()
      .default('')
      .transform((s) => s.split(',').map((t) => t.trim()).filter(Boolean)),
    description: z.string().default(''),
    description_en: z.string().optional(),
    og_image: z.string().optional(),
  }),
});

export const collections = { works, blog };
