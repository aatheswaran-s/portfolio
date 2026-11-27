/**
 * /news.json: Vesper's newspaper. Phase 8: a Vercel function (not prerendered), cached by Vercel's CDN for an hour
 * (src/lib/server/news.ts). Visitors only ever fetch this same-origin URL. If every feed fails, the paper is empty
 * and Vesper says it didn't come; if the function itself is down, the client gets an error and says the same.
 */
import type { APIRoute } from 'astro';
import { newsResponse } from '../lib/server/news';

export const prerender = false;

export const GET: APIRoute = () => newsResponse((url, init) => fetch(url, init));
