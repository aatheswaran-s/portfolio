/**
 * The intro script (DECISIONS §3, §4, §9):
 *   landing → Vesper blocks the way → (recruiter screen | name → programme → act 1 → act 2 → alert →
 *   bonus dare: spot the phish (Phase 7) → last chance for a name → verdict).
 * Every pause goes through the sequencer so skip / fast-forward / reduced motion work everywhere.
 */
import { h, promptSpans } from './dom';
import { liveTerminal } from './live';
import type { Target } from '../../lib/vesper/answers';
import type { UI } from './ui';
import { Aborted, type Sequencer } from '../../lib/sequencer';
import { firstName } from '../../lib/firstName';
import {
  decisionFact,
  gpcFact,
  hesitationFact,
  injectionAlert,
  machineFact,
  nameTypingFact,
  referrerFact,
  tabAwayFact,
  visitFact,
  visitorAlert,
  webdriverFact,
  type Expr,
  type Fact,
} from '../../lib/roasts';
import { detectOS, type OSResult } from '../../lib/probes/os';
import { detectPhone, type PhoneResult } from '../../lib/probes/phone';
import { detectGpu, type GpuResult } from '../../lib/probes/gpu';
import { detectBattery, type BatteryInfo } from '../../lib/probes/battery';
import { detectBrowser, type BrowserResult } from '../../lib/probes/browser';
import { detectMemory, detectThreads } from '../../lib/probes/hardware';
import { detectGPC, detectWebdriver } from '../../lib/probes/privacy';
import { detectTime } from '../../lib/probes/time';
import { attempt, settle } from '../../lib/probes/util';
import type { ReferrerResult } from '../../lib/probes/referrer';
import type { VisitSnapshot } from '../../lib/probes/visits';
import { looksLikeInjection } from '../../lib/probes/injection';
import { makeRound, verdictLine } from '../../lib/phish';
import {
  classifyDecision,
  classifyHesitation,
  classifyNameTyping,
  isAutofill,
  isDeletion,
  type NameTypingStats,
  type TabTracker,
} from '../../lib/probes/behaviour';

/* ---------- device probes, started as soon as the overlay mounts ---------- */

export interface Probes {
  os: Promise<OSResult | null>;
  phone: Promise<PhoneResult | null>;
  gpu: Promise<GpuResult | null>;
  battery: Promise<BatteryInfo | null>;
  browser: Promise<BrowserResult | null>;
  threads: number | null;
  memory: number | null;
  gpc: boolean;
  webdriver: boolean;
}

/**
 * Resolves on the visitor's first click, tap or key press. Act 1 (the only place the GPU is used) always comes
 * after one: the landing needs an answer before anything else happens.
 */
function firstInput(): Promise<void> {
  return new Promise<void>((resolve) => {
    const go = () => {
      removeEventListener('pointerdown', go, true);
      removeEventListener('keydown', go, true);
      resolve();
    };
    addEventListener('pointerdown', go, true);
    addEventListener('keydown', go, true);
  });
}

export function startProbes(): Probes {
  // WebGL setup is synchronous and can take a long moment on slow devices (Phase 8, Lighthouse: ~2s of blocking
  // on a throttled phone). Nobody sees the GPU line before they've answered the landing, so the probe waits for
  // that first click or key press, then a tick so the answer paints first.
  const afterInput = <T>(fn: () => Promise<T | null>, ms: number) =>
    firstInput()
      .then(() => new Promise<void>((r) => setTimeout(r, 60)))
      .then(() => settle(fn, ms));
  return {
    os: settle(() => detectOS(), 1500),
    phone: settle(() => detectPhone(), 1000),
    gpu: afterInput(() => detectGpu(), 2500),
    battery: settle(() => detectBattery(), 1500),
    browser: settle(() => detectBrowser(), 1000),
    threads: attempt(() => detectThreads()),
    memory: attempt(() => detectMemory()),
    gpc: detectGPC(),
    webdriver: detectWebdriver(),
  };
}

/* ---------- context ---------- */

