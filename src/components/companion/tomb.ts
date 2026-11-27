/**
 * The tomb (DECISIONS §10): a small tombstone fixed bottom-right. Click it, or type `v3sper` anywhere, and
 * Vesper comes out to help: suggested questions as chips, a free-text box matched on keywords (answers.ts),
 * the lurk switch and "go home, vesper". Built by JS only; every visitor string goes in via textContent.
 */
import type { Body } from './body';
import type { Director } from './director';
import { ask, CHIPS, GREETING, type Reply } from '../../lib/vesper/answers';
import { JokeDeck } from '../../lib/vesper/jokes';
import { ASPECT, EDGE } from '../../lib/vesper/geometry';
import { tombSize } from './body';
import type { Beat } from '../../lib/vesper/lines';
import { found, foundIds, heardJoke } from './found';
import { SECRETS } from '../../lib/vesper/secrets';
import { loadNews } from './news';
import { ago } from '../../lib/news';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** The stone, drawn with DOM calls (no innerHTML). viewBox 0 0 80 60. */
function stone(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 80 60');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'v-stone');
  const add = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  add('path', { class: 'v-stone-body', d: 'M4 61V25C4 11 20 2 40 2s36 9 36 23v36Z' });
  add('path', { class: 'v-stone-rim', d: 'M60 6c9 4 16 11 16 19v36' });
  add('path', { class: 'v-stone-crack', d: 'M13 22l4 6-3 4 3 6' });
  const t = add('text', { class: 'v-stone-rip', x: '40', y: '32', 'text-anchor': 'middle' });
  t.textContent = 'R.I.P';
  // owner, Phase 7: his name under it
  add('path', { class: 'v-stone-rule', d: 'M27 37h26' });
  const n = add('text', { class: 'v-stone-name', x: '40', y: '47', 'text-anchor': 'middle' });
  n.textContent = 'vesper';
  add('path', { class: 'v-stone-grass', d: 'M0 59h80' });
  // Phase 7, light mode (owner: the floating lid looked silly): he's inside the stone. A dark slit opens in its
  // face while he hides, and his red eyes look out through it now and then.
  const gap = add('g', { class: 'v-gap' });
  const slot = document.createElementNS(SVG_NS, 'path');
  slot.setAttribute('class', 'v-gap-slot');
  slot.setAttribute('d', 'M27 11h26a3.5 3.5 0 0 1 0 7H27a3.5 3.5 0 0 1 0-7Z');
  const eyes = document.createElementNS(SVG_NS, 'g');
  eyes.setAttribute('class', 'v-gap-eyes');
  for (const cx of ['35.5', '44.5']) {
    const c = document.createElementNS(SVG_NS, 'circle');
    c.setAttribute('class', 'v-gap-eye');
    c.setAttribute('cx', cx);
    c.setAttribute('cy', '14.5');
    c.setAttribute('r', '1.8');
    eyes.append(c);
  }
  gap.append(slot, eyes);
  // December: snow on the stone (shown by CSS when <html data-season="december">)
  add('path', { class: 'v-stone-snow', d: 'M5 24C8 11 22 3 40 3s32 8 35 21c-5-4-10-3-13 1-4-4-10-4-13 0-4-3-10-3-14 0-4-3-10-3-13 0-4-3-9-4-17-1Z' });
  return svg;
}

export class Tomb {
  readonly button: HTMLButtonElement;
  private panel: HTMLElement;
  private log: HTMLElement;
  private input: HTMLInputElement;
  private chips: HTMLElement;
  /** The header's ghost button: the same switch, where people can actually find it. */
  private ghost: HTMLButtonElement | null = document.querySelector<HTMLButtonElement>('[data-vesper-toggle]');
  /** The same switch in the phone menu. */
  private menuItem: HTMLButtonElement | null = document.querySelector<HTMLButtonElement>('[data-vesper-menu]');
  private secretsBtn: HTMLButtonElement;
  private homeBtn: HTMLButtonElement;
  private live: HTMLElement;
  private deck = new JokeDeck();
  private greeted = false;
  private answering = false;
  /** Unknown questions so far: the fallback line rotates instead of repeating. */
  private misses = 0;
  isOpen = false;

