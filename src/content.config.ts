import { readdirSync } from 'node:fs';
import { defineCollection } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { features } from './data/site';

const cases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cases' }),
  schema: z.object({
    number: z.string().regex(/^\d{3}$/),
    title: z.string(),
    status: z.enum(['active', 'closed']),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    github: z.url().optional(),
    demo: z.url().optional(),
    /** <title> for the case page (≈60 chars). Falls back to "<title> case study — <name>". */
    metaTitle: z.string().max(70).optional(),
    /** Meta description (≈155 chars). Falls back to the summary. */
    metaDescription: z.string().max(170).optional(),
  }),
});

const WRITEUPS_DIR = './src/content/writeups';

/** True when the folder holds at least one post (a .md file not starting with `_`). */
function hasWriteupFiles(): boolean {
  try {
    return readdirSync(WRITEUPS_DIR, { recursive: true, encoding: 'utf8' }).some((f) => {
      const name = f.split(/[\/]/).pop() ?? '';
      return name.endsWith('.md') && !name.startsWith('_');
    });
  } catch {
    return false;
  }
}

/**
 * The normal glob loader, but only once writeups are switched on and a post exists. Otherwise the collection
 * is simply empty, without the glob loader's "No files found" build warning (src/lib/writeups.ts).
 * Dev server: restart it after adding the first post.
 */
function writeupsLoader(): Loader {
  const inner = glob({ pattern: '**/[!_]*.md', base: WRITEUPS_DIR });
  return {
    name: 'writeups-loader',
    load: async (context) => {
      if (!features.writeups || !hasWriteupFiles()) {
        context.store.clear();
        return;
      }
      await inner.load(context);
    },
  };
}

const writeups = defineCollection({
  loader: writeupsLoader(),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    summary: z.string(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { cases, writeups };
