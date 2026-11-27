# Phase 8: finish Phase 7, go live (deploy), launch checks

**Status:** planned, not started. Written 2026-11-27 at the end of the Phase 7 chat.
**Replaces:** "Phase 5 part 2". Everything left over from Phase 5 is here, plus what Phase 7 handed on.
**Model:** Sonnet 5.5 for most of it (deploy, Search Console, Lighthouse, copy). Switch to Opus 5.5 for step C (the two server functions + the build guard), the one part with real engineering risk.
**Branch:** `phase-8`, created from `main` once `phase-7` is merged.

Read first: CLAUDE.md, docs/DECISIONS.md (§14 headers/SEO, §16 Phase 7), PROGRESS.md.

---

## A. Close Phase 7 (owner, before anything else)
- [ ] Owner tests Phase 7 in a real browser (`npm run build`, `npm run preview:headers`, http://localhost:4322). Checklist in PROGRESS.md → Phase 7 → "What to test".
- [ ] Owner approves or edits the copy:
  - 74 skill explanations (`WHAT` in `src/data/skills.ts`)
  - certification / badge / course hover lines (`src/data/explain.ts`)
  - phone-model roasts (`phoneFact` in `src/lib/roasts.ts`)
  - phish pool (`src/lib/phish.ts`)
  - 30 facts (`src/lib/vesper/facts.ts`)
  - Vesper's new lines: CR7, "too bright. going under." / "…is it safe?", the tomb's light-mode greeting, the betrayal pair, "hmm. lemme give you access." / "done. you're in. don't touch anything.", "extra, extra.", the did-you-know pointers, the small-talk answers, the 7th-place line.
- [ ] Decide: keep the light-mode eye peeks in the tomb slit (`CRACK_PEEKS` in `director.ts`)?
- [ ] Decide: should the newspaper headline he reads after 45s of lurking become ask-only (tomb chip + Ctrl+K only), like the facts?
- [ ] Merge `phase-7` into `main` (only after the owner says it's good).

## B. Photo (owner brings it)
- [ ] Pick and crop from the shoot → `src/assets/portrait.jpg` (the hero picks it up; Vesper rises from behind the real photo). Originals in `src/assets/photos/`, never in `public/`.
- [ ] Check the published image carries no GPS / EXIF data (inspect the built `.webp` in `dist/_astro/`).
- [ ] Use the portrait as the JSON-LD `image` in `Base.astro` instead of the OG card.

## C. Server pieces (Opus): the only non-static parts of the site
Both run on Vercel next to an otherwise static site, via `@astrojs/vercel`. Every page stays prerendered.
- [ ] **Add the adapter** and confirm every page still prerenders. Update `scripts/check-dist.mjs` to scan the adapter's output (`.vercel/output/static` as well as / instead of `dist/`), so the CSP guard still covers every page. `npm run build` must still pass.
- [ ] **Live news:** `/news.json` becomes a function. Fetch the feeds (`src/lib/news.ts`, per-feed timeout ~5s, Hobby limit ~10s), keep the "links must stay on the feed's own site" rule, respond with `Cache-Control: s-maxage=3600, stale-while-revalidate=86400`. Headlines are then at most ~1 hour old with no rebuilds. Remove `.github/workflows/daily-news.yml` once it works (or keep it as a fallback).
- [ ] **Message box:** `/api/message` (the footer form already posts JSON there).
  - Re-validate with `checkMessage` (`src/lib/message.ts`); honeypot → pretend success.
  - Rate-limit per IP (e.g. 1 a minute) without storing IPs long-term.
  - Deliver to the owner's inbox (an email API such as Resend, key in Vercel env vars) or a private store. Never log message bodies.
  - Return 200 / 400 / 429; the form already handles each.
- [ ] Tests for both handlers (validation, rate limit, off-site news links dropped).
- [ ] Recheck `/how-did-i-know` "what the site never does" still holds (only a sent message leaves the page).

## D. Domain + deploy
- [ ] **Domain decision:** free `<name>.vercel.app`, a student domain (GitHub Student Developer Pack; check the current offer and renewal price), or buy `.in` / `.dev`. Then change `const SITE` in `astro.config.mjs` (one line) and rebuild.
- [ ] **Deploy to Vercel** from `main`. `npm run build` must pass `check-dist`.
- [ ] Set env vars (message delivery key). If staying on daily rebuilds instead: create a Deploy Hook and add it as the GitHub secret `VERCEL_DEPLOY_HOOK`.

## E. Launch checks
- [ ] **Live headers:** securityheaders.com (target A+), `curl -I https://<domain>/`, DevTools console clean (no CSP violations from the site). Consider HSTS `preload` only once the domain is final.
- [ ] Repeat the Phase 7 security pass on the live URL: headers on every route incl. `/news.json` and `/api/message`, the XSS payload round (404 path, intro name, chat, Ctrl+K, message form), traversal paths → 404.
- [ ] **Google Search Console:** add property (URL prefix) → HTML tag → paste the token into `seo.googleSiteVerification` (`src/data/site.ts`) → redeploy → Verify → submit `sitemap-index.xml` → request indexing on the homepage.
- [ ] **Share preview:** LinkedIn Post Inspector on the live URL (OG card).
- [ ] **Lighthouse** (brief §12): Performance ≥ 95, Accessibility 100, Best Practices 100, SEO 100.
- [ ] **Backlinks (owner):** site URL on LinkedIn (Contact info + Featured), GitHub (profile website + README), TryHackMe, Credly.
- [ ] Brief §14 acceptance checklist, last pass.

## F. Content (owner provides)
- [ ] **Case study pages:** fill Vantage, Argus, TrustVox (brief §7): problem, setup, architecture diagram, the incident / log, what broke, lessons. Code blocks are Prism (classes only, CSP-safe).

## Later (not planned, only when asked)
- 2026 facts, once the reporting is consistent (check current sources first).
- Writeups: switch `features.writeups` on with the first post.
- Diwali dates after 2030 (`src/lib/vesper/lines.ts`).

## Constraints (whole phase)
- Hard rules in CLAUDE.md still apply (golden rule, textContent, strict CSP, reduced motion, sentence case, one icon set).
- The site must keep working as a static site if both functions are down: news says "the paper didn't come", the form points to the email.
- `npm run check`, `npm test` and `npm run build` must pass before handing over.
