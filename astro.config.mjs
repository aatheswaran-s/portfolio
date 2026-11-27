// @ts-check
import { defineConfig } from 'astro/config';
import icon from 'astro-icon';
import sitemap from '@astrojs/sitemap';
import { features } from './src/data/site.ts';

// The domain. Change this one line when the real domain is bought: canonical URLs, the sitemap, robots.txt,
// the OG image URL, JSON-LD and security.txt's Canonical all derive from it. (Placeholder until then.)
const SITE = 'https://aatheswaran.dev';

export default defineConfig({
  site: SITE,
  trailingSlash: 'never',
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
