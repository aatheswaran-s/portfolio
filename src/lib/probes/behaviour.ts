/**
 * Act 2 classifiers. These read only what happened on our own page (clicks, typing, focus) and keep it in
 * memory. Nothing here is stored or sent.
 */

export interface TypingSpeed {
  /** "1.4" */
  seconds: string;
  /** Only for 5+ characters; anything shorter is too noisy to call a speed. */
  wpm: number | null;
}

/**
 * Speed of typing the name: from the first keystroke to the last edit. Standard WPM (5 chars = 1 word).
 */
export function typingSpeed(chars: number, ms: number | null): TypingSpeed | null {
  if (!Number.isInteger(chars) || chars < 1 || ms === null || !Number.isFinite(ms) || ms < 0) return null;
  const seconds = (Math.max(ms, 100) / 1000).toFixed(1);
  const wpm = chars >= 5 && ms >= 200 ? Math.round(chars / 5 / (ms / 60000)) : null;
  return { seconds, wpm };
}

export interface Decision {
  ms: number;
  /** "3.412" */
  seconds: string;
  band: 'slow' | 'fast' | 'normal';
}

/** Time from the options appearing to the pick. */
export function classifyDecision(ms: number | null | undefined): Decision | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null;
  const band = ms > 5000 ? 'slow' : ms < 1200 ? 'fast' : 'normal';
  return { ms, seconds: (ms / 1000).toFixed(3), band };
}

/** Hovered "[2] recruiter" for a while, then picked [1]. Under half a second is just the cursor passing by. */
export function classifyHesitation(
  choice: 1 | 2 | null | undefined,
  recruiterHoverMs: number,
): { seconds: string } | null {
  if (choice !== 1 || !Number.isFinite(recruiterHoverMs) || recruiterHoverMs < 500) return null;
  return { seconds: (recruiterHoverMs / 1000).toFixed(1) };
}

export interface NameTypingStats {
  pasted: boolean;
  autofilled: boolean;
  backspaces: number;
  /** ms from the prompt appearing to the first keystroke/input. */
  stareMs: number | null;
  /** The tab was hidden during that wait, so it wasn't staring. */
  hiddenDuringStare: boolean;
}

export type NameTyping =
  | { kind: 'paste' }
  | { kind: 'autofill' }
  | { kind: 'backspaces'; n: number }
  | { kind: 'stare'; seconds: number };

export function classifyNameTyping(s: NameTypingStats): NameTyping | null {
  if (s.pasted) return { kind: 'paste' };
  if (s.autofilled) return { kind: 'autofill' };
  if (s.backspaces > 0) return { kind: 'backspaces', n: s.backspaces };
  if (s.stareMs !== null && s.stareMs > 5000 && !s.hiddenDuringStare) {
    return { kind: 'stare', seconds: Math.round(s.stareMs / 1000) };
  }
  return null;
}

export interface InputSample {
  inputType: string | null | undefined;
  /** Keydowns seen on the field so far (any key, including mobile "Unidentified"). */
  keydowns: number;
  prevLength: number;
  nextLength: number;
  /** `input.matches(':autofill')`, if the browser supports it. */
  matchesAutofill?: boolean;
}

/**
 * Was this input event the browser filling the field? Either the browser says so (`:autofill`), or a whole
 * value appeared without a single key press, paste or drop. Mobile autocorrect needs typing first, so it
 * never trips this.
 */
export function isAutofill(s: InputSample): boolean {
  if (s.matchesAutofill) return true;
  if (s.keydowns > 0) return false;
  const t = s.inputType ?? '';
  if (t.startsWith('insertFromPaste') || t === 'insertFromDrop' || t.startsWith('delete')) return false;
  return s.prevLength === 0 && s.nextLength >= 2;
}

/** Count backspaces the way both desktop and mobile keyboards report them. */
export function isDeletion(inputType: string | null | undefined): boolean {
  return typeof inputType === 'string' && inputType.startsWith('delete');
}

export interface TabTracker {
  readonly away: boolean;
  /** How many times the tab was hidden. */
  readonly times: number;
  /** True if the page was hidden at any point at or after `since` (a `now()` timestamp). */
  hiddenSince(since: number): boolean;
  stop(): void;
}

interface DocLike {
  visibilityState?: string;
  addEventListener(type: string, cb: () => void): void;
  removeEventListener(type: string, cb: () => void): void;
}

/**
 * Watches `visibilitychange`. Starts counting from the moment it's created. `onReturn` fires when the
 * visitor comes back, with how many times they've left so far.
 */
export function trackTabAway(
  doc: DocLike,
  now: () => number = () => performance.now(),
  onReturn?: (times: number) => void,
): TabTracker {
  let times = 0;
  let lastHidden = -Infinity;
  const onChange = () => {
    if (doc.visibilityState === 'hidden') {
      times++;
      lastHidden = now();
    } else if (doc.visibilityState === 'visible' && times > 0) {
      onReturn?.(times);
    }
  };
  doc.addEventListener('visibilitychange', onChange);
  return {
    get away() {
      return times > 0;
    },
    get times() {
      return times;
    },
    hiddenSince: (since) => lastHidden >= since,
    stop: () => doc.removeEventListener('visibilitychange', onChange),
  };
}
