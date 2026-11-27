#!/usr/bin/env node
/**
 * Post-build guard (runs after `astro build`, so a bad build fails locally and on Vercel):
 *
 *   1. Inline scripts: every executable inline <script> in dist/ must be allowed by a 'sha256-…' in the
 *      vercel.json CSP, and there must be exactly one (the no-flash script in src/layouts/Base.astro, on every page).
 *      Data blocks (application/ld+json) are fine. External scripts must be same-origin.
 *   2. Nothing else the CSP would block: no on*= handler attributes, no javascript: URLs,
 *      no style="" attributes or <style> elements (style-src 'self').
 *   3. vercel.json doesn't list a stale hash that no page uses.
 *   4. Writeups stay invisible while `features.writeups` is off.
 *   5. security.txt: fail if Expires has passed, warn 60 days before.
 *   6. Vercel output (Phase 8): the security headers from vercel.json are the first routes in
 *      .vercel/output/config.json, only the expected routes run as a function (every page stays prerendered),
 *      and the real pages exist as static files.
 *
 * It checks what is actually deployed: .vercel/output/static (the adapter's output), or dist/ without the adapter.
 *
 * Usage: node scripts/check-dist.mjs            (check)
 *        node scripts/check-dist.mjs --print    (also print each inline script's hash, to paste into vercel.json)
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VERCEL_OUT = join(ROOT, '.vercel', 'output');
const VERCEL_STATIC = join(VERCEL_OUT, 'static');
const DIST = existsSync(VERCEL_STATIC) ? VERCEL_STATIC : join(ROOT, 'dist');
/** The only paths allowed to run as a function. Everything else must be a prerendered file. */
const FUNCTION_ROUTES = new Set(['^/api/message$', '^/news\\.json$', '^/_image$', '^/_server-islands/([^/]+?)$']);
/** Pages that must exist as static files (a page that silently became on-demand would vanish from here). */
const STATIC_PAGES = ['index.html', '404.html', 'how-did-i-know/index.html', 'cases/vantage/index.html', 'cases/argus/index.html', 'cases/trustvox/index.html'];
const print = process.argv.includes('--print');

const errors = [];
const warnings = [];

if (!existsSync(DIST)) {
  console.error('check-dist: no build output found. Run `astro build` first.');
  process.exit(1);
}

// ---- the CSP from vercel.json -------------------------------------------------------------------------
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
const csp = vercel.headers
  ?.flatMap((rule) => rule.headers)
  .find((h) => h.key.toLowerCase() === 'content-security-policy')?.value;
if (!csp) errors.push('vercel.json has no Content-Security-Policy header.');
const scriptSrc = (csp ?? '').split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src ')) ?? '';
const allowed = new Set([...scriptSrc.matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => m[1]));
if (/'unsafe-inline'|'unsafe-eval'/.test(csp ?? '')) errors.push("CSP contains 'unsafe-inline' or 'unsafe-eval'.");

// ---- walk dist ----------------------------------------------------------------------------------------
function* files(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else yield p;
  }
}

const DATA_TYPES = /^(application\/(ld\+)?json|application\/json|text\/plain|text\/template|importmap-data)$/i;
const used = new Set();
const inlineByHash = new Map();