export interface Ctx {
  seq: Sequencer;
  ui: UI;
  probes: Probes;
  visit: VisitSnapshot;
  referrer: ReferrerResult | null;
  tabs: TabTracker;
  /** Clicks don't fast-forward while the phish links are up. */
  ffBlocked: boolean;
  b: {
    choice: 1 | 2 | null;
    decisionMs: number | null;
    recruiterHoverMs: number;
    typing: NameTypingStats | null;
    nameRaw: string;
  };
  /** Cleaned first name, '' if none. */
  name: string;
  /** They chose not to give a name (as opposed to typing junk). */
  refused: boolean;
}

/** `goto`: an answer in the live terminal that should take them somewhere once the intro closes. */
export type Outcome = { kind: 'done' | 'fast'; name: string; goto?: Target | null; recruiter?: boolean };

/** Resolve from DOM events; rejects with Aborted on skip and removes every listener either way. */
function waitFor<T>(seq: Sequencer, setup: (done: (v: T) => void, signal: AbortSignal) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (seq.aborted) return reject(new Aborted());
    const local = new AbortController();
    const onAbort = () => {
      local.abort();
      reject(new Aborted());
    };
    seq.signal.addEventListener('abort', onAbort, { once: true });
    setup((v) => {
      seq.userActed();
      seq.signal.removeEventListener('abort', onAbort);
      local.abort();
      resolve(v);
    }, local.signal);
  });
}

const isTyping = (e: KeyboardEvent) =>
  e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey;

function button(label: string, cls = 'i-btn'): HTMLButtonElement {
  return h('button', { type: 'button', class: cls, text: label });
}

function option(key: string, text: string): HTMLButtonElement {
  return h('button', { type: 'button', class: 'i-opt' }, h('span', { class: 'i-key', text: key }), text);
}

/** Say a line and leave it up long enough to read. */
async function line(ctx: Ctx, text: string, expr: Expr = 'smirk'): Promise<void> {
  await ctx.ui.bubble.say(text, expr);
  await ctx.seq.wait(ctx.seq.readTime(text));
}

/** Two options + scoped number keys (1/2 or y/n). */
function choose<T>(ctx: Ctx, a: [HTMLButtonElement, T, string], b: [HTMLButtonElement, T, string]): Promise<T> {
  return waitFor<T>(ctx.seq, (done, signal) => {
    a[0].addEventListener('click', () => done(a[1]), { signal });
    b[0].addEventListener('click', () => done(b[1]), { signal });
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat || isTyping(e)) return;
        const k = e.key.toLowerCase();
        if (k === a[2]) done(a[1]);
        if (k === b[2]) done(b[1]);
      },
      { signal },
    );
  });
}

/* ---------- landing: Vesper blocks the way ---------- */

async function landing(ctx: Ctx): Promise<1 | 2> {
  const { ui, seq } = ctx;
  ui.setMode('landing');
  ui.bubble.clear();
  ui.keeper?.pose('away');
  const wrap = h('div', { class: 'i-landing' });
  ui.center.replaceChildren(wrap);

  const lines = ['> connection established.', '> visitor detected.', '> how much time do you have?'];
  for (const [i, text] of lines.entries()) {
    const p = h('p', { class: i === 0 ? 'i-ll i-muted' : 'i-ll' });
    wrap.append(p);
    await seq.type(p, text, { min: 12, max: 22 });
    await seq.wait(180);
    if (i === 0) ui.keeper?.pose('peek'); // "visitor detected": he peeks over the edge
  }

  // He cuts in.
  ui.keeper?.pose('block');
  await seq.wait(250);
  await ui.bubble.say("wait. where do you think you're going?", 'sus');
  await seq.wait(450);

  const b1 = option('[1]', 'fine. lead the way.');
  const b2 = option('[2]', "I'm a recruiter. let me through.");
  wrap.append(h('div', { class: 'i-opts' }, b1, b2));

  const shownAt = performance.now();
  let hoverStart: number | null = null;
  let hoverMs = 0;
  const k = () => ui.keeper;

  const choice = await waitFor<1 | 2>(seq, (done, signal) => {
    const on = (el: EventTarget, type: string, fn: (e: Event) => void) => el.addEventListener(type, fn, { signal });
    on(b1, 'pointerenter', () => k()?.setExpr('smirk'));
    on(b1, 'pointerleave', () => k()?.setExpr('sus'));
    on(b1, 'focus', () => k()?.setExpr('smirk'));
    on(b2, 'pointerenter', () => {
      k()?.setExpr('surprised');
      hoverStart ??= performance.now();
    });
    on(b2, 'pointerleave', () => {
      if (hoverStart !== null) hoverMs += performance.now() - hoverStart;
      hoverStart = null;
      k()?.setExpr('sus');
    });
    on(b2, 'focus', () => k()?.setExpr('surprised'));

    const pick = (c: 1 | 2) => {
      const now = performance.now();
      if (hoverStart !== null) hoverMs += now - hoverStart;
      ctx.b.choice = c;
      ctx.b.decisionMs = now - shownAt;
      ctx.b.recruiterHoverMs = hoverMs;
      done(c);
    };
    on(b1, 'click', () => pick(1));
    on(b2, 'click', () => pick(2));
    // Keys 1/2 only while the landing is shown (this listener dies with `signal`).
    on(document, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.repeat || isTyping(ke)) return;
      if (ke.key === '1' || ke.key === '2') pick(ke.key === '1' ? 1 : 2);
    });
  });

  if (choice === 1) {
    ui.keeper?.pose('idle');
    await ui.bubble.say('good. follow me.', 'smirk');
    await seq.wait(500);
  }
  return choice;
}

