// @ts-check
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { features } from './src/data/site.ts';
import { withHeaderRoutes } from './src/lib/vercelHeaders.ts';

// The domain: canonical URLs, the sitemap, robots.txt, the OG image URL, JSON-LD and security.txt's Canonical all
// derive from this one line. Phase 8 (owner): the free Vercel address. Vercel names it after the project, so if
// `aatheswaran` is taken when the project is created, put the address Vercel gives here and rebuild.
const SITE = 'https://aatheswaran.vercel.app';

/**
 * After the Vercel adapter has written .vercel/output/config.json, copy vercel.json's `headers` (the CSP and the
 * other security headers) into it as the first routes, so they apply on Vercel no matter how it treats
 * vercel.json next to a Build Output (src/lib/vercelHeaders.ts). Runs after the adapter: Astro runs the
 * adapter's hooks first.
 * @returns {import('astro').AstroIntegration}
 */
function vercelSecurityHeaders() {
  let root = new URL('./', import.meta.url);
  return {
    name: 'vercel-security-headers',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = config.root;
      },
      'astro:build:done': ({ logger }) => {
        const out = new URL('.vercel/output/config.json', root);
        if (!existsSync(out)) throw new Error('vercel-security-headers: .vercel/output/config.json was not written by the adapter.');
        const rules = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')).headers ?? [];
        const config = JSON.parse(readFileSync(out, 'utf8'));
        config.routes = withHeaderRoutes(config.routes ?? [], rules);
        writeFileSync(out, `${JSON.stringify(config, null, 2)}\n`);
        logger.info(`${rules.length} header rules from vercel.json → .vercel/output/config.json`);
      },
    },
  };
}

export default defineConfig({
  site: SITE,
  trailingSlash: 'never',
  // Every page is still prerendered (static HTML). Only /news.json and /api/message run as Vercel functions
  // (`export const prerender = false` in those two files). Hobby plan: keep them under 10 seconds.
  adapter: vercel({ maxDuration: 10 }),
  integrations: [
    icon(),
    // sitemap-index.xml + sitemap-0.xml. Only real, indexable pages: never the 404, never writeups while
    // they're off. Query-string variants (?r=1 recruiter view) aren't routes, so they can't appear.
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        if (path === '/404' || path.startsWith('/404/')) return false;
        if (path.endsWith('.json')) return false; // /news.json is data for Vesper, not a page
        if (!features.writeups && (path === '/writeups' || path.startsWith('/writeups/'))) return false;
        return true;
      },
    }),
    vercelSecurityHeaders(),
  ],
  // Astro's dev-only toolbar sat at the bottom of the page over the tomb and looked like part of the site.
  devToolbar: { enabled: false },
  build: {
    // Keep CSS in external files so the CSP can stay strict (no inline styles).
    inlineStylesheets: 'never',
  },
  markdown: {
    // Prism marks code up with classes; Shiki writes style="…" attributes, which `style-src 'self'` blocks.
    syntaxHighlight: 'prism',
  },
  vite: {
    build: {
      // 0 = never inline: small scripts (Reveal.astro) stay external files the CSP allows by 'self',
      // and fonts stay .woff2 files instead of data: URIs in the CSS.
      assetsInlineLimit: 0,
    },
  },
});
