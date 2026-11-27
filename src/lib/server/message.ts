/**
 * POST /api/message (Phase 8 part 2): the footer's "leave a message" box, delivered to the owner's inbox through
 * Resend's email API. The form (src/components/message.ts) already handles every answer:
 *   200 sent (also the honeypot: bots are told it worked) · 400 bad input · 429 one a minute · anything else → "email me".
 *
 * Golden rule: only what the visitor typed is sent, nothing else (no IP, no browser details). Message bodies are
 * never logged. The API key lives in an env var (RESEND_API_KEY), never in the repo.
 */
import { checkMessage, LIMITS } from '../message';
import { RateLimiter } from './rateLimit';

export const MAX_BODY_BYTES = 8 * 1024;
export const RESEND_URL = 'https://api.resend.com/emails';
const SEND_TIMEOUT_MS = 8000;

export interface MessageEnv {
  RESEND_API_KEY?: string;
  /** Where messages go. */
  MESSAGE_TO?: string;
  /** Sender. Resend's test sender works until a domain is verified (it only delivers to the Resend account's own email). */
  MESSAGE_FROM?: string;
}

export interface MessageDeps {
  ip: string | null;
  env: MessageEnv;
  fallbackTo: string;
  limiter: RateLimiter;
  fetchFn: (url: string, init: RequestInit) => Promise<Response>;
  now?: number;
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/** One line, for a subject: no line breaks, capped. */
const oneLine = (s: string, max: number) => s.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

/** Same-origin only. A browser always sends Origin on a POST; a different host means another site's page. */
function sameOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** The email the owner receives: the message, then who (if they said). Plain text only. */
export function composeEmail(data: { name: string; email: string; message: string }): { subject: string; text: string } {
  const who = data.name ? oneLine(data.name, LIMITS.name) : '';
  return {
    subject: who ? `Portfolio message from ${who}` : 'Portfolio message (anonymous)',
    text: [
      data.message,
      '',
      '--',
      `name: ${data.name || '(not given)'}`,
      `email: ${data.email || '(not given)'}`,
      "sent from the portfolio's message box",
    ].join('\n'),
  };
}

async function readBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return null;
  const text = await request.text();
  return new TextEncoder().encode(text).length > MAX_BODY_BYTES ? null : text;
}

export async function handleMessage(request: Request, deps: MessageDeps): Promise<Response> {
  if (!sameOrigin(request)) return json(403, { error: 'forbidden' });
  if (!(request.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return json(415, { error: 'send json' });
  }

  let raw: unknown;
  try {
    const body = await readBody(request);
    if (body === null) return json(413, { error: 'too long' });
    raw = JSON.parse(body);
  } catch {
    return json(400, { error: 'bad request' });
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return json(400, { error: 'bad request' });

  const r = raw as Record<string, unknown>;
  const check = checkMessage({
    name: typeof r.name === 'string' ? r.name : '',
    email: typeof r.email === 'string' ? r.email : '',
    message: typeof r.message === 'string' ? r.message : '',
    website: typeof r.website === 'string' ? r.website : '',
  });
  if (!check.ok) return check.bot ? json(200, { ok: true }) : json(400, { error: check.error });

  const key = deps.env.RESEND_API_KEY;
  if (!key) {
    console.error('[message] RESEND_API_KEY is not set');
    return json(503, { error: 'not configured' });
  }

  const ip = deps.ip || 'unknown';
  const now = deps.now ?? Date.now();
  if (!deps.limiter.take(ip, now)) return json(429, { error: 'one message a minute' });

  const { subject, text } = composeEmail(check.data);
  try {
    const res = await deps.fetchFn(RESEND_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: deps.env.MESSAGE_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [deps.env.MESSAGE_TO || deps.fallbackTo],
        subject,
        text,
        ...(check.data.email ? { reply_to: check.data.email } : {}),
      }),
    });
    if (!res.ok) {
      // status only: never the message, never the response body (it can echo what was sent)
      console.error(`[message] delivery failed: HTTP ${res.status}`);
      deps.limiter.release(ip);
      return json(502, { error: 'delivery failed' });
    }
  } catch (e) {
    console.error(`[message] delivery failed: ${e instanceof Error ? e.name : 'error'}`);
    deps.limiter.release(ip);
    return json(502, { error: 'delivery failed' });
  }
  return json(200, { ok: true });
}