/* ---------- recruiters: Vesper gets nervous (DECISIONS §9) ---------- */

async function recruiter(ctx: Ctx): Promise<Outcome> {
  const { ui, seq } = ctx;
  ui.setMode('landing');
  ui.keeper?.pose('hide');
  const wrap = h('div', { class: 'i-landing' });
  ui.center.replaceChildren(wrap);

  // Recruiters are busy (brief §14: homepage in ≤ 4 seconds). Phase 8: since lines stay up long enough to read,
  // the way out is offered at once and Vesper talks alongside; picking cuts him off.
  const b1 = option('[1]', 'play the 20-second version');
  const b2 = option('[2]', 'just show me the work');
  wrap.append(h('p', { class: 'i-ll i-muted', text: '> recruiter detected. behaving.' }), h('div', { class: 'i-opts' }, b1, b2));
  b2.focus({ preventScroll: true });

  let picked = false;
  void (async () => {
    await ui.bubble.say('oh. a recruiter.', 'surprised');
    if (picked) return;
    await seq.wait(500);
    if (picked) return;
    await ui.bubble.say("i'll behave. promise. there's a 20-second version of my little game. or i get out of your way.", 'idle');
  })().catch(() => {});

  const play = await choose(ctx, [b1, true, '1'], [b2, false, '2']);
  picked = true;
  if (!play) return fastLane(ctx);

  await ui.bubble.say('ok. quick one. no judgement. mostly.', 'smirk');
  await seq.wait(300);
  ui.setMode('scan');
  ui.term.reset();
  ui.term.setUser('recruiter');
  ui.center.replaceChildren(ui.term.el);
  ui.dossier.reset();
  ui.dossier.setTitle('recruiter');
  ui.dossier.set('Name', 'a recruiter');
  ui.term.observing(true);
  ui.keeper?.pose('idle');
  await actOne(ctx, 'act 1/1 · your machine', 1);
  const goto = await verdict(ctx);
  return { kind: 'done', name: '', goto };
}

/* ---------- fast lane (brief §5.2) ---------- */

async function fastLane(ctx: Ctx): Promise<Outcome> {
  const { ui, seq } = ctx;
  const term = ui.term;
  ui.setMode('fast');
  ui.bubble.clear();
  term.reset();
  term.setUser('recruiter');
  ui.center.replaceChildren(term.el);

  await term.cmd('./skip-the-theatre.sh', { min: 8, max: 14 });
  await seq.wait(150);
  term.ok('busy. respect.');
  const os = await settle(ctx.probes.os, 600);
  await seq.wait(220);
  const t = detectTime();
  term.ok(os && t ? `${os.label}. ${t.weekdayName}. noted.` : 'noted.');
  await seq.wait(220);
  term.ok('loading case files and résumé');
  await seq.wait(200);

  const open = button('open portfolio ↵', 'i-btn i-btn-primary');
  term.append(open);
  open.focus({ preventScroll: true });
  await waitFor<void>(seq, (done, signal) => open.addEventListener('click', () => done(), { signal }));
  return { kind: 'fast', name: '' };
}