for (const file of files(DIST)) {
  if (!file.endsWith('.html')) continue;
  const rel = relative(DIST, file).replace(/\\/g, '/');
  const html = readFileSync(file, 'utf8');

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = m[1];
    const body = m[2];
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? '';
    const src = /\bsrc\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1];
    if (src) {
      if (/^(https?:)?\/\//i.test(src)) errors.push(`${rel}: external script from another origin: ${src}`);
      if (body.trim()) errors.push(`${rel}: <script src> with an inline body.`);
      continue;
    }
    if (DATA_TYPES.test(type)) continue; // JSON-LD etc.: never executed
    const hash = 'sha256-' + createHash('sha256').update(body, 'utf8').digest('base64');
    used.add(hash);
    inlineByHash.set(hash, [...(inlineByHash.get(hash) ?? []), rel]);
    if (!allowed.has(hash)) {
      errors.push(`${rel}: inline <script${attrs}> is not allowed by the CSP (${hash}). Make it an external file.`);
    }
  }

  // Strip scripts, then look at tags only.
  const tags = html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').match(/<[a-zA-Z][^>]*>/g) ?? [];
  for (const tag of tags) {
    if (/\son[a-z]+\s*=/i.test(tag)) errors.push(`${rel}: inline event handler: ${tag.slice(0, 120)}`);
    if (/\s(href|src|action|formaction)\s*=\s*["']?\s*javascript:/i.test(tag)) errors.push(`${rel}: javascript: URL: ${tag.slice(0, 120)}`);
    if (/\sstyle\s*=/i.test(tag)) errors.push(`${rel}: style="" attribute (blocked by style-src 'self'): ${tag.slice(0, 120)}`);
    if (/^<style\b/i.test(tag)) errors.push(`${rel}: inline <style> element (blocked by style-src 'self').`);
  }
}

if (inlineByHash.size > 1) {
  errors.push(`Expected exactly one inline script (the no-flash one), found ${inlineByHash.size} different ones.`);
}
for (const h of allowed) if (!used.has(h)) errors.push(`vercel.json allows ${h}, but no page has that script (stale hash?).`);
if (print || errors.length) {
  for (const [h, pages] of inlineByHash) console.log(`inline script ${h}  (${pages.join(', ')})`);
}

// ---- writeups stay hidden while switched off --------------------------------------------------------
const siteTs = readFileSync(join(ROOT, 'src/data/site.ts'), 'utf8');
const writeupsOn = /features\s*=\s*{[^}]*writeups:\s*true/.test(siteTs);
if (!writeupsOn) {
  if (existsSync(join(DIST, 'writeups'))) errors.push('dist/writeups exists while features.writeups is off.');
  for (const file of files(DIST)) {
    if (!/\.(html|xml|txt)$/.test(file)) continue;
    if (/\/writeups\b|#writeups\b|ls writeups/i.test(readFileSync(file, 'utf8'))) {
      errors.push(`${relative(DIST, file)} mentions writeups while features.writeups is off.`);
    }
  }
}

// ---- security.txt expiry ------------------------------------------------------------------------------
const sec = join(DIST, '.well-known', 'security.txt');
if (!existsSync(sec)) errors.push('dist/.well-known/security.txt is missing.');
else {
  const exp = /^Expires:\s*(.+)$/m.exec(readFileSync(sec, 'utf8'))?.[1];
  const days = exp ? (Date.parse(exp) - Date.now()) / 86_400_000 : NaN;
  if (!Number.isFinite(days)) errors.push('security.txt has no valid Expires.');
  else if (days < 0) errors.push(`security.txt expired on ${exp}. Update securityTxt.expires in src/data/site.ts.`);
  else if (days < 60) warnings.push(`security.txt expires in ${Math.floor(days)} days (${exp}). Renew securityTxt.expires.`);
}

// ---- Vercel output: headers, functions, static pages -------------------------------------------------
const vcConfigPath = join(VERCEL_OUT, 'config.json');
if (DIST === VERCEL_STATIC) {
  if (!existsSync(vcConfigPath)) errors.push('.vercel/output/config.json is missing.');
  else {
    const routes = JSON.parse(readFileSync(vcConfigPath, 'utf8')).routes ?? [];
    // every header rule from vercel.json, in order, as the very first routes, applied to every response
    const rules = vercel.headers ?? [];
    rules.forEach((rule, i) => {
      const r = routes[i];
      const want = Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
      if (!r || !r.continue || r.dest || JSON.stringify(r.headers) !== JSON.stringify(want)) {
        errors.push(`config.json route ${i} isn't vercel.json's "${rule.source}" header rule (did vercelSecurityHeaders() run?).`);
      }
    });
    const csp0 = routes[0]?.headers?.['Content-Security-Policy'];
    if (routes[0]?.src !== '^/(.*)$' || csp0 !== csp) errors.push('config.json: the first route must apply the CSP to every path.');
    // nothing runs as a function except the allowed routes
    for (const r of routes) {
      if (r.dest && r.dest !== '/404.html' && !FUNCTION_ROUTES.has(r.src)) {
        errors.push(`config.json: ${r.src} → ${r.dest} runs as a function. Only ${[...FUNCTION_ROUTES].join(', ')} may.`);
      }
    }
    if (!routes.some((r) => r.src === '^/api/message$')) errors.push('config.json: /api/message is not routed to the function.');
    if (!routes.some((r) => r.src === '^/news\\.json$')) errors.push('config.json: /news.json is not routed to the function.');
  }
  const fns = existsSync(join(VERCEL_OUT, 'functions')) ? readdirSync(join(VERCEL_OUT, 'functions')) : [];
  if (fns.join() !== '_render.func') errors.push(`expected exactly one function (_render.func), found: ${fns.join(', ') || 'none'}.`);
}
for (const page of STATIC_PAGES) if (!existsSync(join(DIST, page))) errors.push(`${page} is not a static file (did a page stop prerendering?).`);

for (const w of warnings) console.warn(`check-dist: warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`check-dist: ${e}`);
  console.error(`check-dist: FAILED (${errors.length} problem${errors.length === 1 ? '' : 's'}).`);
  process.exit(1);
}
console.log(`check-dist: ok. ${used.size} inline script, allowed by hash; no inline handlers, styles or stray scripts.`);
