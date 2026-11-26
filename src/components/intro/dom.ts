/**
 * Tiny element builder. Text always goes in through `text` (textContent) or string children (Text nodes),
 * never innerHTML, so visitor input can't become markup.
 */
type Child = Node | string | null | undefined | false;
type Props = Record<string, string | number | boolean | null | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'text') el.textContent = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

/** `user@aatheswaran:~$ ` as coloured spans. */
export function promptSpans(user: string): HTMLElement {
  return h(
    'span',
    { class: 'i-prompt' },
    h('span', { class: 'sh-user', text: `${user}@aatheswaran` }),
    ':',
    h('span', { class: 'sh-path', text: '~' }),
    '$ ',
  );
}

/** Restart every CSS animation under `root` at the same origin, so the eyes and the dot pulse together. */
export function syncPulse(root: ParentNode): void {
  try {
    root.querySelectorAll('.k-eye, .i-dot').forEach((el) => {
      (el as Element).getAnimations?.().forEach((a) => {
        a.startTime = 0;
      });
    });
  } catch {
    /* cosmetic only */
  }
}
