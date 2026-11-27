/**
 * The CSP allows exactly one inline script (DECISIONS §1): the no-flash script in src/layouts/Base.astro (every page).
 * If that script changes, its SHA-256 changes and the page would break in production, so this fails first.
 * Fix: `npm run build && npm run check:dist`, paste the printed hash into vercel.json's script-src.
 * (scripts/check-dist.mjs does the same check against the real dist/ output on every build.)
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const vercel = JSON.parse(read('vercel.json')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const header = (key: string) =>
  vercel.headers.flatMap((r) => r.headers).find((h) => h.key.toLowerCase() === key.toLowerCase())?.value ?? '';
const csp = header('Content-Security-Policy');
const directive = (name: string) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `)) ?? '';

describe('vercel.json security headers', () => {
  it("allows the no-flash inline script by its current hash, and nothing else inline", () => {
    const src = read('src/layouts/Base.astro');
    const m = /<script is:inline>([\s\S]*?)<\/script>/.exec(src);
    expect(m, 'inline script in Base.astro').toBeTruthy();
    expect(src.includes('\r'), 'Base.astro must be LF (.gitattributes), or the hash differs on Vercel').toBe(false);
    const hash = `sha256-${createHash('sha256').update(m![1], 'utf8').digest('base64')}`;
    const hashes = [...directive('script-src').matchAll(/'(sha256-[^']+)'/g)].map((x) => x[1]);
    expect(hashes).toEqual([hash]);
  });

  it('is strict', () => {
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    expect(directive('default-src')).toBe("default-src 'self'");
    expect(directive('style-src')).toBe("style-src 'self'");
    expect(directive('object-src')).toBe("object-src 'none'");
    expect(directive('base-uri')).toBe("base-uri 'none'");
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
  });

  it('sets the other headers', () => {
    expect(header('Strict-Transport-Security')).toMatch(/max-age=\d{8,}/);
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('Cross-Origin-Opener-Policy')).toBe('same-origin');
  });

  it("Permissions-Policy denies unused features but never what the intro reads", () => {
    const pp = header('Permissions-Policy');
    expect(pp).toMatch(/camera=\(\)/);
    expect(pp).toMatch(/microphone=\(\)/);
    expect(pp).toMatch(/geolocation=\(\)/);
    // battery level + client hints (Windows 10/11, GPU) are part of the intro; the email copy button needs the clipboard.
    expect(pp).not.toMatch(/battery|ch-ua|clipboard/);
  });
});
