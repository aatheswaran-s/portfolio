/**
 * Lurking mode (DECISIONS §10, owner update 2026-11-27): Vesper lurks for the first 2.5 minutes of every visit
 * (visible time only), points at each section once it has revealed, then leaves with an excuse and goes home
 * to his tomb. The tomb's switch turns lurking off for good (localStorage); "go home" ends it for this visit.
 *
 * One line at a time, at least 6s apart. Paused while the tab is hidden or the intro is on.
 */
import { Body, sleep } from './body';
import { safeStorage } from '../../lib/storage';
import { TARGETS, type Target } from '../../lib/vesper/answers';
import { found } from './found';
import { loadNews } from './news';
import { ago } from '../../lib/news';
import { markSeen as markFactSeen, nextFact, readSeen as factsSeen } from '../../lib/vesper/facts';
import { MODE_EVENT, isRecruiter } from '../../lib/mode';
import { THEME_EVENT, isLight } from '../../lib/theme';
import {
  CASE_HOVER,
  FAST_SCROLL_BEAT,
  KONAMI_BEAT,
  POKES,
  READ_ALL_BEAT,
  SELECT_BEAT,
  SKILL_DOMAIN_BEATS,
  CONTACT_GUIDE,
  moodBeat,
  type Season,
  EXCUSES,
  FREED_BEAT,
  GO_HOME_BEAT,
  IDLE_BEAT,
  RESUME_BEAT,
  SCROLL_BEAT,
  SECTIONS,
  TOGGLE_BEAT,
  arrivalBeat,
  pick,
  sectionBeats,
  type Beat,
  type Pointer,
  type SectionKey,
} from '../../lib/vesper/lines';

export const LURK_MS = 150_000;
/**
 * Light mode (docs/PHASE-7.md §1, open question for the owner): now and then the lid lifts a crack and his red
 * eyes look out for a second. One switch: false = he stays shut in.
 */
export const CRACK_PEEKS = true;
const CRACK_EVERY_MS: [number, number] = [25_000, 50_000];
export const BLINDED_BEAT: Beat = { text: 'too bright. going under.', expr: 'angry', pose: 'shield' };
export const SAFE_BEAT: Beat = { text: '…is it safe?', expr: 'sus', then: 'idle' };
/** Played his game, then switched to recruiter view (owner, Phase 7). */
export const BETRAYAL_BEATS: readonly Beat[] = [
  { text: "wait. you played my whole game… and now you're a recruiter?", expr: 'surprised', pose: 'idle' },
  { text: "betrayal. this isn't fair. i'm going to my tomb.", expr: 'angry', pose: 'block' },
];
/** The hero's photo fades in by ~2.1s (entrances.css `boot`); he climbs out once it's fully there. */
const EMERGE_AFTER_MS = 2100;
/** He reads one headline while lurking, once per visit, after this much lurk time. */
const NEWS_AT_MS = 45_000;
const GAP_MS = 6000;
const QUIET_MS = 1500;
const IDLE_MS = 30_000;
/**
 * Phase 7 (owner): fun facts ONLY once the visitor has reached the very bottom (contact) and is just sitting
 * there: no input for STARE_MS. Then one every FACT_EVERY while they stay. Never while they're reading.
 */
const STARE_MS = 5000;
const FACT_EVERY: [number, number] = [14_000, 20_000];
const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 160;

const K = {
  pref: 'aat_lurk', // local: 'off' = never lurk
  elapsed: 'aat_lurk_ms', // session: lurk time used this visit
  done: 'aat_lurk_done', // session: he already left / was sent home this visit
  said: 'aat_said', // session: lines already said this visit (keys)
  arrived: 'aat_arrived', // session: greeted already
} as const;

type Job = { key: string; run: (signal: AbortSignal) => Promise<boolean | void>; lurkOnly: boolean };

const html = document.documentElement;
const paused = () => document.hidden || html.classList.contains('intro-on') || html.classList.contains('intro-pending');

/** What he says while pointing, when an answer takes the visitor somewhere. */
const GUIDE: Record<Target, Pointer> = {
  work: SECTIONS.work.pool[0]!,
  certs: SECTIONS.certs.pool[0]!,
  resume: RESUME_BEAT,
  contact: CONTACT_GUIDE,
  about: SECTIONS.hero.fixed![0]!,
  thm: SECTIONS.thm.pool[0]!,
  skills: SECTIONS.skills.pool[0]!,
  experience: SECTIONS.experience.pool[0]!,
  education: SECTIONS.education.pool[1]!,
  offduty: SECTIONS.offduty.pool[0]!,
};

