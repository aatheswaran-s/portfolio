/** The intro overlay: keeper + bubble (left), terminal (centre), subject file (right). Built by JS only. */
import { h, promptSpans, syncPulse } from './dom';
import { mountKeeper, type KeeperCtl } from '../keeper/keeper';
import type { Sequencer, TypeOptions } from '../../lib/sequencer';
import type { Expr } from '../../lib/roasts';

export type Mode = 'landing' | 'fast' | 'scan';

export class Terminal {
  readonly el: HTMLElement;
  readonly body: HTMLElement;
  private title: HTMLElement;
  private obs: HTMLElement;
  private act: HTMLElement;
  user = 'visitor';

  constructor(private seq: Sequencer) {
    this.title = h('span', { class: 'i-term-title' });
    this.act = h('span', { class: 'i-act', hidden: true });
    this.obs = h('span', { class: 'i-observing', hidden: true }, h('span', { class: 'i-dot', 'aria-hidden': 'true' }), 'observing');
    this.body = h('div', { class: 'i-term-body' });
    this.el = h(
      'div',
      { class: 'i-term' },
      h(
        'div',
        { class: 'i-term-bar' },
        h('span', { class: 'i-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        this.title,
        this.act,
        this.obs,
      ),
      this.body,
    );
    this.setUser('visitor');
  }

  reset(): void {
    this.body.replaceChildren();
    this.observing(false);
    this.setAct(null);
  }

  /** "act 1/3 · your machine" in the title bar. */
  setAct(label: string | null): void {
    this.act.hidden = !label;
    this.act.textContent = label ?? '';
  }

  setUser(user: string): void {
    this.user = user;
    this.title.textContent = `bash — ${user}@aatheswaran`;
  }

  observing(on: boolean): void {
    this.obs.hidden = !on;
    if (on) syncPulse(document);
  }

  append(...nodes: Node[]): void {
    this.body.append(...nodes);
    this.scroll();
  }

  scroll(): void {
    this.body.scrollTop = this.body.scrollHeight;
  }

  /** Print a prompt and type a command after it. */
  async cmd(text: string, opts: TypeOptions = {}): Promise<void> {
    const cmd = h('span', { class: 'i-cmd' });
    const caret = h('span', { class: 'i-caret', 'aria-hidden': 'true' });
    const line = h('div', { class: 'i-line', 'aria-hidden': 'true' }, promptSpans(this.user), cmd, caret);
    this.append(line);
    try {
      await this.seq.type(cmd, text, { min: 6, max: 16, ...opts });
    } finally {
      caret.remove();
    }
  }

  out(lines: string[], cls = ''): void {
    for (const text of lines) this.append(h('div', { class: `i-out ${cls}`.trim(), 'aria-hidden': 'true', text }));
  }

  comment(text: string): void {
    this.out([text], 'i-comment');
  }

  ok(text: string): void {
    this.append(h('div', { class: 'i-out' }, h('span', { class: 'i-ok', text: '[ ok ]' }), ` ${text}`));
  }

  block(lines: string[]): void {
    this.append(h('div', { class: 'i-alert', 'aria-hidden': 'true' }, ...lines.map((t) => h('div', { text: t }))));
  }
}

export class Dossier {
  readonly el: HTMLElement;
  private list: HTMLElement;
  private rows = new Map<string, HTMLElement>();
  private title = h('span', { text: 'visitor file' });

  constructor() {
    this.list = h('dl', { class: 'i-rows' });
    this.el = h(
      'aside',
      { class: 'i-dossier', 'aria-label': 'Visitor file' },
      h('div', { class: 'i-dossier-head' }, this.title),
      this.list,
    );
  }

  /** "visitor file" by default; the recruiter lane calls this with 'recruiter'. */
  setTitle(who: 'visitor' | 'recruiter'): void {
    this.title.textContent = `${who} file`;
    this.el.setAttribute('aria-label', `${who[0]!.toUpperCase()}${who.slice(1)} file`);
  }

  reset(): void {
    this.rows.clear();
    this.list.replaceChildren();
  }

  /** Add a row, or update it if the label already exists. Each change gets a short highlight. */
  set(label: string, value: string, opts: { redacted?: boolean } = {}): void {
    let row = this.rows.get(label);
    if (!row) {
      row = h('div', { class: 'i-row' }, h('dt', { text: label }), h('dd'));
      this.rows.set(label, row);
      this.list.append(row);
    }
    const dd = row.querySelector('dd')!;
    dd.textContent = value;
    dd.classList.toggle('i-redacted', !!opts.redacted);
    if (opts.redacted) dd.setAttribute('aria-label', 'redacted');
    else dd.removeAttribute('aria-label');
    row.classList.remove('i-new');
    void row.offsetWidth; // restart the highlight
    row.classList.add('i-new');
    this.list.scrollTop = this.list.scrollHeight;
  }

  count(): number {
    return this.rows.size;
  }

  /** Vesper "points" at a row: it pulses until `false`. */
  point(label: string, on: boolean): void {
    this.rows.get(label)?.classList.toggle('i-pointed', on);
  }
}

/**
 * Vesper's speech bubble. A newer line cuts off an older one mid-word (that's how interruptions work),
 * and `interject` holds the bubble for a moment so the next scripted line waits its turn.
 */
export class Bubble {
  readonly el: HTMLElement;
  private text: HTMLElement;
  private gen = 0;
  private holdUntil = 0;
  private holdActs = 0;

  constructor(
    private seq: Sequencer,
    private keeper: () => KeeperCtl | null,
    private announce: (t: string) => void,
  ) {
    this.text = h('p', { class: 'i-bubble-text', 'aria-hidden': 'true' });
    this.el = h('div', { class: 'i-bubble', hidden: true }, h('span', { class: 'i-bubble-name', text: 'vesper' }), this.text);
  }

  /**
   * Type a line, then keep it up long enough to read: the next line waits for that, unless the visitor has
   * answered something since (then the reply comes straight away). Clicking to fast-forward shortens it too.
   */
  async say(text: string, expr: Expr = 'idle'): Promise<void> {
    const wait = this.holdUntil - performance.now();
    if (wait > 0 && this.holdActs === this.seq.acts) await this.seq.sleep(wait / this.seq.speed);
    await this.speak(text, expr);
    this.hold(this.seq.readTime(text));
  }

  /** Cut in right now, whatever is being said, and keep the bubble for a beat. */
  interject(text: string, expr: Expr): void {
    this.hold(this.seq.readTime(text) + text.length * 14);
    void this.speak(text, expr).catch(() => {});
  }

  private hold(ms: number): void {
    this.holdUntil = Math.max(this.holdUntil, performance.now() + ms);
    this.holdActs = this.seq.acts;
  }

  private async speak(text: string, expr: Expr): Promise<void> {
    const my = ++this.gen;
    const k = this.keeper();
    k?.setExpr(expr);
    this.el.hidden = false;
    this.announce(text);
    if (this.seq.reduced) {
      this.text.textContent = text;
      return;
    }
    k?.talk(true);
    try {
      for (let i = 1; i <= text.length; i++) {
        if (this.gen !== my) return;
        this.text.textContent = text.slice(0, i);
        k?.mouth(text[i - 1]!);
        await this.seq.wait(18 + Math.random() * 12);
      }
    } finally {
      if (this.gen === my) k?.talk(false);
    }
  }

  clear(): void {
    this.gen++;
    this.text.textContent = '';
    this.el.hidden = true;
    this.keeper()?.talk(false);
  }
}

export interface UI {
  root: HTMLElement;
  stage: HTMLElement;
  center: HTMLElement;
  skip: HTMLButtonElement;
  hint: HTMLButtonElement;
  keeper: KeeperCtl | null;
  term: Terminal;
  dossier: Dossier;
  bubble: Bubble;
  setMode(m: Mode): void;
  announce(text: string): void;
}

export function buildUI(seq: Sequencer): UI {
  const live = h('div', { class: 'sr-only', 'aria-live': 'polite' });
  const announce = (t: string) => {
    live.textContent = t;
  };

  const keeperHost = h('div', { class: 'i-keeper' });
  let keeper: KeeperCtl | null = null;
  const bubble = new Bubble(seq, () => keeper, announce);
  const keeperCol = h('div', { class: 'i-keeper-col' }, bubble.el, keeperHost);
  const center = h('div', { class: 'i-center' });
  const dossier = new Dossier();
  const stage = h('div', { class: 'i-stage', 'data-mode': 'landing' }, keeperCol, center, dossier.el);

  const skip = h('button', { class: 'i-skip', type: 'button', text: 'skip intro' });
  const hint = h('button', { class: 'i-skip i-hint', type: 'button', text: 'speed up ×4', hidden: true });
  const root = h(
    'section',
    { class: 'intro', 'aria-label': 'Intro' },
    h('div', { class: 'i-top' }, hint, skip),
    stage,
    live,
  );

  document.body.append(root);
  keeper = mountKeeper(keeperHost);
  keeper?.pose('away');
  syncPulse(root);

  return {
    root,
    stage,
    center,
    skip,
    hint,
    get keeper() {
      return keeper;
    },
    term: new Terminal(seq),
    dossier,
    bubble,
    setMode: (m) => {
      stage.dataset.mode = m;
      hint.hidden = m !== 'scan';
    },
    announce,
  };
}
