#!/usr/bin/env node
/**
 * Serves the Vercel build locally, the way Vercel will (Phase 8): it follows .vercel/output/config.json route by
 * route (the security headers, the trailing-slash redirect, static files, the function routes, the 404) and runs
 * the real built function for /news.json and /api/message. So the CSP and the functions can be tested together
 * before deploying. No dependencies.
 *
 *   npm run build && npm run preview:headers      → http://localhost:4322
 *   $env:PORT=5000; npm run preview:headers       (another port; add --host to listen on the LAN)
 *
 * The functions read their env vars from this shell, e.g. to try the message box with a test key:
 *   $env:RESEND_API_KEY='re_…'; npm run preview:headers
 * Not a full Vercel emulator: only the route features this site's config.json uses.
 */
import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, '.vercel', 'output');
const STATIC = join(OUT, 'static');
const PORT = Number(process.env.PORT) || 4322;
const HOST = process.argv.includes('--host') ? '0.0.0.0' : '127.0.0.1';

if (!existsSync(join(OUT, 'config.json'))) {
  console.error('No .vercel/output/config.json. Run `npm run build` first.');
  process.exit(1);
}
const config = JSON.parse(readFileSync(join(OUT, 'config.json'), 'utf8'));
const routes = (config.routes ?? []).map((r) => ({ ...r, re: r.src ? new RegExp(r.src) : null }));

// the built function (one bundle for every on-demand route)
const fnDir = join(OUT, 'functions', '_render.func');
const vc = JSON.parse(readFileSync(join(fnDir, '.vc-config.json'), 'utf8'));
const fn = (await import(pathToFileURL(join(fnDir, vc.handler)).href)).default;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
};

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

/** A static file for this path, like Vercel's filesystem handle (directory index + .html). */
function staticFile(pathname) {
  let safe;
  try {
    safe = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  } catch {
    return null;
  }
  if (safe.startsWith('..')) return null;
  const base = join(STATIC, safe);
  for (const p of [base, join(base, 'index.html'), `${base}.html`]) if (isFile(p)) return p;
  return null;
}

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const path = url.pathname;
    /** headers collected from `continue` routes, applied to whatever answers */
    const acc = {};
    const withAcc = (h = {}) => ({ ...h, ...acc });

    for (const r of routes) {
      if (r.handle === 'filesystem') {
        const file = staticFile(path);
        if (file) {
          const body = req.method === 'HEAD' ? undefined : readFileSync(file);
          return send(res, 200, withAcc({ 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }), body);
        }
        continue;
      }
      if (!r.handle && r.re) {
        const m = r.re.exec(path);
        if (!m) continue;
        const sub = (v) => v.replace(/\$(\d)/g, (_, i) => m[Number(i)] ?? '');
        if (r.status && r.status >= 300 && r.status < 400 && r.headers?.Location) {
          return send(res, r.status, withAcc({ Location: sub(r.headers.Location) + url.search }));
        }
        if (r.headers) Object.assign(acc, Object.fromEntries(Object.entries(r.headers).map(([k, v]) => [k, sub(v)])));
        if (r.dest === '_render') {
          const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await readBody(req);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
          headers.set('x-forwarded-for', req.socket.remoteAddress ?? '127.0.0.1');
          const answer = await fn.fetch(new Request(url, { method: req.method, headers, body }));
          const out = {};
          answer.headers.forEach((v, k) => (out[k] = v));
          return send(res, answer.status, withAcc(out), Buffer.from(await answer.arrayBuffer()));
        }
        if (r.dest) {
          const file = staticFile(r.dest);
          if (file) return send(res, r.status ?? 200, withAcc({ 'Content-Type': TYPES[extname(file)] ?? 'text/html' }), readFileSync(file));
        }
        if (!r.continue) break;
      }
    }
    send(res, 404, withAcc({ 'Content-Type': 'text/plain' }), 'not found');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { 'Content-Type': 'text/plain' }, 'local server error');
  }
})
  .on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use: probably an older preview is still running. Stop it (Ctrl+C in its terminal), ` +
          `or pick another port: $env:PORT=4323; npm run preview:headers`,
      );
      process.exit(1);
    }
    throw err;
  })
  .listen(PORT, HOST, () => {
    console.log(`Vercel build (static + functions, config.json routes and headers) → http://localhost:${PORT}`);
  });
