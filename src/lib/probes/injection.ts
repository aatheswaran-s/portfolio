/** Things people type into a name field to see what breaks (DECISIONS §3). */
const PATTERNS = [/<\s*script/i, /<[a-z!/]/i, /['"]\s*or\b/i, /--/, /\$\{/, /\.\.[/\\]/];

export function looksLikeInjection(raw: string): boolean {
  return typeof raw === 'string' && PATTERNS.some((p) => p.test(raw));
}
