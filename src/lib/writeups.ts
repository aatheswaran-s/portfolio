/**
 * Writeups auto-enable (brief §8), held behind `features.writeups` (owner, Phase 5: not featured yet).
 * Off, or no non-draft post = no nav link, no homepage section, no /writeups routes, no sitemap entry,
 * no Ctrl+K entry. getCollection is never called while off, so the build stays quiet.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { features } from '../data/site';

export type Writeup = CollectionEntry<'writeups'>;

/** Published writeups, newest first. Empty while the feature is off. */
export async function publishedWriteups(): Promise<Writeup[]> {
  if (!features.writeups) return [];
  const posts = await getCollection('writeups', (e) => !e.data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function writeupsEnabled(): Promise<boolean> {
  return (await publishedWriteups()).length > 0;
}
