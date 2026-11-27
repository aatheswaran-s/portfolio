# Aatheswaran S. — portfolio

Personal portfolio for a final-year CSE student focused on blue-team / defensive security and cloud.

## Read first
1. [docs/DECISIONS.md](docs/DECISIONS.md): every decision made after the brief. **Wins over the brief.**
2. [PROGRESS.md](PROGRESS.md): what each phase did, what's left, which model to use.
3. [portfolio-build-prompt.md](portfolio-build-prompt.md): the original brief (design system, copy, SEO, security).

## Working agreement
- One phase per chat. At the end of a phase: update PROGRESS.md (done / not done / known issues), and remind the owner which model the next phase should use.
- Stop after each phase so the owner can test in a real browser before moving on.
- Don't build things marked as upgrades or "proposed, not confirmed" unless asked.
- Git: `main` holds finished phases. Each phase works on its own branch (`phase-2`, `phase-3`, …), created from `main`. Commit when the owner asks; merge into `main` only after the owner has tested the phase and says it's good.

## Stack
- Astro 7 + TypeScript (strict), deployed on Vercel with `@astrojs/vercel`: every page prerendered; only `/news.json` and `/api/message` run as a function (`src/lib/server/`).
- Plain CSS with custom properties. No Tailwind, no UI kit.
- Fonts self-hosted with `@fontsource`: Fragment Mono, Martian Mono (variable, `wdth` axis), Familjen Grotesk.
- Interactive parts are small client scripts. Homepage content is plain server-rendered HTML.

## Commands
- `npm run dev`: dev server at http://localhost:4321 (`npm run dev -- --host` to open it on a phone on the same Wi-Fi)
- `npm run build`: `astro build` + `scripts/check-dist.mjs` (fails on any inline script not allowed by the CSP hash in `vercel.json`)
- `npm run preview:headers`: serves the Vercel build (`.vercel/output`) on :4322 the way Vercel will: `config.json` routes + security headers, static pages, and the real `/news.json` + `/api/message` function (env vars from the shell, e.g. `$env:RESEND_API_KEY`). `astro preview` doesn't work with the Vercel adapter.
- `npm run check:dist`: print inline-script hashes (paste into `vercel.json` if the no-flash script in `index.astro` changes)
- `npm run check`: Astro + TypeScript type check
- `npm test`: Vitest unit tests (`tests/`). Run from PowerShell or `E:\PORTFOLIO`; a lowercase `/e/` path in Git Bash makes Vitest load twice and fail.

## Layout
```
src/
  styles/        tokens.css (design tokens), global.css (base + utilities)
  layouts/       Base.astro (head, SEO, background, header/footer)
  components/    site chrome and homepage sections
  components/intro/   (Phase 2) intro overlay
  components/keeper/  (Phase 3) the keeper character
  lib/           (Phase 2) probes/, roasts, sequencer, storage, firstName
  content/       content collections (cases/, writeups/)
  data/          site.ts: name, links, certifications, copy in one place
  pages/         routes
public/          favicon, résumé (robots.txt, og.png, security.txt are endpoints in src/pages/)
scripts/         check-dist.mjs (build guard), serve-dist.mjs (local Vercel-like server)
vercel.json      CSP + security headers
```

## Hard rules
- **Golden rule:** a line about the visitor renders only if the browser confirmed it. No guesses, no IP geolocation, no fingerprinting stored or sent anywhere.
- Visitor text is always rendered with `textContent`, never `innerHTML`.
- Strict CSP: no new inline `<script>`, `style=""` or `on*=` in HTML. Set styles from JS via `el.style` only. The domain is one line in `astro.config.mjs`.
- Every detection call is feature-detected and wrapped in try/catch; failure means the line is skipped.
- `--alert` red is only for the observing dot and the keeper's eyes.
- Sentence case everywhere. No emoji icons, no gradient washes, no card grids with shadows.
- Respect `prefers-reduced-motion` everywhere.
- Icons: one set only (Lucide via inline SVG). Brand icons from Simple Icons, except LinkedIn and the skill marks Simple Icons lacks (Wazuh, Suricata, Nmap, Scapy: official logo files in `src/assets/logos/`). Never hand-drawn lookalikes.
