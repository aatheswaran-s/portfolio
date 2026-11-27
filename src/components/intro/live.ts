/**
 * After the verdict the terminal goes live (DECISIONS §5, §9): a real prompt with history (↑/↓), the easter
 * eggs, and plain questions answered by Vesper. The shell + answer bank (`lib/vesper/*`) is a separate chunk,
 * downloaded only when this runs. Everything the visitor types is rendered with textContent.
 */
import { h, promptSpans } from './dom';
import type { UI } from './ui';
import type { Sequencer } from '../../lib/sequencer';
import type { Target } from '../../lib/vesper/answers';
import type { Beat } from '../../lib/vesper/lines';
import { found, heardJoke } from '../companion/found';

export interface LiveResult {
  /** An answer that should take them somewhere on the homepage once the intro closes. */
  goto: Target | null;
}

export async function liveTerminal(ui: UI, seq: Sequencer, go: HTMLButtonElement): Promise<LiveResult> {
  const term = ui.term;
  let shell: typeof import('../../lib/vesper/shell');
  let jokes: typeof import('../../lib/vesper/jokes');
  try {
    [shell, jokes] = await Promise.all([import('../../lib/vesper/shell'), import('../../lib/vesper/jokes')]);
  } catch {
    // no live terminal today: the button still works
    return new Promise((resolve) => go.addEventListener('click', () => resolve({ goto: null }), { once: true }));
  }

  const deck = new jokes.JokeDeck();
  const history: string[] = [];
  let cursor = 0;
  let vim = false;
  let talking: Promise<void> = Promise.resolve();
  const k = () => ui.keeper;

  term.comment('# the terminal is live. type help, or just ask me something.');

  const input = h('input', {
    class: 'i-live-input',
    type: 'text',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    maxlength: 200,
    'aria-label': 'Terminal. Type a command, or help.',
  });
  const prompt = promptSpans(term.user);
  const row = h('form', { class: 'i-line i-live' }, prompt, input);
  term.append(row, go);
  // put the cursor in the terminal; the continue button stays one Tab away
  input.focus({ preventScroll: true });

  const say = (beats: Beat[]) => {
    talking = talking.then(async () => {
      for (const b of beats) {
        if (seq.aborted) return;
        const kp = k();
        if (b.wait) {
          kp?.setExpr('surprised');
          await seq.sleep(b.wait).catch(() => {});
        }
        if (b.pose && kp) {
          kp.pose(b.pose);
          setTimeout(() => kp.pose('idle'), 2600);
        }
        if (b.eyes && kp) {
          kp.eyes(b.eyes);
          setTimeout(() => kp.eyes('normal'), 700);
        }
        await ui.bubble.say(b.text, b.expr).catch(() => {});
        if (b.then) kp?.setExpr(b.then);
      }
    });
    return talking;
  };

  return new Promise<LiveResult>((resolve) => {
    const local = new AbortController();
    const finish = (r: LiveResult) => {
      local.abort();
      input.disabled = true;
      resolve(r);
    };
    seq.signal.addEventListener('abort', () => finish({ goto: null }), { once: true, signal: local.signal });
    go.addEventListener('click', () => finish({ goto: null }), { signal: local.signal });

    input.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          if (!history.length) return;
          e.preventDefault();
          cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
          input.value = history[cursor] ?? '';
        }
        // Esc while in vim shouldn't skip the whole intro
        if (e.key === 'Escape' && vim) e.stopPropagation();
      },
      { signal: local.signal },
    );

    row.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        seq.userActed();
        const raw = input.value;
        input.value = '';
        // echo the line above the prompt, like a real shell
        const echo = h('div', { class: 'i-line', 'aria-hidden': 'true' }, vim ? '' : promptSpans(term.user), h('span', { class: 'i-cmd', text: raw }));
        row.before(echo);

        const res = shell.run(raw, { user: term.user, history, deck, vim });
        if (res.secret) found(res.secret);
        if (res.joke) heardJoke();
        if (raw.trim() && !vim) history.push(raw.trim().slice(0, 200));
        cursor = history.length;

        for (const o of res.out) {
          const cls = o.cls === 'err' ? 'i-out i-err' : o.cls === 'muted' ? 'i-out i-muted' : o.cls === 'ok' ? 'i-out i-ok-line' : o.cls === 'alert' ? 'i-out i-alert-line' : 'i-out';
          row.before(h('div', { class: cls, text: o.text }));
        }
        if (res.out.length) ui.announce(res.out.map((o) => o.text).join('. '));

        switch (res.action) {
          case 'clear':
            term.body.querySelectorAll(':scope > :not(.i-live):not(.i-btn)').forEach((n) => n.remove());
            break;
          case 'vim-on':
            vim = true;
            row.classList.add('i-vim');
            prompt.hidden = true;
            break;
          case 'vim-off':
            vim = false;
            row.classList.remove('i-vim');
            prompt.hidden = false;
            break;
          case 'hire':
            void import('../companion/extras').then((m) => setTimeout(() => m.hire(), 900));
            break;
          case 'exit':
            setTimeout(() => finish({ goto: null }), 350);
            break;
          case 'how':
            // close the intro properly (it marks itself seen), then go read the receipts
            setTimeout(() => {
              finish({ goto: null });
              setTimeout(() => (location.href = '/how-did-i-know'), 500);
            }, 1200);
            break;
        }

        const spoken = res.say ? say(res.say) : Promise.resolve();
        if (res.target) {
          const t = res.target;
          void spoken.then(() => seq.sleep(500).catch(() => {})).then(() => finish({ goto: t }));
        }
        term.scroll();
      },
      { signal: local.signal },
    );
  });
}