/* ---------- name ---------- */

const EGGS: Record<string, string> = {
  admin: 'nice try.',
  thanos: "i've been expecting you.",
  aatheswaran: "that's my name. get your own.",
  vesper: "that's MY name. bold.",
};

interface NameField {
  form: HTMLFormElement;
  input: HTMLInputElement;
}

function nameField(id: string): NameField {
  const input = h('input', {
    id,
    class: 'i-input',
    type: 'text',
    name: 'name',
    autocomplete: 'name',
    maxlength: 40,
    spellcheck: 'false',
    autocapitalize: 'words',
    enterkeyhint: 'go',
    placeholder: 'type your first name',
  });
  // Keep the field visible above the on-screen keyboard.
  input.addEventListener('focus', () => {
    setTimeout(() => {
      try {
        input.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch {
        /* ignore */
      }
    }, 250);
  });
  const form = h(
    'form',
    { class: 'i-line i-nameform' },
    h('label', { for: id, class: 'sr-only', text: 'Your first name' }),
    promptSpans('visitor'),
    h('span', { class: 'i-nameprompt', 'aria-hidden': 'true', text: 'export NAME=' }),
    h(
      'span',
      { class: 'i-namebox' },
      input,
      h('button', { type: 'submit', class: 'i-namego', 'aria-label': 'Submit name', text: 'enter ↵' }),
    ),
  );
  return { form, input };
}

/** Set the name everywhere once we have one. */
function adoptName(ctx: Ctx, name: string): void {
  ctx.name = name;
  ctx.ui.dossier.set('Name', name || 'visitor');
  ctx.ui.term.setUser(name.toLowerCase() || 'visitor');
}

async function nameScreen(ctx: Ctx): Promise<'recruiter' | 'continue' | 'skip'> {
  const { ui, seq } = ctx;
  const term = ui.term;
  ui.setMode('scan');
  term.reset();
  term.setUser('visitor');
  term.setAct('identification');
  ui.center.replaceChildren(term.el);
  ui.dossier.reset();
  ui.dossier.set('Name', '▒▒▒▒▒▒▒', { redacted: true });
  ui.keeper?.pose('lean');

  term.comment('# identify yourself. first name is enough.');
  const { form, input } = nameField('i-name');
  const hint = h('p', { class: 'i-out i-muted i-press', text: 'type on the line, then press enter or tap the button. you can leave it empty.' });
  term.append(form, hint);
  input.focus({ preventScroll: true });
  void ui.bubble.say("name. first one's enough. i'll work out the rest.", 'smirk').catch(() => {});

  const shownAt = performance.now();
  let firstAt: number | null = null;
  let keydowns = 0;
  let prevLen = 0;
  const stats = { pasted: false, autofilled: false, backspaces: 0 };

  const raw = await waitFor<string>(seq, (done, signal) => {
    const on = (type: string, fn: (e: Event) => void) => input.addEventListener(type, fn, { signal });
    const started = () => {
      if (firstAt !== null) return;
      firstAt = performance.now();
      ui.dossier.point('Name', false);
      ui.keeper?.pose('lean');
    };
    on('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') return;
      keydowns++;
      started();
    });
    on('paste', () => {
      stats.pasted = true;
      started();
    });
    on('input', (e) => {
      started();
      const it = (e as InputEvent).inputType;
      if (isDeletion(it)) stats.backspaces++;
      let matches = false;
      try {
        matches = input.matches(':autofill');
      } catch {
        try {
          matches = input.matches(':-webkit-autofill');
        } catch {
          /* selector unsupported */
        }
      }
      if (isAutofill({ inputType: it, keydowns, prevLength: prevLen, nextLength: input.value.length, matchesAutofill: matches })) {
        stats.autofilled = true;
      }
      prevLen = input.value.length;
    });
    form.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        done(input.value.slice(0, 40));
      },
      { signal },
    );

    // Nudges while the field stays empty (DECISIONS §9).
    const nudge = (ms: number, text: string, expr: Expr) => {
      const t = setTimeout(() => {
        if (firstAt !== null || input.value) return;
        ui.keeper?.pose('point');
        ui.dossier.point('Name', true);
        void ui.bubble.say(text, expr).catch(() => {});
      }, ms);
      signal.addEventListener('abort', () => clearTimeout(t));
    };
    nudge(8000, "don't trust me? fill it.", 'sus');
    nudge(18000, "still nothing? it's one word. a name won't hurt.", 'smirk');
  });

  ui.dossier.point('Name', false);
  (input.parentElement ?? input).replaceWith(h('span', { class: 'i-typed', text: raw }));
  hint.remove();
  ctx.b.nameRaw = raw;
  ctx.b.typing = {
    ...stats,
    stareMs: firstAt === null ? null : firstAt - shownAt,
    hiddenDuringStare: ctx.tabs.hiddenSince(shownAt),
  };

  const injected = looksLikeInjection(raw);
  if (injected) {
    await seq.wait(150);
    term.block(injectionAlert(new Date()));
    await line(ctx, 'nice try. CSP says no. so do i.', 'angry');
  }

  const name = firstName(raw);
  const lower = name.toLowerCase();
  if (lower === 'recruiter') return 'recruiter';

  if (!name && !injected) {
    ctx.refused = true;
    ui.keeper?.pose('idle');
    await ui.bubble.say("no name? fine. keep your secrets. but there's a little game here. wanna play anyway?", 'sus');
    const yes = button('play anyway (y)', 'i-btn i-btn-primary');
    const no = button('skip. show me the portfolio. (n)');
    const row = h('div', { class: 'i-choices' }, yes, no);
    term.append(row);
    yes.focus({ preventScroll: true });
    const play = await choose(ctx, [yes, true, 'y'], [no, false, 'n']);
    row.remove();
    term.out([play ? '> play anyway' : '> skip. show me the portfolio.'], 'i-muted');
    if (!play) return 'skip';
    await line(ctx, "good. i'll call you visitor. for now.", 'smirk');
  }

  const egg = EGGS[lower];
  if (egg) {
    term.out([egg]);
    await seq.wait(500);
  }

  adoptName(ctx, name);
  return 'continue';
}

