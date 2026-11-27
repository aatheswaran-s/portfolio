/**
 * POST /api/message: the footer's message box (Phase 8 part 2). A Vercel function; the logic and the rules are in
 * src/lib/server/message.ts. One limiter per warm instance (src/lib/server/rateLimit.ts).
 */
import type { APIRoute } from 'astro';
import { handleMessage } from '../../lib/server/message';
import { RateLimiter } from '../../lib/server/rateLimit';
import { site } from '../../data/site';

export const prerender = false;

const limiter = new RateLimiter();

export const POST: APIRoute = ({ request, clientAddress }) => {
  let ip: string | null = null;
  try {
    ip = clientAddress;
  } catch {
    /* no address available (local dev without one): everyone shares the limit */
  }
  return handleMessage(request, {
    ip,
    env: {
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      MESSAGE_TO: process.env.MESSAGE_TO,
      MESSAGE_FROM: process.env.MESSAGE_FROM,
    },
    fallbackTo: site.email,
    limiter,
    fetchFn: (url, init) => fetch(url, init),
  });
};
