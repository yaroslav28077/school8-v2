import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blockSchema = z.looseObject({
  type: z.string(),
});

const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    permalink: z.string(),
    editable: z.boolean().default(true),
    theme: z.enum(['default', 'memorial']).default('default'),
    blocks: z.array(blockSchema).default([]),
  }),
});

const news = defineCollection({
  loader: glob({ base: './src/content/news', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z.enum(['events', 'study', 'docs']),
    categoryLabel: z.string(),
    image: z.string(),
    excerpt: z.string(),
    linkUrl: z.string().default(''),
    linkLabel: z.string().optional(),
    featured: z.boolean().default(false),
  }),
});

export const collections = { pages, news };