/** Before the verdict, one last creepy-polite ask (DECISIONS §9). */
async function lastChanceForName(ctx: Ctx): Promise<void> {
  const { ui, seq } = ctx;
  ui.keeper?.pose('lean');
  await ui.bubble.say("still don't want to tell me your name?", 'sus');
  await seq.wait(700);
  await ui.bubble.say("…don't you.", 'angry');

  const { form, input } = nameField('i-name-2');
  const no = button('no', 'i-btn i-btn-quiet');
  ui.term.append(form, no);
  input.focus({ preventScroll: true });

  const raw = await waitFor<string | null>(seq, (done, signal) => {
    form.addEventListener('submit', (e) => (e.preventDefault(), done(input.value.slice(0, 40))), { signal });
    no.addEventListener('click', () => done(null), { signal });
  });
  no.remove();
  (input.parentElement ?? input).replaceWith(h('span', { class: 'i-typed', text: raw ?? '' }));
  const name = raw ? firstName(raw) : '';
  ui.keeper?.pose('idle');
  if (name && name.toLowerCase() !== 'recruiter') {
    adoptName(ctx, name);
    ctx.refused = false;
    await line(ctx, `there it is. ${name.toLowerCase()}. was that so hard?`, 'laugh');
  } else {
    await line(ctx, "fine. visitor it is. i'll remember the browser.", 'smirk');
  }
}

/* ---------- reveal ---------- */

async function showFact(ctx: Ctx, f: Fact): Promise<void> {
  const { ui, seq } = ctx;
  await ui.term.cmd(f.cmd, f.tabAt ? { tabAt: f.tabAt } : {});
  await seq.wait(80);
  ui.term.out(f.out);
  for (const [label, value] of f.rows) ui.dossier.set(label, value);
  if (f.roast) {
    await line(ctx, f.roast, f.expr);
  } else {
    ui.announce(f.rows.map(([l, v]) => `${l}: ${v}`).join('. '));
    await seq.wait(160);
  }
}

