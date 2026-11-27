/**
 * "Leave a message" (Phase 7, owner): feedback or an anonymous tip from the footer. Name and email are
 * optional, so a message can be fully anonymous. Pure validation here; the form is src/components/message.ts.
 *
 * Delivery needs a small server endpoint (POST /api/message), added with the deploy (Phase 5 part 2). Until it
 * exists the form says so and offers the email address. Golden rule: only what the visitor types is sent,
 * and only when they press send. Nothing else (no device data, no IP lookups) goes with it.
 */
export interface MessageInput {
  name: string;
  email: string;
  message: string;
  /** Honeypot: humans never see or fill it. */
  website?: string;
}

export const LIMITS = { name: 60, email: 120, message: 1500, minMessage: 5 } as const;

export type MessageCheck = { ok: true; data: { name: string; email: string; message: string } } | { ok: false; error: string; bot?: boolean };

const EMAIL = /^[^\s@<>()]{1,64}@[^\s@<>()]{1,180}\.[a-z]{2,24}$/i;

/** Same rules client and server side: trimmed, capped, control characters stripped. */
export function checkMessage(raw: Partial<MessageInput>): MessageCheck {
  if (raw.website) return { ok: false, error: 'sent.', bot: true }; // looks like success to a bot
  const clean = (v: unknown, max: number) =>
    String(v ?? '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
      .slice(0, max);
  const name = clean(raw.name, LIMITS.name);
  const email = clean(raw.email, LIMITS.email);
  const message = clean(raw.message, LIMITS.message);
  if (message.length < LIMITS.minMessage) return { ok: false, error: 'write a little more than that.' };
  if (email && !EMAIL.test(email)) return { ok: false, error: "that email doesn't look right. or leave it empty to stay anonymous." };
  return { ok: true, data: { name, email, message } };
}