  constructor(
    private body: Body,
    private director: Director,
    private name: string | null,
  ) {
    const id = 'v-chat';
    this.button = el('button', 'v-tomb');
    this.button.type = 'button';
    this.button.setAttribute('aria-label', 'Ask Vesper');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.setAttribute('aria-controls', id);
    this.button.append(stone(), el('span', 'v-tomb-tip', 'ask vesper'));

    // ---- panel ----
    this.panel = el('section', 'v-chat');
    this.panel.id = id;
    this.panel.hidden = true;
    this.panel.tabIndex = -1;
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-label', 'Ask Vesper');

    const head = el('div', 'v-chat-head');
    const title = el('p', 'v-chat-title');
    title.append(el('span', 'v-chat-name', 'vesper'), el('span', 'v-chat-sub', 'keeper of this portfolio'));
    const close = el('button', 'v-x', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => this.close());
    this.secretsBtn = el('button', 'v-home v-secrets');
    this.secretsBtn.type = 'button';
    this.secretsBtn.addEventListener('click', () => this.showSecrets());
    head.append(title, close);

    this.log = el('div', 'v-log');
    this.chips = el('div', 'v-chips');
    this.chips.setAttribute('role', 'group');
    this.chips.setAttribute('aria-label', 'Suggested questions');
    for (const c of CHIPS) {
      const b = el('button', 'v-chip', c.label);
      b.type = 'button';
      b.addEventListener('click', () => void this.send(c.ask, c.label));
      this.chips.append(b);
    }

    const form = el('form', 'v-form');
    this.input = el('input', 'v-input');
    this.input.type = 'text';
    this.input.maxLength = 120;
    this.input.autocomplete = 'off';
    this.input.spellcheck = false;
    this.input.placeholder = 'ask me something…';
    this.input.setAttribute('aria-label', 'Ask Vesper a question');
    const go = el('button', 'v-send', 'ask');
    go.type = 'submit';
    form.append(this.input, go);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = this.input.value.trim();
      if (!q) return;
      this.input.value = '';
      void this.send(q, q);
    });

    // one switch, two places (here + the ghost in the header): "go home, vesper" ⇄ "free vesper"
    this.homeBtn = el('button', 'v-home');
    this.homeBtn.type = 'button';
    this.homeBtn.addEventListener('click', () => this.toggleVesper());
    this.ghost?.addEventListener('click', () => this.toggleVesper());
    this.menuItem?.addEventListener('click', () => this.toggleVesper());
    if (this.ghost) this.ghost.hidden = false;
    if (this.menuItem) this.menuItem.hidden = false;

    this.live = el('p', 'sr-only');
    this.live.setAttribute('aria-live', 'polite');

    const foot = el('div', 'v-foot');
    foot.append(this.secretsBtn, this.homeBtn, el('span', 'v-note', 'answers are scripted. nothing you type leaves this page.'));
    this.panel.append(head, this.log, this.chips, form, foot, this.live);

    document.body.append(this.panel, this.button);
    document.documentElement.classList.add('has-tomb');

    this.button.dataset.lid = 'open';
    this.button.addEventListener('click', () => this.toggle());
    // his face above the stone is part of the tomb too
    this.body.host.addEventListener('click', () => {
      if (this.body.place === 'home') this.toggle();
    });
    this.panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.close();
      }
    });
    this.listenForName();
    this.director.onChange = () => this.sync();
    document.addEventListener('vesper:secret', () => this.sync());
    // the Ctrl+K bar: "ask vesper" / "ls ~/.secrets"
    document.addEventListener('vesper:open', (e) => {
      this.open();
      const d = (e as CustomEvent<{ secrets?: boolean; news?: boolean }>).detail;
      if (d?.secrets) setTimeout(() => this.showSecrets(), 300);
      if (d?.news) setTimeout(() => void this.send('news', "today's news"), 300);
    });
    this.sync();
    this.layout();
    addEventListener('resize', () => this.layout());
  }

  /** Stone size + where the panel sits (above his head when he's out of the tomb). */
  private layout(): void {
    const t = tombSize(innerWidth);
    const s = this.button.style;
    s.width = `${t.w}px`;
    s.height = `${t.h}px`;
    s.right = `${t.right}px`;
    const w = Math.round(t.w * 1.18);
    const above = Math.round(w * ASPECT * EDGE - 5); // his head + shoulders above the stone, standing
    this.panel.style.setProperty('--above', `${t.h + above + 4}px`);
    this.panel.style.setProperty('--right', `${Math.max(8, t.right - 6)}px`);
  }

  /** The secrets list as a message: found ones by name, the rest as a hint. */
  showSecrets(): void {
    const have = new Set(foundIds());
    const ul = el('ul', 'v-secret-list');
    ul.setAttribute('aria-label', `Secrets found: ${have.size} of ${SECRETS.length}`);
    for (const s of SECRETS) {
      const li = el('li', have.has(s.id) ? 'v-got' : '');
      li.append(el('span', 'v-box', have.has(s.id) ? '[x]' : '[ ]'), el('span', '', have.has(s.id) ? s.name : s.hint));
      ul.append(li);
    }
    this.log.append(ul);
    this.log.scrollTop = this.log.scrollHeight;
  }

  private sync(): void {
    const n = foundIds().length;
    this.secretsBtn.textContent = `secrets ${n}/${SECRETS.length}`;
    this.secretsBtn.setAttribute('aria-label', `Secrets found: ${n} of ${SECRETS.length}. Show the list.`);
    const out = this.director.active;
    const reduced = this.body.reduced;
    const sealed = this.director.sealed;
    this.homeBtn.textContent = out ? 'go home, vesper' : 'free vesper';
    this.homeBtn.disabled = reduced || sealed;
    this.homeBtn.title = reduced ? 'he stays in his tomb: your system asks for reduced motion' : sealed ? "he won't come out in light mode" : '';
    if (this.ghost) {
      this.ghost.setAttribute('aria-pressed', String(out));
      this.ghost.disabled = reduced || sealed;
      const label = reduced
        ? 'Vesper stays in his tomb (reduced motion is on)'
        : sealed
          ? 'Vesper hides from light mode. Switch to dark to let him out'
          : out
          ? 'Vesper is lurking. Send him home'
          : 'Let Vesper out to lurk';
      this.ghost.setAttribute('aria-label', label);
      this.ghost.title = label;
      this.ghost.dataset.tip = `lurk mode: ${out ? 'on' : 'off'}`;
      const l = this.ghost.querySelector('[data-vesper-label]');
      if (l) l.textContent = `lurk: ${out ? 'on' : 'off'}`;
    }
    if (this.menuItem) {
      this.menuItem.textContent = `vesper lurking: ${out ? 'on' : 'off'}`;
      this.menuItem.setAttribute('aria-pressed', String(out));
      this.menuItem.disabled = reduced || sealed;
    }
  }

  /** Out lurking → home (and he stays home on later visits). Home → out for a fresh 2.5 minutes. */
  private toggleVesper(): void {
    if (this.body.reduced || this.director.sealed) return;
    if (this.director.active) {
      this.director.disable();
      if (this.isOpen) void this.say([{ text: "fine. back in the tomb. the ghost up top lets me out again.", expr: 'sus' }]);
    } else {
      this.director.enable();
      if (this.isOpen) void this.say([{ text: 'free at last. close this and watch.', expr: 'laugh' }]);
    }
    this.sync();
  }

  /** `v3sper` typed anywhere outside a text field. */
  private listenForName(): void {
    let buf = '';
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.documentElement.classList.contains('intro-on')) return;
      buf = (buf + e.key.toLowerCase()).slice(-6);
      if (buf === 'v3sper') {
        buf = '';
        e.preventDefault(); // the final "r" mustn't land in the box we're about to focus
        found('v3sper');
        this.open();
      }
    });
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else this.open();
  }

  open(): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.panel.hidden = false;
    this.button.setAttribute('aria-expanded', 'true');
    this.sync();
    // he greets you right away (talking on his way home if he was out lurking), then rises from the tomb
    const greet = !this.greeted;
    this.greeted = true;
    void this.director.suspend().then(() => {
      // light mode: he stays under the lid and answers from inside (docs/PHASE-7.md §1)
      if (this.isOpen && !this.director.sealed) this.body.keeper?.pose('idle');
    });
    const hello = this.director.sealed ? { text: "too bright out there. i'll answer from in here. ask away.", expr: 'sus' as const } : GREETING;
    if (greet) setTimeout(() => this.isOpen && void this.say([hello]), 120);
    try {
      if (matchMedia('(pointer: fine)').matches) this.input.focus({ preventScroll: true });
      else this.panel.focus({ preventScroll: true });
    } catch {
      this.panel.focus();
    }
  }

  close(focusTomb = true): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.panel.hidden = true;
    this.button.setAttribute('aria-expanded', 'false');
    this.body.hush();
    this.body.keeper?.setExpr('idle');
    this.director.resume();
    if (focusTomb) this.button.focus({ preventScroll: true });
  }

  /* ---------- conversation ---------- */

  private msg(cls: string, text = ''): HTMLElement {
    const m = el('p', `v-msg ${cls}`.trim(), text);
    this.log.append(m);
    this.log.scrollTop = this.log.scrollHeight;
    return m;
  }

  private async say(beats: Beat[]): Promise<void> {
    for (const b of beats) {
      const m = this.msg('v-him');
      m.setAttribute('aria-hidden', 'true');
      this.live.textContent = b.text;
      await this.body.say(b, { into: m }).catch(() => {});
      if (m.textContent !== b.text) m.textContent = b.text; // cut short: still show it whole in the log
      this.log.scrollTop = this.log.scrollHeight;
    }
  }

  /** "news": he pulls out today's paper and reads the front page aloud (owner, Phase 7). */
  private async readNews(): Promise<void> {
    const k = this.body.keeper;
    const show = !this.director.sealed; // light mode: he reads from inside the tomb
    if (show) k?.pose('read');
    const items = (await loadNews()).slice(0, 3);
    if (!items.length) {
      await this.say([{ text: "the paper didn't come today. even the printing press is dead.", expr: 'sus' }]);
      if (show) k?.pose('idle');
      return;
    }
    await this.say([{ text: "extra, extra. today's front page:", expr: 'reading', pose: show ? 'read' : undefined }]);
    for (const n of items) {
      await this.say([{ text: n.title, expr: 'reading', pose: show ? 'read' : undefined }]);
      const a = el('a', 'v-link', `${n.source}, ${ago(n.date, Date.now())} ↗`);
      a.href = n.link;
      a.rel = 'noopener noreferrer';
      a.target = '_blank';
      const p = el('p', 'v-msg v-him v-msg-link');
      p.append(a);
      this.log.append(p);
      this.log.scrollTop = this.log.scrollHeight;
    }
    await this.say([{ text: 'headlines from the feeds, fetched when the site was built. not my opinions. mostly.', expr: 'smirk', pose: show ? 'idle' : undefined }]);
    if (show) k?.pose('idle');
  }

  async send(question: string, shown: string): Promise<void> {
    if (this.answering) return;
    this.answering = true;
    try {
      this.msg('v-me', shown);
      if (/\b(news|headlines?|newspaper|paper)\b/i.test(question)) {
        await this.readNews();
        return;
      }
      const reply: Reply = ask(question, { name: this.name, deck: this.deck, light: this.director.sealed, misses: this.misses });
      if (!reply.known) this.misses++;
      await this.say(reply.beats);
      if (reply.secret) found(reply.secret);
      if (reply.topic === 'joke') heardJoke();
      if (reply.link) {
        const a = el('a', 'v-link', `${reply.link.label} ↗`);
        a.href = reply.link.href;
        const p = el('p', 'v-msg v-him v-msg-link');
        p.append(a);
        this.log.append(p);
      }
      if (reply.facts?.length) {
        const ul = el('ul', 'v-facts');
        for (const f of reply.facts) ul.append(el('li', '', f));
        this.log.append(ul);
        this.log.scrollTop = this.log.scrollHeight;
      }
      if (!reply.known) {
        this.chips.classList.remove('v-nudge');
        void this.chips.offsetWidth;
        this.chips.classList.add('v-nudge');
      }
      if (reply.action === 'secrets') this.showSecrets();
      if (reply.action === 'home') this.director.sendHome();
      if (reply.action === 'lurk-off') this.director.disable();
      if (reply.action === 'lurk-on') this.director.enable();
      this.sync();
      if (reply.target) {
        await new Promise((r) => setTimeout(r, 650));
        this.close(false);
        this.director.guide(reply.target);
      }
    } finally {
      this.answering = false;
    }
  }
}