/** Act 1: the whole config in one `neofetch`, then only the juiciest one or two lines. */
async function actOne(ctx: Ctx, label: string, lines: number): Promise<void> {
  const { ui, seq, probes } = ctx;
  ui.term.setAct(label);
  const [os, gpu, battery, browser, phone] = await Promise.all([probes.os, probes.gpu, probes.battery, probes.browser, probes.phone]);
  seq.check();
  const m = machineFact(
    { os, phone, gpu, battery, browser, threads: probes.threads, memory: probes.memory, time: detectTime() },
    ui.term.user,
  );
  if (!m) {
    await line(ctx, "your browser told me almost nothing. respect. or it's broken.", 'sus');
    return;
  }
  await ui.term.cmd(m.fact.cmd);
  await seq.wait(120);
  ui.term.out(m.fact.out);
  for (const [l, v] of m.fact.rows) {
    ui.dossier.set(l, v);
    await seq.wait(45);
  }
  ui.announce(m.fact.rows.map(([l, v]) => `${l}: ${v}`).join('. '));
  await seq.wait(300);
  for (const l of m.lines.slice(0, lines)) await line(ctx, l.text, l.expr);
}

async function reveal(ctx: Ctx): Promise<void> {
  const { ui, seq, probes } = ctx;
  const term = ui.term;
  term.observing(true);
  ui.keeper?.pose('idle');

  // Announce the programme first, so the visitor knows what's coming.
  term.out(["# tonight's programme:", '#   1. your machine', '#   2. how you behaved', '#   + a bonus, if you dare'], 'i-comment');
  await line(ctx, "two acts and a bonus. i'll be quick. mostly.", 'smirk');

  await actOne(ctx, 'act 1/2 · your machine', 2);

  term.setAct('act 2/2 · how you behaved');
  term.comment('# act 2: how you behaved');
  await line(ctx, 'now the fun part. how you behaved.', 'smirk');

  const act2 = [
    referrerFact(ctx.referrer),
    hesitationFact(classifyHesitation(ctx.b.choice, ctx.b.recruiterHoverMs)),
    decisionFact(classifyDecision(ctx.b.decisionMs)),
    ctx.b.typing && !ctx.refused ? nameTypingFact(classifyNameTyping(ctx.b.typing), ctx.b.nameRaw) : null,
    tabAwayFact(ctx.tabs.times),
    visitFact(ctx.visit, term.user),
    gpcFact(probes.gpc),
    webdriverFact(probes.webdriver),
  ].filter((f): f is Fact => !!f);
  if (!act2.length) await line(ctx, 'you behaved. suspiciously well.', 'sus');
  for (const f of act2) await showFact(ctx, f);

  await seq.wait(250);
  term.block(visitorAlert(probes.webdriver, ui.dossier.count(), new Date()));
  await line(ctx, probes.webdriver ? 'logged. even bots get a file.' : "logged. you're in my SIEM now.", 'laugh');
}

/* ---------- the bonus: spot the phish (Phase 7, replaces the reflex test) ---------- */

const PHISH_KEY = 'aat_phish'; // the last round's fake (an id from phish.ts), so a returning visitor gets another

function lastPhish(): string | null {
  try {
    return localStorage.getItem(PHISH_KEY);
  } catch {
    return null;
  }
}

function rememberPhish(id: string): void {
  try {
    localStorage.setItem(PHISH_KEY, id);
  } catch {
    /* fine: maybe the same one again next time */
  }
}