const inView = (el: Element, pad = 30) => {
  const r = el.getBoundingClientRect();
  return r.bottom > pad && r.top < innerHeight - pad && r.width > 0;
};

export class Director {
  private local = safeStorage('local');
  private session = safeStorage('session');
  /** Out of the tomb, lurking. */
  active = false;
  /** Chat open: he's home helping, lurking resumes when it closes. */
  private suspended = false;
  private queue: Job[] = [];
  private busy = false;
  private job: AbortController | null = null;
  private lastEnd = -Infinity;
  private lastStart = -Infinity;
  private pumpTimer = 0;
  private elapsed: number;
  private said: Set<string>;
  private pending = new Set<string>();
  private lastInput = performance.now();
  private leaving = false;
  private watching = false;
  private nextDrift = 4000;
  private pokes = 0;
  private seen = new Set<string>();
  private spoke = false;
  private nextFactAt = 0;
  /** Light mode: under the tomb's lid. He never comes out while it's on. */
  sealed = isLight();
  private themeGen = 0;
  private crackTimer = 0;
  /** Called when lurking stops or starts, so the tomb can update its switch. */
  onChange: (() => void) | null = null;

  constructor(
    readonly body: Body,
    private ctx: { name: string | null; returning: boolean },
  ) {
    this.elapsed = Number(this.get(this.session, K.elapsed)) || 0;
    body.onSpeak = () => {
      if (!this.spoke) this.lastStart = performance.now();
      this.spoke = true;
    };
    try {
      this.said = new Set(JSON.parse(this.get(this.session, K.said) ?? '[]') as string[]);
    } catch {
      this.said = new Set();
    }

    // Visible-time clock: the lurk budget, the idle line and the leaving.
    setInterval(() => this.tick(), 1000);
    const input = () => (this.lastInput = performance.now());
    for (const ev of ['pointermove', 'keydown', 'scroll', 'pointerdown'] as const) addEventListener(ev, input, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.kick(300);
    });
    // debounced: pinch-zooming fires resize many times a second
    let resizeTimer = 0;
    addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!this.busy) this.body.relayout();
      }, 160);
    });
    document.addEventListener(THEME_EVENT, (e) => {
      const light = !!(e as CustomEvent<{ light: boolean }>).detail?.light;
      if (light) void this.toLight();
      else void this.toDark();
    });
    // recruiter view on: he behaves (goes home); off: back out if he still has lurk time
    document.addEventListener(MODE_EVENT, (e) => {
      const on = (e as CustomEvent<{ on: boolean }>).detail?.on;
      const played = this.get(this.local, 'aat_played') === '1' && !this.said.has('betrayed');
      if (on && played && !this.sealed && !this.body.reduced) {
        // they played his game as a visitor, then turned recruiter: he takes it personally, then goes home
        const wasOut = this.active;
        this.active = false;
        this.queue = [];
        this.job?.abort();
        this.onChange?.();
        this.markSaid('betrayed');
        void (async () => {
          for (const b of BETRAYAL_BEATS) await this.body.say(b, { hold: true }).catch(() => {});
          this.body.hush();
          if (!this.active) {
            if (wasOut) await this.goHome();
            else this.body.keeper?.pose('peek');
          }
        })();
      } else if (on && this.active) {
        this.active = false;
        this.queue = [];
        this.job?.abort();
        this.onChange?.();
        void (async () => {
          await this.body.say({ text: "oh. a recruiter. i'll behave.", expr: 'surprised', pose: 'hide' }, { hold: true }).catch(() => {});
          if (!this.active) await this.goHome();
        })();
      } else if (!on && !this.active && this.canLurk && !this.suspended) {
        this.active = true;
        this.watch();
        this.onChange?.();
        this.comeOut();
      }
    });
  }

  /* ---------- storage ---------- */

  private get(s: ReturnType<typeof safeStorage>, k: string): string | null {
    try {
      return s?.getItem(k) ?? null;
    } catch {
      return null;
    }
  }
  private set(s: ReturnType<typeof safeStorage>, k: string, v: string | null): void {
    try {
      if (v === null) s?.removeItem(k);
      else s?.setItem(k, v);
    } catch {
      /* fine: he forgets */
    }
  }
  private markSaid(key: string): void {
    this.said.add(key);
    this.set(this.session, K.said, JSON.stringify([...this.said]));
  }

  /** Lurking is allowed at all: motion is fine and the visitor hasn't switched it off. */
  get enabled(): boolean {
    return !this.body.reduced && this.get(this.local, K.pref) !== 'off';
  }

  get canLurk(): boolean {
    return this.enabled && !this.sealed && !isRecruiter() && this.get(this.session, K.done) !== '1' && this.elapsed < LURK_MS;
  }

  /* ---------- start / stop ---------- */

  /** Page start: out he comes, or he stays home. */
  begin(): void {
    const k = this.body.keeper;
    if (this.sealed) {
      this.body.toHome();
      k?.pose('duck');
      this.body.seal(true);
      this.lid('shut');
      this.scheduleCrack();
      return;
    }
    if (!this.canLurk) {
      this.body.toHome();
      k?.pose('peek');
      return;
    }
    this.active = true;
    const photo = document.querySelector<HTMLElement>('section.hero .idcard');
    const pr = photo?.getBoundingClientRect();
    if (photo && pr && pr.bottom > 60 && pr.top < innerHeight - 60 && !this.body.reduced) {
      // owner, Phase 7: on the homepage he climbs out of the photo, then flies off to lurk. The hero's own
      // entrance fades the photo in first (~1.4s), so he waits, out of sight, until it's there.
      k?.pose('away');
      setTimeout(() => {
        if (!this.active) return;
        this.body.emergeFrom(photo);
        setTimeout(() => {
          this.body.endEmerge();
          if (this.active && !this.busy) this.body.toLurk(null, 0.35);
        }, 1300);
      }, EMERGE_AFTER_MS);
    } else {
      // first placement is instant; then he slides in from off-screen (the `away` pose)
      k?.pose('away');
      this.body.host.classList.add('v-instant');
      this.body.toLurk(null, 0.35);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          this.body.host.classList.remove('v-instant');
          k?.pose('idle');
        }),
      );
    }
    this.watch();
    if (this.get(this.session, K.arrived) !== '1') {
      this.enqueue({
        key: 'arrival',
        lurkOnly: true,
        run: async (signal) => {
          await sleep(EMERGE_AFTER_MS + 1900, signal);
          await this.body.say(arrivalBeat(this.ctx.name, this.ctx.returning), { hold: true, signal });
          this.set(this.session, K.arrived, '1');
          // one more for the hour or the season (the browser's own clock; extras.ts set the season)
          const season = (document.documentElement.dataset.season as Season | undefined) ?? null;
          const mood = moodBeat(new Date().getHours(), season);
          if (mood) await this.body.say(mood, { hold: true, signal });
        },
      });
    }
    this.onChange?.();
    this.kick(0);
  }

  /** Visitor switched lurking back on (tomb switch / "lurk on"): a fresh 2.5 minutes. */
  enable(): void {
    this.set(this.local, K.pref, null);
    this.set(this.session, K.done, null);
    this.elapsed = 0;
    this.set(this.session, K.elapsed, '0');
    if (this.active || this.body.reduced || this.sealed) return this.onChange?.();
    this.active = true;
    this.leaving = false;
    this.watch();
    this.onChange?.();
    this.enqueue({ key: 'freed', lurkOnly: true, run: async (signal) => void (await this.body.say(FREED_BEAT, { hold: true, signal })) });
    if (!this.suspended) this.comeOut();
  }

  /** Switched off for good. */
  disable(): void {
    this.set(this.local, K.pref, 'off');
    this.sendHome();
  }

  /** Back in the tomb for the rest of this visit. */
  sendHome(): void {
    this.set(this.session, K.done, '1');
    if (!this.active) return this.onChange?.();
    this.active = false;
    this.queue = [];
    this.job?.abort();
    this.onChange?.();
    if (!this.suspended) void this.goHome();
  }

  private comeOut(): void {
    const k = this.body.keeper;
    this.body.hush();
    k?.pose('idle');
    this.body.toLurk(null, 0.35);
    this.kick(1600);
  }

  async goHome(signal?: AbortSignal): Promise<void> {
    const k = this.body.keeper;
    this.body.hush();
    k?.pointAt(null);
    k?.setExpr('idle');
    if (this.body.place !== 'home') {
      k?.pose('idle');
      this.body.toHome();
      await this.body.settle(signal).catch(() => {});
      // sinks behind the stone, fingers last, then peeks back out
      k?.pose('duck');
      await sleep(this.body.reduced ? 0 : 900).catch(() => {});
    }
    k?.pose(this.sealed ? 'duck' : 'peek');
  }

  /* ---------- light mode: the tomb (docs/PHASE-7.md §1) ---------- */

  private lid(state: 'open' | 'shut' | 'crack'): void {
    const t = document.querySelector<HTMLElement>('.v-tomb');
    if (t) t.dataset.lid = state;
  }

  /** Light switched on: eyes flash, he shields his face, ducks into the tomb and the lid slides shut. */
  private async toLight(): Promise<void> {
    const my = ++this.themeGen;
    this.sealed = true;
    this.active = false;
    this.queue = [];
    this.job?.abort();
    this.onChange?.();
    const k = this.body.keeper;
    const live = () => my === this.themeGen;
    if (this.body.reduced) {
      // reduced motion: he simply vanishes
      this.body.hush();
      this.body.toHome();
      k?.pose('duck');
      this.body.seal(true);
      this.lid('shut');
      return;
    }
    try {
      this.body.hush();
      k?.pointAt(null);
      k?.setExpr('surprised');
      k?.eyes('flash');
      await sleep(380);
      if (!live()) return;
      k?.eyes('normal');
      // chat open: he's home already and the line would sit on top of the panel, so he just goes
      if (this.suspended) {
        k?.pose('shield');
        k?.setExpr('angry');
        await sleep(700);
      } else {
        await this.body.say(BLINDED_BEAT, { hold: false });
        await sleep(900);
      }
      if (!live()) return;
      this.body.hush();
      if (this.body.place !== 'home') {
        k?.pose('shield');
        this.body.toHome();
        await this.body.settle();
        if (!live()) return;
      }
      k?.pose('duck');
      await sleep(450);
      if (!live()) return;
      this.body.seal(true);
      this.lid('shut');
      this.scheduleCrack();
    } catch {
      /* switched back mid-way: toDark takes over */
    }
  }

  /** Dark again: the lid shifts, his eyes check left and right, he rises halfway, looks again, comes out. */
  private async toDark(): Promise<void> {
    const my = ++this.themeGen;
    clearTimeout(this.crackTimer);
    this.sealed = false;
    const k = this.body.keeper;
    const live = () => my === this.themeGen;
    const done = () => {
      this.onChange?.();
      if (this.canLurk && !this.suspended) {
        this.active = true;
        this.leaving = false;
        this.watch();
        this.onChange?.();
        this.comeOut();
      } else if (!this.suspended) k?.pose('peek');
    };
    if (this.body.reduced) {
      // reduced motion: he simply appears
      this.lid('open');
      this.body.seal(false);
      k?.pose(this.suspended ? 'idle' : 'peek');
      return done();
    }
    try {
      this.lid('crack'); // the lid moves a few pixels, then stops
      await sleep(700);
      if (!live()) return;
      await sleep(1500); // his eyes in the gap, looking left and right
      if (!live()) return;
      this.lid('open');
      this.body.toHome();
      this.body.seal(false);
      k?.setExpr('vigilant'); // halfway up, scanning again
      k?.pose('peek');
      await sleep(1500);
      if (!live()) return;
      k?.pose('idle');
      k?.setExpr('sus');
      if (!this.suspended) await this.body.say(SAFE_BEAT, { hold: true });
      if (!live()) return;
      this.body.hush();
      k?.setExpr('idle');
      done();
    } catch {
      /* switched again mid-way */
    }
  }

  /** In light mode, now and then: the lid lifts a crack and his eyes look out for a moment. */
  private scheduleCrack(): void {
    clearTimeout(this.crackTimer);
    if (!CRACK_PEEKS || this.body.reduced || !this.sealed) return;
    const [lo, hi] = CRACK_EVERY_MS;
    this.crackTimer = window.setTimeout(() => {
      if (!this.sealed) return;
      if (document.hidden || this.suspended) return this.scheduleCrack();
      this.lid('crack');
      window.setTimeout(() => {
        if (this.sealed) this.lid('shut');
        this.scheduleCrack();
      }, 1800);
    }, lo + Math.random() * (hi - lo));
  }

  /* ---------- chat open / closed ---------- */

  /** The tomb opened: abandon whatever he's doing and come home to help. */
  async suspend(): Promise<void> {
    this.suspended = true;
    this.job?.abort();
    this.body.hush();
    if (this.body.place !== 'home') {
      this.body.keeper?.pose('idle');
      this.body.toHome();
      await this.body.settle().catch(() => {});
    }
  }

  resume(): void {
    this.suspended = false;
    if (this.sealed) return void this.body.keeper?.pose('duck');
    if (this.active && !this.busy) this.comeOut();
    else if (!this.busy) this.body.keeper?.pose('peek');
  }

  /**
   * An answer that goes somewhere: scroll there, come out, point, say the line, then carry on lurking or go
   * back home. Under reduced motion it only scrolls.
   */
  guide(t: Target): void {
    const spec = TARGETS[t];
    const section = document.querySelector(spec.scroll);
    if (!section) return;
    section.scrollIntoView({ behavior: this.body.reduced ? 'auto' : 'smooth', block: 'start' });
    // reduced motion, or light mode (he stays in the tomb): it only scrolls
    if (this.body.reduced || this.sealed) return;
    this.queue = this.queue.filter((j) => j.key !== 'guide');
    this.job?.abort();
    this.enqueue(
      {
        key: 'guide',
        lurkOnly: false,
        run: async (signal) => {
          await sleep(900, signal);
          const target = document.querySelector(spec.at);
          if (!target) return;
          this.body.keeper?.pose('idle');
          this.body.toLurk(target);
          await this.body.settle(signal);
          await this.point(GUIDE[t], target, signal);
          if (!this.active) await this.goHome(signal);
        },
      },
      true,
    );
  }

  /* ---------- the queue ---------- */

  private enqueue(job: Job, first = false): void {
    if (this.queue.some((j) => j.key === job.key)) return;
    if (first) this.queue.unshift(job);
    else this.queue.push(job);
    this.kick(0);
  }

  private kick(ms: number): void {
    clearTimeout(this.pumpTimer);
    this.pumpTimer = window.setTimeout(() => void this.pump(), ms);
  }

  private async pump(): Promise<void> {
    if (this.busy || this.suspended) return;
    if (paused()) return this.kick(1000);
    const next = this.queue[0];
    if (!next) return;
    if (next.lurkOnly && !this.active) {
      this.queue.shift();
      return this.kick(0);
    }
    // at most one line every 6s (start to start), with a breath of quiet after each
    const now = performance.now();
    const wait = next.key === 'guide' || next.key === 'leave' || next.key === 'poke' ? 0 : Math.max(this.lastStart + GAP_MS - now, this.lastEnd + QUIET_MS - now);
    if (wait > 0) return this.kick(wait);

    this.queue.shift();
    this.busy = true;
    this.job = new AbortController();
    let ok = false;
    this.spoke = false;
    try {
      ok = (await next.run(this.job.signal)) !== false;
    } catch {
      /* aborted or the element vanished: skip */
    } finally {
      this.busy = false;
      this.job = null;
      // Only a line actually said starts the 6s gap; skipped (stale) ones don't.
      if (this.spoke) this.lastEnd = performance.now();
      if (!this.suspended) {
        if (this.active) this.body.rest();
        else if (this.body.place === 'home' && !this.sealed) this.body.keeper?.pose('peek');
      }
      if (!ok) this.pending.delete(next.key);
      this.kick(this.spoke ? 400 : 0);
    }
  }

  /** Point at `target` and say `beat`, re-aiming as the page scrolls. */
  /**
   * Point at `target` and say `beat`, re-aiming as the page scrolls. If they scroll it out of view he stops
   * mid-line (no talking about Security+ while they're reading about cricket), and the next section can
   * have its say after a short breath instead of the full 6s gap.
   */
  private async point(beat: Beat, target: Element, signal: AbortSignal): Promise<void> {
    const k = this.body.keeper;
    const local = new AbortController();
    const stop = () => local.abort();
    signal.addEventListener('abort', stop, { once: true });
    const onScroll = () => {
      if (!inView(target, 40)) {
        this.lastStart = performance.now() - GAP_MS; // cut short: don't hold up what comes next
        local.abort();
      } else k?.pointAt(target);
    };
    addEventListener('scroll', onScroll, { passive: true });
    try {
      await this.body.say(beat, { target, hold: true, signal: local.signal });
    } finally {
      removeEventListener('scroll', onScroll);
      signal.removeEventListener('abort', stop);
    }
  }

  /** Wait for the flight to land, giving up the moment `target` leaves the screen. */
  private async arrive(target: Element, signal: AbortSignal): Promise<boolean> {
    const done = performance.now() + (this.body.reduced ? 0 : 2400);
    await sleep(150, signal);
    while (performance.now() < done) {
      if (!inView(target, 20)) return false;
      if (!this.body.flying()) break;
      await sleep(120, signal);
    }
    return inView(target, 20);
  }

  /* ---------- what he reacts to ---------- */

  private watch(): void {
    if (this.watching) return;
    this.watching = true;
    this.watchSections();
    this.watchExtras();
  }

  private watchSections(): void {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || !this.active) continue;
          const key = (e.target as HTMLElement).dataset.vesperKey as SectionKey;
          if (key) {
            this.seen.add(key);
            this.sectionInView(key, e.target);
          }
        }
      },
      { threshold: 0.25 },
    );
    for (const [key, s] of Object.entries(SECTIONS)) {
      const el = document.querySelector<HTMLElement>(s.el);
      if (!el) continue;
      el.dataset.vesperKey = key;
      io.observe(el);
    }
  }

  private sectionInView(key: SectionKey, section: Element): void {
    const beats = sectionBeats(key);
    beats.forEach((beat, i) => {
      const id = `${key}:${i}`;
      if (this.said.has(id) || this.pending.has(id)) return;
      this.pending.add(id);
      this.enqueue({
        key: id,
        lurkOnly: true,
        run: async (signal) => {
          const target = document.querySelector(beat.at);
          if (!target || !inView(section, 80)) return false;
          // Point only after the scroll reveal has brought it in (Reveal.astro's .rv → .in), never touching it.
          if (!(await revealed(target, signal))) return false;
          if (!inView(target, 60)) return false;
          this.body.keeper?.pose('idle');
          this.body.toLurk(target);
          if (!(await this.arrive(target, signal))) return false;
          await this.point(beat, target, signal);
          this.markSaid(id);
        },
      });
    });
  }

  private watchExtras(): void {
    const resume = document.querySelector('.site-header .resume');
    const onResume = () => {
      if (!this.active || this.said.has('resume')) return;
      this.enqueue(
        {
          key: 'resume',
          lurkOnly: true,
          run: async (signal) => {
            const t = document.querySelector(RESUME_BEAT.at);
            if (!t || !inView(t, 0)) return false;
            this.body.toLurk(t);
            await this.body.settle(signal);
            await this.point(RESUME_BEAT, t, signal);
            this.markSaid('resume');
          },
        },
        true,
      );
    };
    resume?.addEventListener('pointerenter', onResume);
    resume?.addEventListener('focus', onResume);

    this.watchReactions();

    const onScroll = () => {
      if (!this.active || this.said.has('scroll')) return;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max > 800 && scrollY / max > 0.5) {
        removeEventListener('scroll', onScroll);
        this.enqueue({ key: 'scroll', lurkOnly: true, run: (signal) => this.plain('scroll', SCROLL_BEAT, signal) });
      }
    };
    addEventListener('scroll', onScroll, { passive: true });
  }

  /** One-off line, once per visit, while lurking. */
  private once(key: string, beat: Beat, first = false): void {
    if (!this.active || this.said.has(key)) return;
    this.enqueue({ key, lurkOnly: true, run: (signal) => this.plain(key, beat, signal) }, first);
  }

  /** Things he notices you doing (all from events the browser fires; nothing is stored or sent). */
  private watchReactions(): void {
    // hovering a case row for a moment: he leans toward it
    document.querySelectorAll<HTMLElement>('#work [data-case]').forEach((row) => {
      let t = 0;
      const id = row.dataset.case ?? '';
      const beat = CASE_HOVER[id];
      if (!beat) return;
      row.addEventListener('pointerenter', () => {
        t = window.setTimeout(() => {
          const key = `hover:${id}`;
          if (!this.active || this.said.has(key)) return;
          this.enqueue(
            {
              key,
              lurkOnly: true,
              run: async (signal) => {
                if (!row.matches(':hover')) return false;
                this.body.toLurk(row);
                if (!(await this.arrive(row, signal))) return false;
                await this.point(beat, row, signal);
                this.markSaid(key);
              },
            },
            true,
          );
        }, 700);
      });
      row.addEventListener('pointerleave', () => clearTimeout(t));
    });

    // selecting a good chunk of text on the page
    let selT = 0;
    document.addEventListener('selectionchange', () => {
      clearTimeout(selT);
      selT = window.setTimeout(() => {
        try {
          const sel = document.getSelection();
          const node = sel?.anchorNode?.parentElement;
          if (!sel || String(sel).trim().length < 25 || !node?.closest('main')) return;
          this.once('select', SELECT_BEAT, true);
        } catch {
          /* fine */
        }
      }, 700);
    });

    // scrolling really fast, by hand (not a nav link or his own guiding)
    let lastY = scrollY;
    let lastT = performance.now();
    let fast = 0;
    let hand = 0;
    const byHand = () => (hand = performance.now());
    for (const ev of ['wheel', 'touchmove', 'keydown'] as const) addEventListener(ev, byHand, { passive: true });
    addEventListener(
      'scroll',
      () => {
        const now = performance.now();
        const v = Math.abs(scrollY - lastY) / Math.max(1, now - lastT);
        lastY = scrollY;
        lastT = now;
        // reached the bottom having seen every section
        if (innerHeight + scrollY >= document.documentElement.scrollHeight - 8 && this.seen.size >= Object.keys(SECTIONS).length) {
          this.once('readall', READ_ALL_BEAT);
        }
        if (now - hand > 300) return;
        fast = v > 5 ? fast + 1 : 0;
        if (fast >= 4) this.once('fast', FAST_SCROLL_BEAT, true);
      },
      { passive: true },
    );

    document.addEventListener('vesper:konami', () => this.once('konami', KONAMI_BEAT, true));

    // picking a skills domain (Phase 6): his face for it, and the first time per domain a line pointing at it
    document.addEventListener('vesper:skills', (e) => {
      const d = (e as CustomEvent<{ domain?: string }>).detail?.domain;
      if (d !== 'off' && d !== 'def' && d !== 'cloud' && d !== 'fs') return;
      const beat = SKILL_DOMAIN_BEATS[d];
      const key = `skills:${d}`;
      if (!this.active || this.said.has(key)) {
        // not lurking (or said it already): just the face, if he's visible and not mid-sentence
        const k = this.body.keeper;
        if (!k || k.el.hasAttribute('data-talking')) return;
        k.setExpr(beat.expr);
        setTimeout(() => {
          if (!k.el.hasAttribute('data-talking')) k.setExpr('idle');
        }, 1800);
        return;
      }
      this.enqueue(
        {
          key,
          lurkOnly: true,
          run: async (signal) => {
            const target = document.querySelector(beat.at);
            // stale: they've moved on to another domain or scrolled away
            if (!target || target.closest('[hidden]') || !inView(target, 40)) return false;
            this.body.toLurk(target);
            if (!(await this.arrive(target, signal))) return false;
            await this.point(beat, target, signal);
            this.markSaid(key);
          },
        },
        true,
      );
    });
    // Phase 7: a held hover on a skill chip or blip (skills.ts): he explains it, once per skill, if the cursor stays
    document.addEventListener('vesper:explain', (e) => {
      const d = (e as CustomEvent<{ id: string; name: string; what: string; el: Element; full?: boolean }>).detail;
      if (!d?.what || !d.el) return;
      const key = `explain:${d.id}`;
      if (!this.active || this.said.has(key)) return;
      // only the latest one waits: they've moved on from the others
      this.queue = this.queue.filter((j) => !j.key.startsWith('explain:'));
      // skills: "nmap: network scanner…"; certs and badges carry a whole sentence already
      const beat: Beat = { text: d.full ? d.what : `${d.name.toLowerCase()}: ${d.what}`, expr: d.full ? 'impressed' : 'idle' };
      this.enqueue(
        {
          key,
          lurkOnly: true,
          run: async (signal) => {
            if (!d.el.isConnected || !d.el.matches(':hover')) return false;
            this.body.toLurk(d.el);
            if (!(await this.arrive(d.el, signal))) return false;
            if (!d.el.matches(':hover')) return false;
            await this.point(beat, d.el, signal);
            this.markSaid(key);
          },
        },
        true,
      );
    });
    // Phase 7: the same for certifications and TryHackMe badges (`data-explain` in the markup, src/data/explain.ts)
    document.querySelectorAll<HTMLElement>('[data-explain]').forEach((item) => {
      let t = 0;
      item.addEventListener('pointerenter', () => {
        clearTimeout(t);
        t = window.setTimeout(() => {
          const what = item.dataset.explain;
          if (!what) return;
          document.dispatchEvent(
            new CustomEvent('vesper:explain', {
              detail: { id: item.dataset.explainId ?? what, name: item.dataset.explainName ?? '', what, el: item, full: true },
            }),
          );
        }, 700);
      });
      item.addEventListener('pointerleave', () => clearTimeout(t));
    });
    // a secret found: a quick laugh, if he isn't mid-sentence
    document.addEventListener('vesper:secret', () => {
      const k = this.body.keeper;
      if (!k || k.el.hasAttribute('data-talking')) return;
      k.setExpr('laugh');
      setTimeout(() => {
        if (!k.el.hasAttribute('data-talking')) k.setExpr('idle');
      }, 1400);
    });
  }

  private async plain(key: string, beat: Beat, signal: AbortSignal): Promise<void> {
    await this.body.say(beat, { hold: true, signal });
    this.markSaid(key);
  }

  private tick(): void {
    this.bottomFacts();
    if (!this.active || paused()) return;
    this.elapsed += 1000;
    if (this.elapsed % 5000 === 0) this.set(this.session, K.elapsed, String(this.elapsed));

    if (this.elapsed >= LURK_MS && !this.leaving) return this.leave();

    if (!this.said.has('idle') && performance.now() - this.lastInput > IDLE_MS && !this.busy) {
      this.enqueue({ key: 'idle', lurkOnly: true, run: (signal) => this.plain('idle', IDLE_BEAT, signal) });
    }
    // Phase 7: once per visit he pulls out today's paper and reads a headline aloud
    if (this.elapsed >= NEWS_AT_MS && !this.said.has('news') && !this.busy && this.queue.length === 0) {
      this.markSaid('news');
      void loadNews().then((items) => {
        const n = items[0];
        if (!n || !this.active) return;
        this.enqueue({
          key: 'news',
          lurkOnly: true,
          run: async (signal) => {
            this.body.keeper?.pose('read');
            await sleep(1100, signal); // lantern down, scythe tucked, paper out
            await this.body.say({ text: 'extra, extra.', expr: 'reading', pose: 'read' }, { signal });
            await sleep(400, signal);
            await this.body.say({ text: n.title, expr: 'reading', pose: 'read' }, { hold: true, signal });
            await this.body.say({ text: `that's ${n.source}, ${ago(n.date, Date.now())}. ask me for the rest in the tomb.`, expr: 'smirk', pose: 'read' }, { hold: true, signal });
          },
        });
      });
    }
    // wander every 5–9s when nothing's going on
    if (!this.busy && !this.suspended && this.queue.length === 0 && this.elapsed >= this.nextDrift) {
      this.nextDrift = this.elapsed + 5000 + Math.round(Math.random() * 4) * 1000;
      this.body.drift();
    }
  }

  /**
   * Fun facts at the bottom of the page (owner, Phase 7). Lurking or already home in his tomb (he talks from
   * there), but never in light mode (he's hiding), recruiter view, or if the visitor switched him off. If they
   * scroll back up mid-fact he stops.
   */
  private bottomFacts(): void {
    if (paused() || this.busy || this.suspended || this.queue.length || this.sealed || isRecruiter()) return;
    if (this.get(this.local, K.pref) === 'off') return;
    const now = performance.now();
    if (!atBottom()) {
      this.nextFactAt = 0;
      return;
    }
    if (now - this.lastInput < STARE_MS || now < this.nextFactAt) return;
    const [lo, hi] = FACT_EVERY;
    this.nextFactAt = now + lo + Math.random() * (hi - lo);
    const f = nextFact(factsSeen(this.session));
    if (!f) return;
    this.enqueue({
      key: `fact:${f.id}`,
      lurkOnly: false,
      run: async (signal) => {
        if (!atBottom()) return false;
        const local = new AbortController();
        const stop = () => local.abort();
        const away = () => {
          if (!atBottom()) local.abort();
        };
        signal.addEventListener('abort', stop, { once: true });
        addEventListener('scroll', away, { passive: true });
        try {
          await this.body.say({ text: `fun fact: ${f.text}`, expr: 'dreamy', then: 'smirk' }, { hold: true, signal: local.signal });
          markFactSeen(this.session, f.id);
        } finally {
          removeEventListener('scroll', away);
          signal.removeEventListener('abort', stop);
        }
      },
    });
  }

  private leave(): void {
    this.leaving = true;
    this.queue = [];
    this.enqueue({
      key: 'leave',
      lurkOnly: true,
      run: async (signal) => {
        this.body.toLurk(null, 0.5);
        await this.body.settle(signal);
        await this.body.say(pick(EXCUSES), { hold: true, signal });
        this.body.keeper?.pose('idle');
        await this.body.say(TOGGLE_BEAT, { hold: true, signal });
        this.active = false;
        this.set(this.session, K.done, '1');
        this.set(this.session, K.elapsed, String(LURK_MS));
        this.onChange?.();
        await this.goHome(signal);
      },
    });
  }

  /** Clicked while lurking: escalating annoyance, and on the fifth poke he moves away. */
  poke(): void {
    if (!this.active || this.suspended) return;
    this.pokes = Math.min(this.pokes + 1, POKES.length);
    const beat = POKES[this.pokes - 1]!;
    this.queue = this.queue.filter((j) => j.key !== 'poke');
    this.job?.abort();
    this.enqueue(
      {
        key: 'poke',
        lurkOnly: true,
        run: async (signal) => {
          await this.body.say(beat, { signal });
          await sleep(1300, signal);
          if (this.pokes >= POKES.length) {
            this.pokes = 0;
            found('poke');
            this.body.hush();
            this.body.flee();
            await this.body.settle(signal);
          }
        },
      },
      true,
    );
  }

  /** The "go home" line, said from wherever he is. */
  async sayGoodbye(): Promise<void> {
    await this.body.say(GO_HOME_BEAT, { hold: true }).catch(() => {});
  }
}

/** True once `el` (or the reveal item it sits in) has been revealed, plus the ~1s the fade-up takes (Phase 7: slower). */
async function revealed(el: Element, signal: AbortSignal): Promise<boolean> {
  const item = el.closest('.rv');
  if (!item) return true;
  for (let i = 0; i < 32; i++) {
    if (item.classList.contains('in')) {
      await sleep(1300, signal);
      return true;
    }
    await sleep(250, signal);
  }
  return false;
}
