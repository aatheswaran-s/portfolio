/**
 * Drives the intro's timing. Every pause goes through `wait()`, so one place handles fast-forward (×4),
 * reduced motion (no typing animation) and abort (skip intro).
 */

export class Aborted extends Error {
  constructor() {
    super('intro aborted');
    this.name = 'Aborted';
  }
}

export const isAborted = (e: unknown): e is Aborted => e instanceof Aborted;

export interface TypeOptions {
  /** ms per character, picked at random between min and max. */
  min?: number;
  max?: number;
  /** Type this many characters, pause briefly, then append the rest at once (tab completion). */
  tabAt?: number;
}

export interface TextTarget {
  textContent: string | null;
}

export class Sequencer {
  speed = 1;
  /** Bumped whenever the visitor answers something, so a line's reading pause never makes them wait. */
  acts = 0;
  readonly reduced: boolean;
  private ac = new AbortController();
  private random: () => number;

  constructor(opts: { reduced?: boolean; random?: () => number } = {}) {
    this.reduced = !!opts.reduced;
    this.random = opts.random ?? Math.random;
  }

  get signal(): AbortSignal {
    return this.ac.signal;
  }

  get aborted(): boolean {
    return this.ac.signal.aborted;
  }

  abort(): void {
    this.ac.abort();
  }

  /** The visitor clicked, picked or typed something. */
  userActed(): void {
    this.acts++;
  }

  fastForward(): void {
    this.speed = 4;
  }

  /** Throws `Aborted` if the intro was skipped. */
  check(): void {
    if (this.aborted) throw new Aborted();
  }

  /** Scaled pause. Rejects with `Aborted` on skip. */
  wait(ms: number): Promise<void> {
    return this.sleep(ms / this.speed);
  }

  /** Real-time pause, ignores fast-forward (used by the reflex test). */
  sleep(ms: number): Promise<void> {
    if (this.aborted) return Promise.reject(new Aborted());
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(t);
        reject(new Aborted());
      };
      const t = setTimeout(() => {
        this.signal.removeEventListener('abort', onAbort);
        resolve();
      }, Math.max(0, ms));
      this.signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  /** Type `text` into `el`. Instant under reduced motion. */
  async type(el: TextTarget, text: string, opts: TypeOptions = {}): Promise<void> {
    this.check();
    if (this.reduced) {
      el.textContent = text;
      return;
    }
    const min = opts.min ?? 14;
    const max = opts.max ?? 40;
    const stop = opts.tabAt !== undefined && opts.tabAt > 0 && opts.tabAt < text.length ? opts.tabAt : text.length;
    el.textContent = '';
    for (let i = 0; i < stop; i++) {
      el.textContent = text.slice(0, i + 1);
      await this.wait(min + this.random() * (max - min));
    }
    if (stop < text.length) {
      await this.wait(140); // the little hesitation before hitting tab
      el.textContent = text;
    }
  }

  /**
   * How long to leave a keeper line up so it can be read (owner, Phase 8: the intro felt too fast to follow).
   * ~40ms a character on top of a short beat, capped so a long line never stalls the scene.
   */
  readTime(text: string): number {
    return Math.min(3500, 700 + text.length * 40);
  }
}