async function spotThePhish(ctx: Ctx): Promise<void> {
  const { ui, seq } = ctx;
  const term = ui.term;
  const round = makeRound(Math.random, lastPhish());
  rememberPhish(round.phish.id);
  await term.cmd('./phish --spot-the-fake');
  await ui.bubble.say('three login links. one is fake. click the fake. keys 1, 2, 3 work too.', 'smirk');

  const buttons = round.links.map((url, i) =>
    h('button', { type: 'button', class: 'i-link', 'aria-label': `${i + 1}: ${url}` }, h('span', { class: 'i-key', text: `[${i + 1}]` }), h('span', { class: 'i-url', text: url })),
  );
  const list = h('div', { class: 'i-phish', role: 'group', 'aria-label': 'Which login link is fake?' }, ...buttons);
  term.append(list);
  buttons[0]?.focus({ preventScroll: true });

  ctx.ffBlocked = true;
  let pick: number | null = null;
  try {
    pick = await waitFor<number | null>(seq, (done, signal) => {
      const timer = setTimeout(() => done(null), 20_000);
      signal.addEventListener('abort', () => clearTimeout(timer));
      buttons.forEach((b, i) => b.addEventListener('click', () => done(i), { signal }));
      document.addEventListener(
        'keydown',
        (e) => {
          if (e.repeat || isTyping(e)) return;
          const n = ['1', '2', '3'].indexOf(e.key);
          if (n >= 0) done(n);
        },
        { signal },
      );
    });
  } finally {
    ctx.ffBlocked = false;
  }

  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === round.fake) b.classList.add('i-link-fake');
    else if (i === pick) b.classList.add('i-link-wrong');
  });
  const v = verdictLine(round, pick);
  term.out([pick === null ? '> (no answer)' : `> ${round.links[pick]}`], 'i-muted');
  term.out([`fake: ${round.phish.url}  # ${round.phish.why}`], v.caught ? 'i-ok' : 'i-comment');
  ui.dossier.set('Phish test', v.caught === true ? 'spotted it' : v.caught === false ? 'took the bait' : 'no answer');
  await line(ctx, v.text, v.expr);
  await line(ctx, round.phish.why, 'smirk');
}

async function bonusDare(ctx: Ctx): Promise<void> {
  const { ui } = ctx;
  ui.term.setAct('bonus · spot the phish');
  ui.term.comment("# bonus: vesper's dare");
  await ui.bubble.say("wanna see if you've got a brain?", 'mischief');
  const yes = button('try me (y)');
  const no = button('skip. show me his work. (n)');
  const row = h('div', { class: 'i-choices' }, yes, no);
  ui.term.append(row);
  yes.focus({ preventScroll: true });

  const want = await choose(ctx, [yes, true, 'y'], [no, false, 'n']);
  row.remove();
  ui.term.out([want ? '> try me' : '> skip. show me his work.'], 'i-muted');
  if (want) await spotThePhish(ctx);
}

async function verdict(ctx: Ctx): Promise<Target | null> {
  const { ui, seq } = ctx;
  ui.term.setAct('verdict');
  ui.keeper?.pose('idle');
  await ui.term.cmd('sudo ./verdict');
  await seq.wait(200);
  ui.term.out(["i didn't track you. i just paid attention."], 'i-verdict');
  ui.term.comment('# how? man how-did-i-know');
  await ui.bubble.say("every site sees this. most just don't tell you.", 'smirk');
  await seq.wait(300);

  // The terminal goes live (DECISIONS §5): commands + "ask Vesper", until continue / exit / an answer that goes somewhere.
  const go = button('continue ↵', 'i-btn i-btn-primary');
  const { goto } = await liveTerminal(ui, seq, go);
  seq.check();
  // owner, Phase 7: on the way out he pulls a laptop out of nowhere and "grants access"
  ui.keeper?.setExpr('focused');
  ui.keeper?.pose('laptop');
  await seq.sleep(1000);
  await ui.bubble.say('hmm. lemme give you access.', 'focused');
  await seq.sleep(1700);
  await ui.bubble.say("done. you're in. don't touch anything.", 'smirk');
  await seq.sleep(900);
  return goto;
}

/* ---------- the whole thing ---------- */

export async function runFlow(ctx: Ctx): Promise<Outcome> {
  const choice = await landing(ctx);
  if (choice === 2) return { ...(await recruiter(ctx)), recruiter: true };
  const named = await nameScreen(ctx);
  if (named === 'recruiter') return { ...(await recruiter(ctx)), recruiter: true };
  if (named === 'skip') return { kind: 'fast', name: '' };
  await reveal(ctx);
  await bonusDare(ctx);
  if (ctx.refused) await lastChanceForName(ctx);
  const goto = await verdict(ctx);
  return { kind: 'done', name: ctx.name, goto };
}
