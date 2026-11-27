#!/usr/bin/env node
/**
 * Serves dist/ with the headers from vercel.json, so the CSP and security headers can be tested locally
 * before deploying (`npm run preview` doesn't read vercel.json). No dependencies.
 *
 *   npm run build && npm run preview:headers      → http://localhost:4322
 *   PORT=5000 npm run preview:headers             (another port; add --host to listen on the LAN)
 *
 * Mimics what this site uses on Vercel: `headers` (sources like "/(.*)"), `trailingSlash: false`,
 * directory index.html, and 404.html with a 404 status. Not a full Vercel emulator.
 */
import { createServer } from 'node:http';
import { readFileSync, statSync, createReadStream } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4322;
const HOST = process.argv.includes('--host') ? '0.0.0.0' : '127.0.0.1';
const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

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

/** vercel.json `source` (path-to-regexp style, only the "(.*)" form is used here) → RegExp. */
const toRegExp = (source) =>
  new RegExp('^' + source.split('(.*)').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*)') + '$');
const rules = (config.headers ?? []).map((r) => ({ re: toRegExp(r.source), headers: r.headers }));

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function resolve(pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  if (safe.startsWith('..')) return null;
  const base = join(DIST, safe);
  for (const p of [base, join(base, 'index.html'), `${base}.html`]) if (isFile(p)) return p;
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = url.pathname;

  for (const r of rules) if (r.re.test(path)) for (const h of r.headers) res.setHeader(h.key, h.value);

  if (config.trailingSlash === false && path.length > 1 && path.endsWith('/')) {
    res.writeHead(308, { Location: path.replace(/\/+$/, '') + url.search });
    return res.end();
  }

  let file = resolve(path);
  let status = 200;
  if (!file) {
    file = join(DIST, '404.html');
    status = 404;
  }
  res.writeHead(status, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
})
  .on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use: probably this preview is already running (it always serves the latest dist/, ` +
          `so just open http://localhost:${PORT}). Or close the other one, or pick another port: $env:PORT=4323; npm run preview:headers`,
      );
      process.exit(1);
    }
    throw err;
  })
  .listen(PORT, HOST, () => {
    console.log(`dist/ with vercel.json headers → http://localhost:${PORT}`);
  });
