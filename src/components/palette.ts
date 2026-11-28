/**
 * The Ctrl+K jump bar: a terminal-flavoured command list (`cd work`, `cat resume.pdf`, `ask vesper`…).
 * Commands come from the header's hidden `[data-palette]` list (plain HTML, so case pages are included).
 * Loaded on first use. Native <dialog>: focus is trapped and Esc closes it for free.
 */
import './palette.css';
import { filterCommands, type Command } from '../lib/vesper/palette';

interface Cmd extends Command {
  href?: string;
  action?: string;
  download?: boolean;
}

let dialog: HTMLDialogElement | null = null;

function commands(): Cmd[] {
  const tomb = !!document.querySelector('.v-tomb'); // no Vesper here (404): skip his commands
  return Array.from(document.querySelectorAll<HTMLElement>('[data-palette] [data-cmd]'))
    .filter((el) => tomb || !el.dataset.action || el.dataset.action === 'replay' || el.dataset.action === 'recruiter')
    .map((el) => ({
    label: el.dataset.cmd ?? '',
    hint: el.dataset.hint ?? '',
    keywords: el.dataset.keywords ?? '',
    href: el.dataset.href,
    action: el.dataset.action,
    download: el.dataset.download !== undefined,
  }));
}

function run(c: Cmd): void {
  dialog?.close();
  if (c.action === 'recruiter') {
    document.querySelector<HTMLButtonElement>('.site-header [data-recruiter-toggle]')?.click();
    return;
  }
  if (c.action === 'replay') {
    document.querySelector<HTMLButtonElement>('[data-replay-intro]')?.click();
    return;
  }
  if (c.action) {
    document.dispatchEvent(new CustomEvent('vesper:open', { detail: { secrets: c.action === 'secrets', news: c.action === 'news' } }));
    return;
  }
  if (!c.href) return;
  if (c.download) {
    const a = document.createElement('a');
    a.href = c.href;
    a.download = '';
    document.body.append(a);
    a.click();
    a.remove();
    return;
  }
  const url = new URL(c.href, location.href);
  if (url.pathname === location.pathname && url.hash) {
    document.querySelector(url.hash)?.scrollIntoView({ block: 'start' });
    history.replaceState(null, '', url.hash);
  } else {
    location.href = url.href;
  }
}

function build(): HTMLDialogElement {
  const d = document.createElement('dialog');
  d.className = 'pal';
  d.setAttribute('aria-label', 'Jump to');

  const form = document.createElement('form');
  form.className = 'pal-bar';
  const prompt = document.createElement('span');
  prompt.className = 'pal-prompt';
  prompt.setAttribute('aria-hidden', 'true');
  prompt.textContent = '$';
  const input = document.createElement('input');
  input.className = 'pal-input';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  // shorter on phones, where the long one is cut off
  input.placeholder = matchMedia('(max-width: 560px)').matches ? 'cd work, ask vesper…' : 'cd work, cat resume.pdf, ask vesper…';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-controls', 'pal-list');
  input.setAttribute('aria-label', 'Type a command or a section');
  const esc = document.createElement('kbd');
  esc.className = 'pal-kbd';
  esc.textContent = 'esc';
  form.append(prompt, input, esc);

  const list = document.createElement('ul');
  list.className = 'pal-list';
  list.id = 'pal-list';
  list.setAttribute('role', 'listbox');

  const empty = document.createElement('p');
  empty.className = 'pal-empty';
  empty.textContent = 'bash: command not found. try "cd" or "cat".';

  d.append(form, list, empty);
  document.body.append(d);

  const all = commands();
  let shown: Cmd[] = all;
  let active = 0;

  const render = () => {
    shown = filterCommands(all, input.value);
    active = Math.min(active, Math.max(0, shown.length - 1));
    list.replaceChildren(
      ...shown.map((c, i) => {
        const li = document.createElement('li');
        li.id = `pal-${i}`;
        li.className = 'pal-item';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === active));
        const l = document.createElement('span');
        l.className = 'pal-label';
        l.textContent = c.label;
        const h = document.createElement('span');
        h.className = 'pal-hint';
        h.textContent = c.hint;
        li.append(l, h);
        li.addEventListener('click', () => run(c));
        li.addEventListener('pointermove', () => {
          if (active !== i) {
            active = i;
            render();
          }
        });
        return li;
      }),
    );
    input.setAttribute('aria-activedescendant', shown.length ? `pal-${active}` : '');
    empty.hidden = shown.length > 0;
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!shown.length) return;
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
      render();
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = shown[active];
    if (c) run(c);
  });
  // click on the backdrop closes it
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  });
  d.addEventListener('close', () => {
    input.value = '';
    active = 0;
    render();
  });
  render();
  return d;
}

export function openPalette(): void {
  if (!dialog) dialog = build();
  if (dialog.open) return;
  dialog.showModal();
  dialog.querySelector<HTMLInputElement>('.pal-input')?.focus();
}
