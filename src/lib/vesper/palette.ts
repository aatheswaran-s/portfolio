/** Ctrl+K jump bar: matching is pure so it can be tested. */

export interface Command {
  /** What's shown and typed against, e.g. `cd work`. */
  label: string;
  /** Plain-English hint shown beside it. */
  hint: string;
  /** Extra words that should match (e.g. "projects" for `cd work`). */
  keywords: string;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Every word of the query must appear somewhere in the label, hint or keywords. Label-prefix matches first,
 * then label matches, then the rest; original order otherwise. A leading `$` or `>` is ignored.
 */
export function filterCommands<T extends Command>(cmds: readonly T[], query: string): T[] {
  const words = norm(query).replace(/^[$>]\s*/, '').split(/\s+/).filter(Boolean);
  if (!words.length) return [...cmds];
  const scored: { c: T; score: number; i: number }[] = [];
  cmds.forEach((c, i) => {
    const label = norm(c.label);
    const all = `${label} ${norm(c.hint)} ${norm(c.keywords)}`;
    if (!words.every((w) => all.includes(w))) return;
    const q = words.join(' ');
    const score = label.startsWith(q) ? 0 : words.every((w) => label.includes(w)) ? 1 : 2;
    scored.push({ c, score, i });
  });
  return scored.sort((a, b) => a.score - b.score || a.i - b.i).map((x) => x.c);
}
