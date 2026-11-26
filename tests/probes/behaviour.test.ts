import { describe, expect, it } from 'vitest';
import {
  classifyDecision,
  classifyHesitation,
  classifyNameTyping,
  isAutofill,
  isDeletion,
  trackTabAway,
  typingSpeed,
} from '../../src/lib/probes/behaviour';

describe('typingSpeed', () => {
  it('gives WPM only for names of 5+ characters', () => {
    expect(typingSpeed(7, 1400)).toEqual({ seconds: '1.4', wpm: 60 });
    expect(typingSpeed(3, 900)).toEqual({ seconds: '0.9', wpm: null });
  });

  it('refuses to call a near-instant burst a speed', () => {
    expect(typingSpeed(8, 50)?.wpm).toBeNull();
  });

  it('rejects junk', () => {
    expect(typingSpeed(0, 1000)).toBeNull();
    expect(typingSpeed(5, null)).toBeNull();
    expect(typingSpeed(5, -1)).toBeNull();
  });
});

describe('classifyDecision', () => {
  it('bands slow (>5s), fast (<1.2s) and normal', () => {
    expect(classifyDecision(6000)).toEqual({ ms: 6000, seconds: '6.000', band: 'slow' });
    expect(classifyDecision(800)?.band).toBe('fast');
    expect(classifyDecision(3412)).toEqual({ ms: 3412, seconds: '3.412', band: 'normal' });
  });

  it('rejects junk', () => {
    expect(classifyDecision(-1)).toBeNull();
    expect(classifyDecision(NaN)).toBeNull();
    expect(classifyDecision(undefined)).toBeNull();
  });
});

describe('classifyHesitation', () => {
  it('only counts hovering "recruiter" and then picking [1]', () => {
    expect(classifyHesitation(1, 1840)).toEqual({ seconds: '1.8' });
    expect(classifyHesitation(2, 1840)).toBeNull();
    expect(classifyHesitation(1, 200)).toBeNull();
    expect(classifyHesitation(null, 3000)).toBeNull();
  });
});

describe('classifyNameTyping', () => {
  const base = { pasted: false, autofilled: false, backspaces: 0, stareMs: 1000, hiddenDuringStare: false };

  it('priority: paste > autofill > backspaces > stare', () => {
    expect(classifyNameTyping({ ...base, pasted: true, autofilled: true, backspaces: 3 })).toEqual({ kind: 'paste' });
    expect(classifyNameTyping({ ...base, autofilled: true, backspaces: 3 })).toEqual({ kind: 'autofill' });
    expect(classifyNameTyping({ ...base, backspaces: 3, stareMs: 9000 })).toEqual({ kind: 'backspaces', n: 3 });
    expect(classifyNameTyping({ ...base, stareMs: 7400 })).toEqual({ kind: 'stare', seconds: 7 });
  });

  it('does not call it staring if the tab was hidden', () => {
    expect(classifyNameTyping({ ...base, stareMs: 9000, hiddenDuringStare: true })).toBeNull();
  });

  it('nothing notable → null', () => {
    expect(classifyNameTyping(base)).toBeNull();
    expect(classifyNameTyping({ ...base, stareMs: null })).toBeNull();
  });
});

describe('isAutofill', () => {
  it('trusts :autofill', () => {
    expect(isAutofill({ inputType: 'insertText', keydowns: 4, prevLength: 3, nextLength: 4, matchesAutofill: true })).toBe(true);
  });

  it('a whole value with no key presses is autofill', () => {
    expect(isAutofill({ inputType: undefined, keydowns: 0, prevLength: 0, nextLength: 7 })).toBe(true);
    expect(isAutofill({ inputType: 'insertReplacementText', keydowns: 0, prevLength: 0, nextLength: 7 })).toBe(true);
  });

  it('typing, pasting, dropping or a single char is not', () => {
    expect(isAutofill({ inputType: 'insertText', keydowns: 1, prevLength: 0, nextLength: 1 })).toBe(false);
    expect(isAutofill({ inputType: 'insertReplacementText', keydowns: 5, prevLength: 5, nextLength: 6 })).toBe(false); // autocorrect
    expect(isAutofill({ inputType: 'insertFromPaste', keydowns: 0, prevLength: 0, nextLength: 7 })).toBe(false);
    expect(isAutofill({ inputType: 'insertFromDrop', keydowns: 0, prevLength: 0, nextLength: 7 })).toBe(false);
    expect(isAutofill({ inputType: 'insertText', keydowns: 0, prevLength: 0, nextLength: 1 })).toBe(false);
  });
});

describe('isDeletion', () => {
  it('matches every delete input type', () => {
    expect(isDeletion('deleteContentBackward')).toBe(true);
    expect(isDeletion('deleteWordBackward')).toBe(true);
    expect(isDeletion('insertText')).toBe(false);
    expect(isDeletion(null)).toBe(false);
  });
});

describe('trackTabAway', () => {
  function fakeDoc() {
    const handlers = new Set<() => void>();
    return {
      visibilityState: 'visible',
      addEventListener: (_: string, cb: () => void) => handlers.add(cb),
      removeEventListener: (_: string, cb: () => void) => handlers.delete(cb),
      fire() {
        handlers.forEach((h) => h());
      },
      handlers,
    };
  }

  it('flags a hidden tab and when it happened', () => {
    const doc = fakeDoc();
    let t = 100;
    const tracker = trackTabAway(doc, () => t);
    expect(tracker.away).toBe(false);
    doc.fire(); // visible → nothing
    expect(tracker.away).toBe(false);
    t = 500;
    doc.visibilityState = 'hidden';
    doc.fire();
    expect(tracker.away).toBe(true);
    expect(tracker.hiddenSince(400)).toBe(true);
    expect(tracker.hiddenSince(600)).toBe(false);
  });

  it('counts each time away and calls back on return', () => {
    const doc = fakeDoc();
    const returns: number[] = [];
    const tracker = trackTabAway(doc, () => 0, (n) => returns.push(n));
    doc.visibilityState = 'visible';
    doc.fire(); // never left: no callback
    for (let i = 0; i < 2; i++) {
      doc.visibilityState = 'hidden';
      doc.fire();
      doc.visibilityState = 'visible';
      doc.fire();
    }
    expect(tracker.times).toBe(2);
    expect(returns).toEqual([1, 2]);
  });

  it('stops listening', () => {
    const doc = fakeDoc();
    trackTabAway(doc).stop();
    expect(doc.handlers.size).toBe(0);
  });
});
