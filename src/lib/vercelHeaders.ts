/**
 * Security headers on Vercel, guaranteed (Phase 8 part 2).
 *
 * With @astrojs/vercel the deploy is described by `.vercel/output/config.json` (Build Output API), which the
 * adapter writes with its own routes. Whether Vercel also applies `vercel.json`'s `headers` on top of that isn't
 * clearly documented, and the CSP is not something to leave to chance. So after the adapter has written the
 * file, this copies every `headers` rule from vercel.json into it as the very first routes (`continue: true`,
 * so they apply to every response: pages, assets, the 404 and both functions). vercel.json stays the one place
 * the headers are written; check-dist verifies the result.
 */

export interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

export interface VercelRoute {
  src?: string;
  headers?: Record<string, string>;
  continue?: boolean;
  [k: string]: unknown;
}

/** vercel.json `source` → a Build Output `src` regex. Only the "(.*)" wildcard is supported (all this site uses). */
export function sourceToSrc(source: string): string {
  if (!source.startsWith('/')) throw new Error(`header source must start with "/": ${source}`);
  const parts = source.split('(.*)');
  for (const p of parts) {
    if (/[:*()?+[\]{}]/.test(p)) throw new Error(`unsupported pattern in header source (only "(.*)" is allowed): ${source}`);
  }
  return '^' + parts.map((p) => p.replace(/[.^$|\\]/g, '\\$&')).join('(.*)') + '$';
}

/** Header rules → routes, placed before everything the adapter wrote (it rewrites the file on every build). */
export function withHeaderRoutes(routes: VercelRoute[], rules: HeaderRule[]): VercelRoute[] {
  const ours: VercelRoute[] = rules.map((r) => ({
    src: sourceToSrc(r.source),
    headers: Object.fromEntries(r.headers.map((h) => [h.key, h.value])),
    continue: true,
  }));
  return [...ours, ...routes];
}
