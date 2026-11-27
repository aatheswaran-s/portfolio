# Phase 8: case studies, server setup, then go live

**Status:** in progress on `phase-8`. Parts 1–4 built and tested locally (details in PROGRESS.md); part 5 (go live) waits for the owner. Written 2026-11-27; order set by the owner the same day.
**Replaces:** "Phase 5 part 2". Everything left from Phase 5, plus what Phase 7 handed on.
**Branch:** `phase-8`, created from `main` (Phase 7 is merged).
**Model:** Sonnet 5.5 for parts 1, 3, 4 and 5. **Opus 5.5 for part 2** (the server functions and the build guard: the one part with real engineering risk).

Read first: CLAUDE.md, docs/DECISIONS.md (§14 headers/SEO, §16 Phase 7), PROGRESS.md.

**Order (owner, 2026-11-27):** case studies first, then everything for the server, domain and deploy prepared and tested locally. **No GitHub push and no deploy until the photo is in** (the owner gets it later), so the first public version already has it.

**Phase 7 is closed:** tested, copy approved and merged into `main` on 2026-11-27. The two open questions stay as built: the light-mode eye peeks in the tomb stay on (`CRACK_PEEKS`), and the 45s lurking headline stays as it is.

---

## 1. Case studies (now, owner gives the content)
Fill `src/content/cases/vantage.md`, `argus.md` and `trustvox.md` (brief §7). Each has placeholders today.
- [x] For each case, the owner supplies (rough notes are fine; Claude writes them up in the site's voice and asks before inventing anything):
  - what it is and why it exists (2 lines)
  - the problem
  - setup: tools, versions, network layout (Claude turns it into a diagram; inline SVG or ASCII in a code block, CSP-safe, no external images)
  - the incident / demo: what was attacked or run, what fired, the real log or alert (redact IPs, hostnames, keys, tokens)
  - what broke and how it was fixed
  - lessons
  - links: GitHub repo, demo video or screenshots (screenshots self-hosted in `src/assets/cases/`, EXIF-free)
- [ ] Code blocks stay Prism (classes only, CSP-safe). `metaTitle` / `metaDescription` reviewed per case.
- [ ] Check every case page on desktop + phone, light + dark, reduced motion, and the back button.
- [ ] Owner reviews each case page before it's marked done.

## 2. Server setup, built and tested locally (Opus)
Both run on Vercel next to an otherwise static site, via `@astrojs/vercel`. Every page stays prerendered. Nothing is deployed in this part.
- [x] **Adapter:** add `@astrojs/vercel`, confirm every page still prerenders. Update `scripts/check-dist.mjs` to scan the adapter's static output, so the CSP guard still covers every page. `npm run build` must pass.
- [x] **Live news:** `/news.json` becomes a function. Fetch the feeds (`src/lib/news.ts`, per-feed timeout ~5s, Hobby limit ~10s), keep "links must stay on the feed's own site", answer with `Cache-Control: s-maxage=3600, stale-while-revalidate=86400`. Remove `.github/workflows/daily-news.yml` once it works (or keep it as a fallback).
- [x] **Message box:** `/api/message` (the footer form already posts JSON there).
  - Re-validate with `checkMessage` (`src/lib/message.ts`); honeypot → pretend success.
  - Rate-limit per IP (e.g. 1 a minute) without storing IPs long-term.
  - Deliver to the owner's inbox (an email API such as Resend; key in an env var, never in the repo) or a private store. Never log message bodies.
  - Return 200 / 400 / 429; the form already handles each.
- [x] Tests for both handlers (validation, rate limit, off-site news links dropped). Test locally (`vercel dev` or the adapter's dev mode) with a test key.
- [x] `/how-did-i-know`: "what the site never does" still holds (only a sent message leaves the page).
- [x] **Requirements list for the owner** (in PROGRESS.md, Part 2) (accounts and decisions needed before go-live): Vercel account, GitHub repo (private or public), the email-API account + key, the domain choice (below).

## 3. Domain decision + pre-launch testing (local)
- [x] **Domain decision:** free `<name>.vercel.app`, a student domain (GitHub Student Developer Pack; check the current offer and renewal price), or buy `.in` / `.dev`. Prepare the one-line change to `const SITE` in `astro.config.mjs`.
- [x] (automated; owner's phone check pending) Full regression on `npm run build && npm run preview:headers`: intro, light/dark, Vesper, tomb, chat, news, message form, every page, phone. Zero CSP violations from the site.
- [x] **Lighthouse locally** (Chrome DevTools against the preview): Performance ≥ 95, Accessibility 100, Best Practices 100, SEO 100. Fix what it finds.
- [x] Re-run the Phase 7 security pass locally (headers, the XSS payload round incl. the message form, traversal paths).
- [x] Brief §14 acceptance checklist, a first pass.

## 4. Photo (when the owner has it)
- [x] Pick and crop → `src/assets/portrait.jpg` (the hero picks it up; Vesper rises from behind it). Originals in `src/assets/photos/`, never in `public/`.
- [x] Check the published image carries no GPS / EXIF data (inspect the built `.webp` in `dist/_astro/`).
- [x] Use the portrait as the JSON-LD `image` in `Base.astro` instead of the OG card.

## 5. Go live (only after the photo; owner says when)
- [x] Push to GitHub (owner confirms repo name + visibility). No secrets in the repo.
- [x] Deploy to Vercel from `main`; set env vars (message delivery key). Domain connected; `const SITE` updated.
- [x] **Live headers:** securityheaders.com (target A+), `curl -I https://<domain>/`, DevTools console clean. HSTS `preload` only once the domain is final.
- [ ] Security pass again on the live URL (headers on every route incl. `/news.json` and `/api/message`, payload round, traversal).
- [ ] **Google Search Console:** property → HTML tag → `seo.googleSiteVerification` (`src/data/site.ts`) → redeploy → verify → submit `sitemap-index.xml` → request indexing.
- [x] **Share preview:** LinkedIn Post Inspector on the live URL.
- [ ] **Lighthouse** on the live URL.
- [ ] **Backlinks (owner):** site URL on LinkedIn (Contact info + Featured), GitHub (profile website + README), TryHackMe, Credly.
- [ ] Brief §14 acceptance checklist, last pass.

## Later (not planned, only when asked)
- 2026 facts, once the reporting is consistent (check current sources first).
- Writeups: switch `features.writeups` on with the first post.
- Diwali dates after 2030 (`src/lib/vesper/lines.ts`).

## Constraints (whole phase)
- Hard rules in CLAUDE.md still apply (golden rule, textContent, strict CSP, reduced motion, sentence case, one icon set).
- The site must keep working as a static site if both functions are down: news says "the paper didn't come", the form points to the email.
- `npm run check`, `npm test` and `npm run build` must pass before handing over each part. Stop after each part for the owner to test.
