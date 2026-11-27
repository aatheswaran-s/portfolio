/**
 * The footer's "leave a message" form (Phase 7). Validates with src/lib/message.ts, posts JSON to the site's own
 * /api/message (connect-src 'self', Phase 8: src/lib/server/message.ts), and reports back with textContent.
 * If the endpoint is missing or down, the visitor is pointed to the email instead.
 */
import { checkMessage } from '../lib/message';
import { site } from '../data/site';

let done = false;

export function initMessage(): void {
  if (done) return;
  const form = document.querySelector<HTMLFormElement>('[data-message-form]');
  const status = form?.querySelector<HTMLElement>('[data-message-status]');
  const send = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || !status || !send) return;
  done = true;

  const say = (text: string, kind: 'ok' | 'err' | '' = '') => {
    status.textContent = text;
    status.dataset.kind = kind;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const check = checkMessage({
      name: String(fd.get('name') ?? ''),
      email: String(fd.get('email') ?? ''),
      message: String(fd.get('message') ?? ''),
      website: String(fd.get('website') ?? ''),
    });
    if (!check.ok) {
      if (check.bot) form.reset();
      return say(check.error, check.bot ? 'ok' : 'err');
    }
    send.disabled = true;
    say('sending…');
    try {
      const res = await fetch('/api/message', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(check.data),
        credentials: 'omit',
      });
      if (res.ok) {
        form.reset();
        say(check.data.name || check.data.email ? 'sent. thank you, he reads every one.' : 'sent, anonymously. thank you.', 'ok');
      } else if (res.status === 404 || res.status === 405 || res.status === 503) {
        say(`the message box is resting right now. email me instead: ${site.email}`, 'err');
      } else if (res.status === 429) {
        say('easy. one message a minute.', 'err');
      } else {
        say(`couldn't send it. try again, or email ${site.email}.`, 'err');
      }
    } catch {
      say(`couldn't send it. try again, or email ${site.email}.`, 'err');
    } finally {
      send.disabled = false;
    }
  });
}
