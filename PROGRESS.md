# Progress log

One chat per phase. At the start of each new chat, paste the "Start prompt" for that phase.
Decisions live in [docs/DECISIONS.md](docs/DECISIONS.md). The original brief is [portfolio-build-prompt.md](portfolio-build-prompt.md).

| Phase | Status | Model | Chat |
|---|---|---|---|
| 1. Foundation + static homepage | **done** | Opus 5.5 | planning chat |
| 2. Intro engine + readable reveal | not started | Opus 5.5 | new chat |
| 3. Keeper character | not started | Opus 5.5 | new chat |
| 4. Live terminal, companion, extras | not started | Sonnet 5.5 | new chat |
| 5. Case pages, SEO, security headers, deploy | not started | Sonnet 5.5 | new chat |

Switch models with `/model` before sending the start prompt.

**Combining:** Phases 2 and 3 are heavy, so keep them in separate chats. Phases 4 and 5 are lighter and can share one Sonnet chat (run 4, test, then 5). Small fixes for a phase go in that phase's chat, not a new one.

---

## Phase 1: Foundation + static homepage

**Goal:** a real Astro project with the final structure, design tokens, fonts, background and a static, indexable homepage that works with JS off.

**Done (2026-11-26):**
- Node upgraded to v26.13.1 LTS; Astro 7.4.13 + TypeScript strict; git repo initialised (no commits yet).
- Design tokens (`src/styles/tokens.css`), base styles, self-hosted fonts (Fragment Mono, Familjen Grotesk variable, Martian Mono variable with `wdth`).
- Background: dot grid, radar sweep, rings; all stop under reduced motion.
- Base layout with title, description, canonical, OG/Twitter tags, Person JSON-LD, skip link, hidden source comment.
- Homepage: header (résumé button), greeting line, name, intro, status row, case files (from the `cases` collection), experience, contact footer with Lucide + Simple Icons (local LinkedIn icon).
- Content collections: `cases` (3 placeholder files), `writeups` (empty, auto-hidden).
- Basic `/cases/[id]` pages so homepage links work (full design in Phase 5).
- `astro check`: 0 errors. `npm run build`: passes, no inline scripts or styles in output.

**Not done / known issues:**
- Contact email is set in `src/data/site.ts`. The footer sign-off is title case at the owner's request (an exception to the sentence-case rule).
- Experience (AGH = Aptitude Guru Hem, plus CodeKrafters), Credly URL and case stacks filled from the owner's résumé.
- Hero has an ID-card photo slot showing an "AS" monogram. Owner will add a photo later at `src/assets/portrait.jpg`; it's picked up automatically.
- `public/resume.pdf` added by the owner. It includes the phone number; owner was told it will be public.
- TrustVox summary, stack and setup section rewritten from its README (reward points, three roles, RLS, Groq). Note: the README says **Groq**, the résumé says "Grok API"; the site uses Groq.
- Achievements are stored in `src/data/site.ts` (`achievements`); the homepage row is built in Phase 2.
- Domain in `astro.config.mjs` is a placeholder (`aatheswaran.dev`).
- Build prints a harmless "writeups collection is empty" warning until the first writeup exists.
- `[data-greeting-name]` and the hidden `replay intro` button are hooks for Phase 2.

---

## Phase 2: Intro engine + readable reveal

**Start prompt (paste into a new chat on Opus 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 2 on the `phase-2` branch (already created). Build the intro engine and readable reveal exactly as DECISIONS.md §3–4 describe, using a simple placeholder keeper (Phase 3 replaces it). Write unit tests for every probe. Also add the homepage achievements row from DECISIONS.md §8. When done, run the dev server, tell me what to test, and update PROGRESS.md.

## Phase 3: Keeper character

**Start prompt (Opus 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 3: the keeper character from DECISIONS.md §2. Build it as a reusable component with the expressions and talking jaw, replace the Phase 2 placeholder, run the dev server, and update PROGRESS.md.

## Phase 4: Live terminal, companion, extras

**Start prompt (Sonnet 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 4: the live terminal easter eggs (§5), the homepage companion (§6), and the brief's §9 extras (toasts, console message, idle title, 404). Run the dev server and update PROGRESS.md.

## Phase 5: Case pages, SEO, security, deploy

**Start prompt (Sonnet 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 5: case study pages, writeups auto-enable, SEO, CSP and security headers (including the hashed no-flash inline script), security.txt, and Vercel deploy, per the brief §7, §8, §10–12. Update PROGRESS.md.
