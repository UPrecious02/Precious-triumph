import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    featured: z.boolean().default(false),
    kind: z.string(),
    platform: z.string(),
    // Which filter chip on /work shows this project. Leave out to show under "All" only.
    filter: z.enum(['Webflow', 'WordPress', 'Wix', 'Shopify']).optional(),
    line: z.string(),
    headline: z.string(),
    client: z.string(),
    industry: z.string(),
    year: z.string(),
    domain: z.string(),
    url: z.string().url(),
    glow: z.string().default('245,245,243'),
    brief: z.string(),
    builtLead: z.string(),
    built: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    result: z.string(),
    stack: z.array(z.string()).default([]),
    screens: z
      .object({ desktop: z.string(), phone: z.string(), details: z.array(z.object({ src: z.string(), label: z.string(), alt: z.string() })) })
      .optional(),
    quote: z.object({ text: z.string(), name: z.string(), videoHref: z.string().optional() }).optional(),
  }),
});

export const collections = { work };
