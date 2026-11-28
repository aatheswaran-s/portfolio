# Progress log

One chat per phase. At the start of each new chat, paste the "Start prompt" for that phase.
Decisions live in [docs/DECISIONS.md](docs/DECISIONS.md). The original brief is [portfolio-build-prompt.md](portfolio-build-prompt.md).

| Phase | Status | Model | Chat |
|---|---|---|---|
| 1. Foundation + static homepage | **done** | Opus 5.5 | planning chat |
| 2. Intro engine + readable reveal (+ certifications, TryHackMe) | **done** | Opus 5.5 | phase-2 chat |
| 3. Keeper character (Vesper) | **done** (merged into `main`) | Opus 5.5 | phase-3 chat |
| 4. Live terminal, Vesper lurking + tomb chatbot, extras | **done** (owner tested, merged into `main`) | Opus 5.5 | phase-4 chat |
| 5. Case pages, SEO, security headers, deploy | **Part 1 done; the rest moved to Phase 8** ([docs/PHASE-8.md](docs/PHASE-8.md)). Part 1 done + owner tested + merged into `main` (SEO, CSP + headers, security.txt). **Part 2 NOT done, on hold until Phase 6:** case pages, domain, deploy, live headers, Search Console, backlinks, Lighthouse (see "Phase 5 leftovers" below) | Opus 5.5 | phase-5 chat |
| 6. Skills section, section entrances, Vesper upgrades, background, type | **done** (owner tested, merged into `main`). Plan: [docs/PHASE-6.md](docs/PHASE-6.md), decisions: DECISIONS §15 | Opus 5.5 | planning chat |
| 7. Light mode + Vesper in the tomb, "spot the phish", boxed sections, entrances, back buttons, hover explanations, scythe, "did you know", news, message box, certificates | **done** (owner tested + approved the copy, merged into `main` 2026-11-27). Plan: [docs/PHASE-7.md](docs/PHASE-7.md), decisions: DECISIONS §16 | Opus 5.5 | phase-7 chat |
| 8. Case studies → server setup (local) → domain + pre-launch tests → photo → go live (replaces "Phase 5 part 2") | planned: [docs/PHASE-8.md](docs/PHASE-8.md). No push / deploy until the photo is in | Sonnet 5.5 (Opus 5.5 for part 2, the server functions) | new chat |

Switch models with `/model` before sending the start prompt.

**Combining:** Phases 2, 3 and 4 are heavy, so keep each in its own chat. Phase 5 runs on its own in a Sonnet chat. Small fixes for a phase go in that phase's chat, not a new one.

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
- TrustVox summary, stack and setup section rewritten from its README (reward points, three roles, RLS, Grok API). The owner confirmed it is **Grok** (xAI), as on the résumé, not Groq.
- Achievements are stored in `src/data/site.ts` (`achievements`); the homepage row is built in Phase 2.
- Domain in `astro.config.mjs` is a placeholder (`aatheswaran.dev`).
- ~~Build prints a harmless "writeups collection is empty" warning until the first writeup exists.~~ Fixed in Phase 5 part 1.
- `[data-greeting-name]` and the hidden `replay intro` button are hooks for Phase 2.

---

## Phase 2: Intro engine + readable reveal

**Start prompt (paste into a new chat on Opus 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 2 on the `phase-2` branch (already created). Build the intro engine and readable reveal exactly as DECISIONS.md §3–4 describe, using a simple placeholder keeper (Phase 3 replaces it). Write unit tests for every probe. Also add the homepage achievements row from DECISIONS.md §8. When done, run the dev server, tell me what to test, and update PROGRESS.md.

**Done (2026-11-26, branch `phase-2`, not committed yet):**
- **Probes** (`src/lib/probes/`), pure and injectable, each returns `null` rather than guess: `os` (UA + iPad fix + Win 10/11 via client hints; plain `Windows` on Firefox/Safari), `gpu` (WebGL high-performance + WebGPU vendor/arch; hybrid `Intel Iris Xe + NVIDIA (lovelace)`; software rendering flagged; Firefox's "or similar" strings rejected), `battery` (100% + charging skipped), `hardware` (threads skipped on WebKit; memory as "at least N GB"), `browser` (Chrome only when the brand says "Google Chrome"), `time`, `referrer`, `behaviour` (pointer, decision time, hesitation, name typing incl. autofill/paste/backspace/stare, tab-away tracker), `visits`, `privacy` (GPC, webdriver), `injection`.
- **Roasts** (`src/lib/roasts.ts`): every probe → terminal command + output, dossier rows, optional keeper line. Copy from DECISIONS §4. Wazuh alerts (100420 visitor, 31106 injection).
- **Sequencer** (`src/lib/sequencer.ts`): all timing in one place: ×4 fast-forward on click, instant typing under reduced motion, abort on skip / Esc, tab completion.
- **Storage** (`src/lib/storage.ts`): seen flag, cleaned name, visit count (once per tab session), last visit, owner flag. Works with storage blocked.
- **Intro** (`src/components/intro/`): landing (keys 1/2 scoped to the screen, keeper smirks/sus on hover), fast lane (~1.9s to the button), name screen (redacted `Name ▒▒▒▒` in the subject file, easter eggs, `recruiter` → fast lane, injection alert), reveal with keeper + bubble | terminal | subject file, act 1 device, act 2 behaviour, alert, act 3 (`y`/`n`, reflex test with one retry, typing test, paste roasted), verdict, `continue ↵`, glitch into the homepage. Greeting `hi, <name>` / `welcome back, <name>` / `hi, there`; `replay intro` in the footer works.
- **No-flash:** one static inline script in `index.astro` (head slot added to `Base.astro`) adds `js` + `intro-pending` before first paint; a 4s fallback unhides the page if the module never loads. The overlay itself is only ever created by JS.
- **Placeholder keeper** (`src/components/keeper/`): simple SVG in a `<template>`, controlled through `data-expr` / `data-talking` / `data-eyes`. That attribute contract is documented at the top of `Keeper.astro`; Phase 3 should keep it. Eyes and the `observing` dot share the `observe-pulse` keyframes and are re-synced on mount.
- **Achievements band** (`src/components/Achievements.astro`) between the hero and case files: 5 across, 3 at ≤980px, 2 on phones.
- **Tests:** Vitest added (`npm test`). 146 tests, every probe covered plus firstName, storage, sequencer, roasts. `astro check` 0 errors, build passes.
- Intro JS: 14.7 KB gzipped (target ~15 KB). Only one executable inline script in `dist/`.
- Verified end to end in headless Chrome (desktop 1440 + phone 375): full scan, recruiter via `2`, `recruiter` as a name, `<script>` as a name, skip, return visit, JS off. No console errors.

**Decisions made in this phase (small, worth knowing):**
- `firstName` now drops whole tags first, so `<script>` → empty → `visitor` (the brief's acceptance check). Before, it came out as "Script".
- `Asia/Calcutta` (what Chrome reports for India) counts as home, so Indian visitors don't get "hello from chennai".
- Invented short keeper lines where DECISIONS had none: name screen prompt, act 1 opener, after the alert, reflex/typing results, early click, give up. All in `flow.ts` / `roasts.ts`, easy to edit.
- Comments under commands are left out: the keeper says the roast (DECISIONS §3 allows this).
- iPadOS, ChromeOS, Samsung Internet and Windows-older-than-10 print but get no roast (no copy for them yet).
- The 8-command cap from the brief doesn't apply; the three acts replace it.

**Round 2 (same day, after the owner's first test, DECISIONS §9):**
- Keeper named **Vesper** (name tag on his bubble).
- Much faster: name → act 3 in ~22s (was ~60s). Recruiter short version ~6s.
- Programme announced first (`1. your machine · 2. how you behaved · 3. a little test`), act shown in the terminal bar.
- Act 1 is one `neofetch --off` block with the whole config; Vesper voices only the 2 juiciest lines (weighted).
- Act 2 trimmed: dropped "clicked with", normal decision time, "first login". Name typing now includes speed (WPM only for 5+ letters).
- Typing test (`aatheswaran is hired`) removed. Act 3 is only the optional reflex test.
- Tab switch is called out live the moment they come back ("you skipped me? mid-sentence? disrespectful."), escalating on repeats, and logged in act 2.
- Name refusal: nudges at 8s/18s pointing at the Name row, empty Enter → "fine. keep your secrets.", last chance before the verdict ("…don't you.").
- Entrance: Vesper cuts in front of the options ("wait. where do you think you're going?").
- Recruiters: Vesper gets nervous, offers "play the 20-second version" or "just show me the work".
- Returning visitors: greeting shows when they were last here (`welcome back, Sam. last here yesterday, 11:40 pm.`).
- Lazy loading: returning visitors download 2.8 KB gz of JS; the intro (14.6 KB gz) loads only when it plays.
- Placeholder poses via `data-pose` (away/idle/block/point/peek/lean/hide). Phase 3 draws them properly.
- 153 tests, `astro check` clean, build passes, headless Chrome run of every path with no console errors.

- `edge://gpu` check: the owner's Edge really runs on Microsoft Basic Render Driver (WebGL software only). Detection was correct.

**Round 3 (2026-11-27): certifications + TryHackMe (DECISIONS §11):**
- `src/data/credentials.ts`: all 11 Credly badges from the public Credly JSON; images in `src/assets/badges/credly/`.
- `src/data/tryhackme.ts`: snapshot from the owner's saved TryHackMe pages: Top 1%, Diamond league, 295-day best streak, 37/139 badges, 1,524 events, 3 paths, the 2026 activity calendar, and all 37 badges with rarity. Images in `src/assets/badges/tryhackme/`.
- Homepage order: hero → achievements → **certifications** → case files → **TryHackMe** → experience.
- Certifications: Security+ and ACE as full rows (badge, what it proves, valid until, verify on Credly), the other 9 Credly badges as a compact strip.
- TryHackMe card: 6 stats, activity calendar (pure CSS grid, no inline styles), 12 featured badges rarest first, "all 37 badges" in a `<details>`. No JS.
- Achievements row updated: "270-day streak" → "295-day best streak" (TryHackMe's number; current streak is 0, so never call it current).
- Badge images are optimised by Astro to WebP (~89 KB total) and lazy-loaded.
- Raw TryHackMe page saves live in `src/assets/badges/thm/`, which is **git-ignored** (logged-in pages may contain account data). Refresh: save the pages again, ask Claude to "refresh THM".
- Featured badges are hand-ranked (Phase 4, owner: "hard to get, or cool as hell"): `featuredOrder` in `src/data/tryhackme.ts`, hardest first, with a one-line reason each. Easy single-room badges stay in "all 37 badges".

**Not done / known issues:**
- `continue ↵` appears after the verdict, but the live terminal (§5 easter eggs + "ask Vesper", §9) is Phase 4.
- Fonts: Vite inlines a few small font files as `data:` URIs in the CSS (from Phase 1). Phase 5's CSP needs `font-src 'self' data:`, or set `vite.build.assetsInlineLimit: 0`.
- CSP hash for the inline script and the CI check for other inline scripts are Phase 5.
- Run tests from PowerShell or `E:\PORTFOLIO`. From Git Bash with a lowercase `/e/` path, Vitest loads twice and every file fails with "reading 'config'".
- The reflex delay uses `Math.random`; that's fine, it isn't about the visitor.

## Phase 3: Keeper character

**Start prompt (Opus 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're starting Phase 3: Vesper, the keeper character from DECISIONS.md §2 and §9. Build him as a layered SVG with skeleton eyes that track, a mouth that moves properly, hands, and every pose and expression in the `Keeper.astro` contract (data-expr / data-pose / data-eyes / data-talking). Replace the Phase 2 placeholder, keep him light (one inline SVG, CSS only, ~6–10 KB gz), run the dev server, and update PROGRESS.md.

**Done (2026-11-27, branch `phase-3`, not committed yet):**
- **Branch note:** `phase-3` was created from `phase-2`, not `main`, because Phase 2 isn't merged into `main` yet. Merge `phase-2` first, then `phase-3` (or just `phase-3`, which contains both).
- **Vesper** (`src/components/keeper/Keeper.astro`): one inline SVG in the same `<template>`, comic ink style. Pointed hood with halftone + blue rim light, tattered robe, tattered mantle, hem wisps; crimson skull (shadow, halftone, highlight, crack, cheekbones, nasal cavity, upper teeth) with a **separate jaw**; dark sockets with **red pin pupils**; brow ridges; **skeletal hands** (segmented finger joints) gripping the scythe staff and the lantern ring; original scythe (crescent blade, back spike, blue engraving, bound staff); lantern with a blue flame + glow.
- **Eyes** (`keeper.ts`): follow the mouse, look at the caret of the name field while typing, and look at the Name row while pointing. Pulse with the `observing` dot as before. Reflex test: dark = pupils gone, flash = big glare.
- **Mouth:** six jaw shapes (closed, pressed m/b/p, small, mid, wide a, round o/u). The bubble calls `keeper.mouth(char)` for every typed character; it changes shape at most every 70ms and closes on spaces and punctuation, so it reads as talking, not flickering.
- **Poses** (`data-pose`): `idle` · `away` · `peek` (head + fingers over a panel edge) · `duck` (gone behind the edge, fingers stay) · `block` (scythe swung across the options) · `point` (owner's idea: the lantern vanishes in a blue puff, the scythe moves to his left hand, and his right hand points a bony finger at the Name row; the angle comes from where the row really is, so it works at every breakpoint; the lantern comes back after) · `lean` (leans in to read; lantern keeps hanging straight) · `hide` (crouched behind the edge, trembling, eyes darting, sweat drop).
- **Expressions** (`data-expr`): idle, sus, smirk, angry, laugh, surprised via brow ridges, socket squash, pupil glow, jaw and head tilt.
- **Moods** (`data-mood`, derived): angry/sus → menacing (hood shadow drops over the eyes, glow up, lantern flickers faster) · laugh/smirk/surprised → funny (lantern swings faster) · `hide` → nervous (always wins).
- **Duck and pop up:** when the tab is hidden he ducks behind the edge; when the visitor comes back he pops up with an overshoot (right as "you skipped me?" plays).
- Landing: he now peeks over the edge after "connection established", then cuts in (`block`). The only change to the intro script; the flow is otherwise untouched.
- Under `prefers-reduced-motion`: no animations, no transitions, no eye tracking (verified: 0 running animations).
- **Contract** additions are documented at the top of `Keeper.astro`: `duck` pose, `data-mouth`, `data-mood`, `--gx/--gy/--arm`, and `KeeperCtl.mouth()`. Phase 4 can reuse the same template for lurking + the tomb.
- **Weight:** Vesper SVG 2.5 KB gz + CSS 1.6 KB gz = **4.1 KB gz** (target 6–10). Intro JS 15.7 KB gz (was 14.6). Intro + Vesper ≈ 20 KB gz, under the 25 KB budget.
- **Tests:** `tests/keeper.test.ts` (visemes, moods, gaze limits, pointing-arm clamp). 163 tests pass, `astro check` 0 errors, build passes.
- Verified in headless Chrome at 1440×900 and 390×844: landing peek → block, name screen lean, 8s nudge point, eye tracking (cursor + field), reveal talking (jaw shapes seen changing), tab hidden → duck → pop up, recruiter hide, reduced motion. No console errors.

**Fixed on the way (Phase 2 bug):** on phones the stage was held to the screen height, so once the subject file filled up during the reveal it slid up over the bottom of the terminal. The stage now grows and the overlay scrolls (`intro.css`, ≤760px).

**Not done / known issues:**
- On phones (64px wide) the expressions are small; poses still read. The bubble carries the words there.
- Owner may want to tweak colours/proportions after seeing him in a real browser; the shapes are all in one file.

## Homepage additions: education, off-duty, scroll reveal

**Done (2026-11-27, branch `homepage-education`, merged into `main`):** see DECISIONS §12.
- **Education** after experience (`$ cat ./education`): B.Tech CSE, SRMIST Ramapuram, 2023–2027, CGPA 9.32, from the résumé (LinkedIn needs a login). `Experience.astro` now takes `id` / `command` / `items`.
- **Off-duty** at the bottom (`$ cat ./off-duty`): cricket (fast bowler, division cricket), football (defender), guitar. `Hobbies.astro`, data in `site.ts`.
- **Scroll reveal** (`Reveal.astro` + `.rv/.in` in `global.css`): labels, rows, band items, card parts and the footer fade + slide up as they enter, side-by-side items staggered. Nothing hidden without JS or under reduced motion. The hero never animates.
- A pure-CSS `animation-timeline` version was tried first and dropped (too subtle, and it left the last footer line half-faded).

## Phase 4: Live terminal, Vesper lurking + tomb chatbot, extras

**Start prompt (Opus 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md and PROGRESS.md. We're doing Phase 4 on the `phase-4` branch. `main` now has Phases 1–3 plus the homepage additions (education, off-duty/hobbies, scroll reveal; DECISIONS §12), so first merge `main` into `phase-4` (if `phase-4` doesn't exist, create it from `main`) and tell me if anything conflicts. Reuse Vesper from Phase 3 as-is (the `Keeper.astro` template + `mountKeeper`, contract at the top of `Keeper.astro`); don't redraw him. Build: the live terminal easter eggs (§5), Vesper's lurking mode and the tomb help-chatbot with `v3sper`, suggested-question chips, section pointers and the lurk toggle (§9, §10; §10 replaces §6), and the brief's §9 extras (toasts, console message, idle title, 404). Section pointers must cover every homepage section, including the new education and off-duty ones (a fast-bowler / defender / guitar line or two), and must play nicely with the scroll reveal in `Reveal.astro` (point after a section has revealed, don't fight its `.rv/.in` classes). Draft the 20–30 jokes and the per-section lines for my approval first, then build. Keep it lazy-loaded and light. Run the dev server and update PROGRESS.md.

**Done (2026-11-27, branch `phase-4`, not committed yet):**
- **Branch:** `main` merged into `phase-4` (fast-forward to `8d70bc6`, no conflicts).
- **Copy approved by the owner before building** (DECISIONS §13): 26 jokes, per-section lines for every homepage section incl. education + off-duty, chatbot answers, and an expression/pose for each line. Owner change during the phase: **he lurks for the first 2.5 minutes of every visit**, not just the first.
- **Shared answer bank** (`src/lib/vesper/`, pure + tested): `jokes.ts` (deck: each joke once, then "i'm out", reshuffle), `lines.ts` (section pools, arrival, excuses, reminder), `answers.ts` (keyword matcher + chips + targets), `shell.ts` (live terminal), `geometry.ts` (margin lanes, edge spot).
- **Live terminal** (`src/components/intro/live.ts`): after the verdict the prompt goes live, with ↑/↓ history. Every §5 command: help, ls, ls -la, cat about.txt / resume.pdf / .secrets / .keeper, ls case-files, whoami, history, nmap, sudo hire-me (opens mail), sudo su / -i, rm -rf /, vim (stuck until `:q`; Esc doesn't skip the intro while in vim), ping keeper, coffee, matrix, hack, thanos, fortune, date, uptime, clear, exit. Anything else is tried as "ask Vesper" before `command not found`. An answer that goes somewhere ("projects") closes the intro, scrolls there and Vesper points at it. Vesper reacts with the agreed expressions. The shell is a separate chunk, only downloaded when the terminal goes live.
- **Vesper on the site** (`src/components/companion/`): the Phase 3 keeper is not redrawn. Small additions in `keeper.ts`: `pointAt(el)` and mirroring for the right margin (documented in the contract).
  - *Lurking:* in the side margins (≥100px, ~1366px+ wide), mirrored on the right. On narrower screens he peeks over the bottom-left screen edge and rises out of the corner to talk. He drifts every ~10s, lags behind fast scrolls, points at each section once (only after its `.rv` item has `.in`, never touching those classes), one line per 6s, and says the résumé, "still scrolling?" and idle-30s lines.
  - *Leaving:* after 2.5 minutes of visible time (paused while the tab is hidden or the intro is on) he gives an excuse, says the tomb/`v3sper` reminder, glides home and ducks into the tomb.
  - *The tomb:* a stone button bottom-right. His face peeks out when he's home. Clicking it (or his face), or typing `v3sper` outside text fields, opens the chat; he rises behind the stone. Chips, a free-text box, the lurking switch (persists) and "go home, vesper". Esc closes it and focus returns to the tomb. Screen readers get each answer once via a live region (not letter by letter).
- **Extras** (`extras.ts`, every page): toasts for copying the email and clicking the résumé; `⚠ session idle…` title while the tab is hidden; a console message with ASCII name, the security.txt pointer and `hireMe()`.
- **404** (`src/pages/404.astro`): `> target not found. nice recon though.`, the requested path, `cd ~` / `ls case-files`, and a Vesper laughing "this page is deader than me." Works without JS (the text is static). No tomb there.
- **Loading:** the extras plus a tiny loader run on every page (~2.7 KB gz incl. Vite's preload helper). The companion (7.2 KB gz) + answer bank (4.2) + jokes (1.4) load with `requestIdleCallback` after the page is idle, and after the intro if it plays. The live terminal's shell chunk (2.6 KB gz) loads only when the terminal goes live. Intro JS unchanged (15.5 KB gz).
- **Tests:** `tests/vesper.test.ts` (jokes deck, every chip, topic matching, eggs, every terminal command incl. vim and rm, section pools, geometry). 207 tests pass, `astro check` 0 errors, `tsc` clean, build passes.
- **Verified in headless Chrome** (desktop 1440×900, phone 390×844, reduced motion): arrival, section pointers (hero, achievements, certs, case files, off-duty, education), right-margin mirroring, phone corner, chat (chips, typed questions, joke, about, certs → scroll + point), the full 2.5-minute exit, staying home on the next page of the same visit, the switch persisting, both toasts, 404, case page, the intro's live terminal end to end. No console errors.

**Round 2 (same day, owner feedback):**
- **Header** (`Header.astro`, `nav.ts`): sticky bar, monogram brand, five grouped links (About · Credentials · Work · Experience · Contact, DECISIONS §13), active group underlined while scrolling, clicked link stays lit, phone menu (Lucide menu/x icons, closes on pick / Esc / outside click). Added anchors `#about` (hero), `#experience`, `#education`; `scroll-padding-top` clears the bar (`--header-h`).
- **Wandering flight** (`flightPath` in `geometry.ts`, played with Web Animations in `body.ts`): curved random paths with a wobble and a lean, kept in his margin unless he's crossing over. He wanders every 5–9s. A resize mid-flight cancels the old flight.
- 211 tests (flight path: in bounds, exact ends, not straight, deterministic per seed). Verified in headless Chrome at 1887×940 and 390×844.

**Round 3 (same day, owner feedback):**
- **Bug (Phase 4):** after "replay intro", Vesper was invisible on the landing. Two Vespers on one page (the lurking one and the intro's) shared SVG ids, so the intro's copy used the hidden one's clip path. `mountKeeper` now gives each mount its own ids (`uniqueIds` in `keeper.ts`). A first visit was never affected.
- **Stale comments:** if you scroll the thing he's talking about out of view, he stops mid-line, and the next section gets its turn after ~1.5s instead of 6s. Flights toward a target are more direct (`flightPath(…, wander)`), and he gives up mid-flight if the target leaves the screen.
- Astro's dev toolbar (dev only, the pill at the bottom of the page) is turned off in `astro.config.mjs`; it sat over the tomb and looked like part of the site.

**Round 4 (same day): the extras the owner picked (DECISIONS §13):**
- **Secrets tracker** (12, toast on each find, list in the tomb), **poke Vesper**, **reactions** (case hover, text selection, fast scroll, read everything, konami), **night + seasons** (`?season=halloween|diwali|december` to preview), **Ctrl/⌘+K jump bar**, **`/how-did-i-know`** page (15 signals, API, where it works, how to block it).
- New files: `src/lib/vesper/{secrets,palette}.ts`, `src/components/companion/{found,toast}.ts`, `src/components/{nav,palette}.ts` + `palette.css`, `src/data/disclosure.ts`, `src/pages/how-did-i-know.astro`. Anchors added: `#off-duty`.
- Eager JS on every page is now ~5 KB gz (loader, extras, secrets/toast, preload helper); the companion chunk is 9.5 KB gz + answers 2.8 KB gz after idle; the jump bar 1.6 KB gz on first use.
- 222 tests (secrets storage incl. hand-edited values, seasons incl. Diwali dates, moods, jump-bar matching, shell secret flags, `man`). Verified in headless Chrome: Ctrl+K → "projects" → Enter scrolls to work; konami; five pokes and the flee; secrets list; Halloween/Diwali lanterns; December snow; 404 secret; the new page.
- Bug found on the way: a few regexes written through a shell heredoc lost their `\b` (became backspace characters). Fixed; `src/` was scanned and is clean.

**Round 5:** "replay intro" moved from the footer to the hero, next to the greeting the intro writes (and `./intro --replay` in the jump bar). Full regression run in headless Chrome before the commit: first visit → live terminal → continue, replay from the hero (Vesper drawn), returning greeting + visit count, jump bar, tomb, every page, phone layout. 17/17 pass, 222 unit tests pass.

**Round 6 (UI flair, owner picked from the suggestions; photo comes later):**
- Featured TryHackMe badges hand-ranked, hardest first (`featuredOrder`).
- `src/components/flair.ts`: section labels type themselves out; achievements + TryHackMe figures count to their value (rankings count *down*: Top 100% → Top 1%, 100th → 7th; parsing in `src/lib/count.ts`, tested); featured badges tilt toward the cursor with a "what it was for" tooltip; a copy button next to the email. All of it waits for the scroll reveal's `.in` and is skipped under reduced motion.
- Activity calendar: every day has a hover title (date + active / rest day). A "longest run" highlight was tried and dropped: the 2026 calendar's longest unbroken run (21 days) contradicts TryHackMe's own 295-day streak, which counts differently.
- Experience + education read like `git log --graph`: branch line, commit dots, and a label per row saying what it is (`internship`, `club (ongoing)`, `degree`; the `tag` field in `site.ts`). Fake commit hashes were tried first and dropped: they meant nothing to visitors.
- Case rows: the stack slides in under the summary on hover / focus (always shown on touch screens).
- Contact: `$ mail -s "let's talk" aatheswaran` line (mailto with subject).
- 226 tests. Checked in headless Chrome at 1600 and 390 wide (no horizontal scroll), reduced motion.

**Round 7 (owner feedback):** glass header bar; ghost button = the one Vesper switch (header + chat footer, "go home" ⇄ "free vesper"); hover + press animations on every row, cell, button and link; "open to work" without "mid-2027"; TrustVox says Grok API. Schooling: the résumé has no school section, so it's waiting on the owner's details.

**Round 8:** intro audited against the brief §5 (all present or changed on purpose; Android phone-model line noted as a deferred upgrade, DECISIONS §13). Fixed the 18s nudge's battery claim. Added Class 12 (Edustar International School, Feb 2023, 74%) to education.

**Round 9: recruiter view** (DECISIONS §13): briefcase toggle + phone menu item + `?r=1` + the intro's recruiter door; TL;DR panel (`src/components/RecruiterBrief.astro`); Vesper behaves and goes home; flourishes off. Inline head script updated (applies the mode before paint). 16/16 browser checks (new visitor with `?r=1`, remembered on the next visit, exit, turning it on while he lurks, intro door, header fit at 1024/860/780). 227 tests.

**What to test in a real browser:**
1. Fresh visit (`localStorage.clear()` in DevTools): play the intro, then type commands in the live terminal (`help`, `nmap`, `vim` then `:q`, `rm -rf /`, `sudo hire-me`, `projects`).
2. On the homepage: watch him point as sections reveal, try `v3sper`, the chips and some free text, and the lurking switch.
3. On a phone (`npm run dev -- --host`): the bottom-left peek, the tomb and the chat.
4. Wait 2.5 minutes for the exit. Or, to skip ahead, run `sessionStorage.setItem('aat_lurk_ms','140000')` and reload.
5. Recruiter view: open `/?r=1` in a private window (no intro, TL;DR on top), then the briefcase in the header to switch it off and on.

**Not done / known issues:**
- **Fixed in Phase 5 part 1.** ~~**Inline script (for Phase 5):** `Reveal.astro`'s script gets inlined by Astro (it's small), so `index.html` has a second inline `<script type="module">` besides the hashed no-flash one. It came from the `homepage-education` merge, not Phase 4. Fix in Phase 5 with `vite.build.assetsInlineLimit: 0` (which also fixes the inlined fonts noted in Phase 2), or hash it too.~~
- `companion.css` (1.7 KB gz) ends up as a normal `<link>` in the page: Astro hoists CSS from dynamic imports. Harmless, and it means no unstyled flash when he appears.
- The idle title was only checked in code (headless Chrome can't hide a tab); test it by switching tabs.
- Between about 1100 and 1365px wide, the margins are too narrow, so he uses the phone-style bottom-left corner on laptops too. If the owner wants him in the margins there, he'd have to shrink below ~70px.
- On phones the corner Vesper sits above the content (z-index) for a few seconds while talking; when peeking it's only his head.
- ~~The `/.well-known/security.txt` the console message points to is Phase 5.~~ Done in Phase 5 part 1.
- ~~Phase 5: add `/how-did-i-know` to the sitemap~~ (done); the 404 has no tomb, so "ask vesper" / secrets are left out of the jump bar there.
- Diwali dates are listed through 2030 (`lines.ts`); add more years later.
- Dev only: `window.__vesper` exposes body/director/tomb for poking from DevTools; it's stripped from the build.

## Phase 5: Case pages, SEO, security, deploy

**Start prompt (part 1, as used):** SEO, security headers, security.txt, writeups held back. Case pages and deploy left for part 2.

**Done, part 1 (2026-11-27, branch `phase-5`, not committed yet):** details and reasons in DECISIONS §14.
- **Writeups held back:** `features.writeups = false` (`src/data/site.ts`). No nav link, homepage section, route, sitemap entry or Ctrl+K entry, and nothing in the HTML. The auto-enable logic is kept and gated: `src/lib/writeups.ts`, `src/components/Writeups.astro`, `src/pages/writeups/[...path].astro`. Both "writeups collection is empty" warnings are gone (quiet loader in `content.config.ts`).
- **SEO:** new homepage title and description; full Person + WebSite JSON-LD; OG/Twitter image generated at build (`/og.png`, `src/pages/og.png.ts`); `@astrojs/sitemap` (home, three cases, `/how-did-i-know`; never 404 or writeups); `robots.txt` with the sitemap; canonical on every page (no query strings); per-page titles/descriptions for `/how-did-i-know` and the cases (`metaTitle` / `metaDescription` frontmatter); Search Console slot `seo.googleSiteVerification`. Domain is one line: `const SITE` in `astro.config.mjs`.
- **Security headers** in `vercel.json`: strict CSP (no `unsafe-inline` for scripts or styles, the no-flash script allowed by `sha256-hi6letAvbl8noH6t4AQSuaDpyClWTat5iaaf673ohzQ=`), HSTS, nosniff, Referrer-Policy, X-Frame-Options, COOP, Permissions-Policy (battery, client hints and clipboard left alone).
- `Reveal.astro` no longer inlined and fonts no longer `data:` URIs (`assetsInlineLimit: 0`). Markdown code uses Prism (Shiki's inline `style=""` would be blocked).
- **Build guard:** `npm run build` now runs `scripts/check-dist.mjs` (fails on any other inline script, stale hash, inline handlers/styles, writeups leaking, expired security.txt). `npm run check:dist` prints hashes. `tests/csp.test.ts` (4 tests) checks vercel.json against `index.astro`.
- `.gitattributes` forces LF: Git had checked files out as CRLF here, which would have made the hash differ on Vercel.
- `/.well-known/security.txt` (RFC 9116): mailto contact, Expires 2027-11-27, Preferred-Languages en, Canonical.
- `npm run preview:headers`: serves `dist/` on :4322 with vercel.json's headers, for testing the CSP locally.
- **Verified:** 231 unit tests, `astro check` 0 errors, build + dist check clean, negative test (planted inline script / onclick / style → build fails). 48/48 browser checks in Chrome against `preview:headers`: full intro + live terminal, scroll reveal, Vesper + tomb chat, Ctrl+K, copy-email toast, returning visit, `?r=1`, every page + 404, phone. Zero CSP violations from the site, no console errors. Battery and high-entropy client hints still readable under the Permissions-Policy.

**What to test in a real browser (part 1):**
1. `npm run build`, then `npm run preview:headers` → http://localhost:4322 (headers applied). Fresh visit (`localStorage.clear()`): intro, live terminal, homepage, tomb, Ctrl+K, copy email. DevTools console: no red CSP errors **from the site** (see the Kaspersky note below).
2. `/?r=1` in a private window, `/how-did-i-know`, the three cases, a bad URL (404).
3. `/og.png`, `/robots.txt`, `/sitemap-index.xml`, `/.well-known/security.txt`. View source on the homepage: no "writeup" anywhere.
4. `npm run dev` still works as before (no CSP in dev).

**Not done / known issues:**
- **Kaspersky on this PC** intercepts local pages, rewrites the CSP and injects its own script, which then logs "Applying inline style violates…" errors. Those are Kaspersky's, not the site's (the source file is `gc.kis.v2.scr.kaspersky-labs.com/…/main.js`). To see a clean console, pause Kaspersky's web protection or test in a browser it doesn't hook.
- Headers can only be checked for real after deploy: securityheaders.com (target A+), and `curl -I https://<domain>/`. Vercel's own `*.vercel.app` domain already sends HSTS.
- ~~`npm audit`: 2 moderate (fflate, inside satori).~~ Fixed: `overrides: { fflate: 0.7.5 }` in package.json (the patched release, same API). `npm audit` = 0; og.png came out byte-identical.
- OG image uses static Martian Mono at normal width (satori can't do the `wdth` axis).
- HSTS has no `preload` yet; add it (and submit to hstspreload.org) only once the real domain is final.
- JSON-LD `image` is the OG card; switch it to the portrait once `src/assets/portrait.jpg` exists.
- Writeups: adding the first post in dev needs a dev-server restart (the quiet loader doesn't watch an empty folder).
- `scripts/check-dist.mjs` reads the writeups flag from `site.ts` with a regex: keep `writeups: true|false` as a plain literal.

### Phase 5 part 2: moved into Phase 8 ([docs/PHASE-8.md](docs/PHASE-8.md))

**Phase 8 replaces this list** (2026-11-27). The checklist below is kept for history; tick things off in PHASE-8.md.

**Phase 5 is only half done.** Part 1 was tested by the owner and merged into `main` on 2026-11-27. Everything in the list below is still open; Phase 5 is finished only when it's all ticked.

The order changed (owner, 2026-11-27): Phase 6 ([docs/PHASE-6.md](docs/PHASE-6.md)) runs next, then possibly the light mode + Vesper-in-the-tomb phase, then part 2, so the deploy and final checks cover the finished site.

**Phase 5 leftovers (do these at the end, in part 2). Owner asked to be reminded:**
- [ ] **Case study pages:** fill Vantage, Argus, TrustVox (brief §7) with the owner's content: problem, setup, architecture diagram, the incident/log, what broke, lessons. Code blocks are Prism (classes only, CSP-safe).
- [ ] **Domain decision:** start free on `<name>.vercel.app`, or a student domain (GitHub Student Developer Pack, free first year; check current offer and renewal price), or buy `.in`/`.dev`. Whatever it is: change `const SITE` in `astro.config.mjs` (one line), rebuild.
- [ ] **Deploy to Vercel** (static, zero config beyond `vercel.json`). `npm run build` must pass `check-dist`.
- [ ] **Check the live headers:** securityheaders.com (target A+), `curl -I https://<domain>/`, DevTools console clean. Then consider HSTS `preload` once the domain is final.
- [ ] **Google Search Console:** add property (URL prefix) → HTML tag → paste the token into `seo.googleSiteVerification` in `src/data/site.ts` → redeploy → Verify → Sitemaps: submit `sitemap-index.xml` → URL inspection: Request indexing on the homepage.
- [ ] **Backlinks (owner):** put the site URL on LinkedIn (Contact info + Featured), GitHub (profile website + README), TryHackMe, Credly.
- [ ] **Share preview:** paste the live URL into LinkedIn's Post Inspector to check the OG card (og.png approved by the owner 2026-11-27).
- [ ] **Live news for Vesper (owner agreed 2026-11-27, Phase 7 round 2):** turn `/news.json` into a Vercel serverless function with `@astrojs/vercel` (every page stays static, only this route runs on the server), cached at the CDN for ~1h with stale-while-revalidate, so headlines are never more than about an hour old and no rebuilds are needed. Drop the per-feed timeout to ~5s (Hobby function limit ~10s). Point `scripts/check-dist.mjs` at the adapter's output so the CSP guard still covers every page. Visitors still only call our own domain. Once it works, the daily-rebuild workflow (`.github/workflows/daily-news.yml`) can go.
- [ ] **Message box endpoint (owner asked, Phase 7 round 7):** `/api/message` as a Vercel function next to the news one: re-validate with `checkMessage` (src/lib/message.ts), rate-limit per IP (e.g. 1 a minute, never stored), deliver to the owner's inbox (an email API such as Resend with a secret key in Vercel env, or a private store), never log message bodies. The footer form already posts there.
- [ ] **Lighthouse** (brief §12): Performance ≥ 95, Accessibility 100, Best Practices 100, SEO 100.
- [ ] Portrait: once `src/assets/portrait.jpg` exists, use it as JSON-LD `image` instead of the OG card.
- [ ] Brief §14 acceptance checklist, last pass.

**Notes for Phase 6 (so the strict CSP + `check-dist` keep passing):**
- No inline `<script>`, `style=""` in markup, `<style>` tags or `on*=` handlers. JS-set styles via `el.style` / `style.setProperty('--x', …)` are fine (CSSOM).
- **Film grain / background:** `img-src 'self'`, so no `data:` or `blob:` images (e.g. a canvas `toDataURL()` set as a CSS background is blocked). Draw on the canvas itself, or ship a small PNG/SVG file in `public/`.
- **View Transitions (`<ClientRouter />`):** check `dist/` and the console under `npm run preview:headers`. The router swaps pages with JS: the no-flash inline script must still behave (it only runs on full loads), persisted Vesper/radar must not double-init, and any inline script or style the router adds would be caught by `check-dist` / the CSP.
- New skills section: add it to the sitemap only if it becomes its own page (it's a homepage section, so nothing to do).
- Test the finished pages with `npm run build && npm run preview:headers` (Kaspersky's script injection on the owner's PC adds harmless console noise; exclude `localhost` or ignore lines from `kaspersky-labs.com`).

**Part 2 start prompt (when it's time, Sonnet 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md (§14 especially) and PROGRESS.md. We're continuing Phase 5, part 2, on the `phase-5` branch: fill the case study pages (brief §7) with the content I provide, deploy to Vercel, check the headers on the live URL (securityheaders.com A+), submit the sitemap in Search Console, and run Lighthouse (targets in brief §12). Keep the CSP strict: `npm run build` must pass `check-dist`. Update PROGRESS.md.

---

## Phase 6: Skills section, section entrances, Vesper upgrades, background, type

**Built 2026-11-27 on `phase-6`, branched from `main` after Phase 5 part 1. Owner tested; committed and merged into `main`.** Plan: [docs/PHASE-6.md](docs/PHASE-6.md). Decisions: DECISIONS §15.

**Done:**
- **Skills section.**
  - Files: `Skills.astro`, `skills.ts`; data in `src/data/skills.ts`, colours in `src/data/brands.ts`, radar layout in `src/lib/skillsRadar.ts`.
  - 74 skills in 4 domains × 3 groups.
  - Radar quadrants plus tabs; the tabs work with arrow keys, Home and End.
  - Hovering a chip highlights its blip and shows a caption, and the other way round.
  - Logos are brand-coloured Simple Icons; concepts get Lucide icons.
  - Works without JS: all four panels are shown, with no tabs.
- **Section entrances.** CSS in `src/styles/entrances.css`, switched on by `data-enter` on each section:

  | Section | Entrance |
  |---|---|
  | Recruiter brief | Dossier drawer |
  | Hero | Name widens after the intro |
  | Achievements | Counter roll |
  | Certifications | Verify scan, then a tick |
  | Case files | Declassify |
  | TryHackMe | Terminal print, then a calendar wipe |
  | Experience | Timeline trace with a ping per job |
  | Education | Log append |
  | Skills | Target lock |
  | Off-duty | Off-shift calm |

- **Vesper.**
  - 8 new expressions in `Keeper.astro`: mischief, vigilant, dreamy, focused, impressed, nosy, reading, sleepy. His SVG gains floating z's and a `>_` prompt.
  - Reacts to skills domains (`vesper:skills` → `SKILL_DOMAIN_BEATS`): face plus line once per domain while lurking, otherwise just the face.
  - Points at the skills section like the other sections.
  - Certifications, case files and off-duty lines now open with their new face.
- **Background** (`background.ts`).
  - One canvas draws the dot grid, rings and sweep, plus:
    - blips (labels only in the side margins)
    - range ticks and labels
    - phosphor trail
    - cursor glow
  - Runs at 30fps and pauses when the tab is hidden.
  - Film grain is `public/grain.svg`.
  - The CSS radar stays as the no-JS fallback.
  - The konami code spins the radar.
- **Type and page details.**
  - Section labels can show a count on the right: `3 files`, `2 certs · 9 badges`, `74 skills · 4 domains`.
  - Green cursor after the hero tagline.
  - Case titles (and writeup titles, later) decode once (`src/lib/scramble.ts`).
  - Code blocks in the site's colours (`src/styles/code.css`).
  - Header range readout plus progress hairline on the homepage, at 1100px and wider (e.g. `range 42% · sector 3/9`).
  - Cross-document view transitions.
- **Tests and build.**
  - `tests/skills.test.ts` adds 19 tests: data, icons exist, brand-colour fallback, radar spacing and quadrants, decode, Vesper beats, chatbot.
  - All 250 tests pass; `astro check` reports 0 errors.
  - `npm run build` and `check-dist` are clean. There are no inline styles; logo colours are SVG attributes.
- **Checked in headless Chrome** (reduced motion, `?r=1`): homepage at 1440px and 520px, skills section layout, live canvas on a case page.

**What to test in a real browser:**
1. `npm run build`, then `npm run preview:headers` → http://localhost:4322. For a fresh visit, run `localStorage.clear()`. After the intro, scroll slowly: each section should enter its own way (table above), and the hero name widens as the intro closes.
2. **Skills:** click the tabs and quadrants, use arrow keys on the tabs, hover chips and blips. While Vesper lurks, picking a domain gets his face and line, once per domain.
3. **Background:** blips light up as the sweep passes, a trail glows behind it, and dots brighten near the cursor. Type ↑↑↓↓←→←→BA: the radar spins.
4. **Page changes:** click a case file. The page cross-fades, the radar keeps turning from where it was, and the title decodes. Go back home.
5. **Calm modes:** `/?r=1` shows no entrance effects except the brief's drawer, and everything is calm. With Windows "Animation effects" off, nothing moves and everything is visible.
6. **Phone** (`npm run dev -- --host`): radar above the panel, "tap a skill…", tabs wrap.

**Not done / known issues:**
- Case titles decrypt on hover/focus instead of hover-redaction (owner's call, DECISIONS §15).
- Packet lines and edge logs not built (not picked).
- Real logos added for Wazuh, Suricata, Nmap and Scapy (official files, `src/assets/logos/`). Sysmon removed from the skills (owner).
- The `reading` face has no trigger until writeups are switched on.
- New Vesper copy needs the owner's OK (listed in DECISIONS §15).
- View transitions work only in Chromium and Safari 18.2+; Firefox navigates normally.
- Headless screenshots can't show motion; the animations need a look in a real browser.

**Next:** Phase 7 ([docs/PHASE-7.md](docs/PHASE-7.md), new chat, Opus), then Phase 5 part 2 (deploy).

---

## Phase 7: Light mode, spot the phish, boxed sections, Vesper upgrades, did you know

**Built 2026-11-27 on `phase-7` (from `main`), not committed yet.** Plan: [docs/PHASE-7.md](docs/PHASE-7.md). Decisions: DECISIONS §16.

**Done:**
- **Light mode** (`src/lib/theme.ts`, light tokens in `tokens.css`): sun/moon in the header (phone: menu item), shown once no intro is up; remembered in `aat_theme`; applied before paint on every page. The no-flash script moved from `index.astro` to `Base.astro` (one script, one hash, every page): **new hash in vercel.json**. The intro stays dark, also on replay. Canvas, header glass, tomb, calendar, grain and pale skill logos all follow the theme. Contrast checked (all text ≥ 4.5:1).
- **Vesper and the light:** `shield` pose, "too bright. going under.", home, duck, the lid slides shut; sealed while light is on (chat answers from inside, ghost switch disabled with a reason). Back to dark: lid shifts, red eyes in the crack look left/right, lid off, peek and scan, "…is it safe?", back to lurking if time is left. Crack peeks every 25–50s in light (`CRACK_PEEKS`, built ON, owner to confirm). Reduced motion: instant.
- **Spot the phish** (`src/lib/phish.ts`, `flow.ts`): replaces the reflex test; "two acts and a bonus"; the dare with `try me (y)` / `skip. show me his work. (n)`; 3 links, keys 1/2/3, one fake per round from 16, never the same fake twice in a row; verdict + why; dossier row. Typing speed removed from the name line. `/how-did-i-know` updated.
- **Off-duty copy:** `Defender · #4`, `big CR7 fan. siuuu.`, "divisions cricket"; new CR7 Vesper line.
- **Boxed sections** (homepage + footer contact), **entrances** later + 1.4× slower + bottom fallback + hover replays, **back buttons** (`BackLink.astro`).
- **Skill explanations** (74 `what` lines, caption + Vesper on a held hover), **scythe pointing** (`reap` pose), **did you know** (`DidYouKnow.astro`, `didyouknow.ts`, `src/lib/vesper/facts.ts`, 24 facts with sources; Vesper says them after "read everything").
- **Bug fixed (Phase 6):** a hovered skill chip went invisible (`.hot` CSS clash).
- **Tests:** `tests/phase7.test.ts` (phish rounds, facts, theme, scythe angle clamp, all 74 explanations, pale logos, copy). 261 tests pass, `astro check` 0 errors, `npm run build` + `check-dist` clean.
- **Checked in headless Chrome against `preview:headers`** (1440×900 and 390×844): theme switch both ways (pose, line, lid, sealed, stored, reload in light before paint), chat in light, crack, back to dark, a held skill hover → Vesper explains it pointing, "another one", the full intro with the dare and a pick, back buttons, 404, no horizontal scroll on the phone. Zero CSP violations from the site.

**What to test in a real browser:**
1. `npm run build`, then `npm run preview:headers` → http://localhost:4322. Fresh visit (`localStorage.clear()`): play the intro, take the dare, try a right and a wrong pick (and a replay later: a different fake).
2. After the intro, flip the sun in the header: watch him get blinded and hide; wait ~30–50s for the crack peek; open the tomb chat in light; flip back to dark for the "is it safe?" sequence. Reload in light: no dark flash.
3. Scroll the homepage slowly: boxes, later and slower entrances, hover the items (tick pop, dot ping).
4. Hover a skill: the caption explains it; hold for a second while he lurks and he flies over and says it (sometimes with the scythe).
5. Scroll to the bottom and keep the tab open: after the "read everything" line he starts dropping facts. Press "another one".
6. Back buttons on `/how-did-i-know`, a case page and a bad URL. Phone: menu → light mode.

**Round 2 (owner feedback, same chat):** DECISIONS §16 "Round 2".
- Vesper climbs out of the hero photo and starts lurking; the betrayal lines when someone who played the intro switches to recruiter view; `R.I.P / vesper` on the tomb; labelled `lurk: on` / `recruiter: off` switches (tips when narrow, phone menu items); the laptop "access" moment on `continue`; the newspaper (build-time `/news.json`, chip + Ctrl+K `cat /var/news`, one headline while lurking); the lantern-down / scythe-tucked prop poses.
- Bug found on the way: a regex written through a shell heredoc lost its `\b` again (backspace characters). Fixed; `src/` scanned clean.
- 264 tests pass (news parser incl. hostile input added), `astro check` 0 errors, build + `check-dist` clean. Checked in headless Chrome: intro → continue → laptop + line, emergence from the photo, betrayal → home, news read in the tomb with links, no header overflow at 1024 / 1280 / 1440, no console errors.
- **After deploy (Phase 5 part 2):** create a Vercel Deploy Hook and add it as the GitHub secret `VERCEL_DEPLOY_HOOK`, so the news refreshes daily.

**Waiting on the owner (approve or change):**
- the 74 skill explanations (`WHAT` in `src/data/skills.ts`), the phish pool (`src/lib/phish.ts`), the 24 facts (`src/lib/vesper/facts.ts`), the CR7 Vesper line, and whether the crack peek stays (`CRACK_PEEKS`).

**Not done / known issues:**
- No 2025–2026 facts yet (the plan says check current sources first).
- Headless Chrome never sets `:hover` from synthetic mouse moves, so the held-hover explanation was checked by faking `:hover`; please try it with a real mouse.
- Vesper's own colours (ink, crimson skull) don't change in light mode; he only shows there while hiding, which reads fine on light.
- The 404's Vesper isn't part of the light-mode hiding (no tomb there); he stays on the page in both themes.
- The intro's text stays dark-only by design; `holdDark` restores the visitor's choice after it.

**Done:** committed on `phase-7` (0cf5b94), owner tested and approved (copy included), merged into `main` 2026-11-27. The eye peeks in the tomb stay on; the 45s lurking headline stays as is.

**Next:** Phase 8 ([docs/PHASE-8.md](docs/PHASE-8.md), new chat, Sonnet 5.5; Opus 5.5 for part 2).

**Full check (2026-11-27, end of Phase 7 round 2):** `astro check` 0 errors · 264 tests pass · build + `check-dist` clean (8 headlines from 4 of 5 feeds) · headless Chrome against `preview:headers`: light/dark both ways incl. hiding, crack, chat in light, reload in light; real-mouse skill hover (caption) + Vesper's explanation; facts; back buttons; 404; phone (no horizontal scroll); full intro with the dare (right + wrong pick); laptop on continue; out of the photo; betrayal → home; news in the tomb; header at 1024/1280/1440 with no overflow; reduced motion (no lurking, instant hide/return, nothing hidden but hover-only extras). Zero console errors / CSP violations from the site.

**Security pass (2026-11-27, owner asked: "no loopholes"):**
- Code: no `innerHTML` / `eval` / `document.write` / `on*` handlers in site code (only in the git-ignored raw TryHackMe saves, never published); every visitor- or storage-derived string goes in with textContent; URL and storage inputs are whitelisted or cleaned (`?r=`, `?season=`, theme, mode, name via `firstName`, secrets ids, facts ids, phish id).
- Dependencies: `npm audit` 0 vulnerabilities. No source maps, secrets or `.env` files in the repo or `dist/`.
- Headers (served locally from vercel.json): strict CSP with one hashed script, HSTS, nosniff, Referrer-Policy, X-Frame-Options DENY, COOP, Permissions-Policy, on every route incl. `/news.json`. Path traversal, `/.git/config` and source paths → 404.
- Live attacks in Chrome with `<img onerror>` / `<svg onload>` payloads through the 404 path, the intro name, the live terminal, the tomb chat, the Ctrl+K bar, `?season=` / `?r=`, and poisoned localStorage / sessionStorage: 0 scripts ran, 0 elements injected, 0 CSP violations; the name payload raises the injection alert and isn't stored.
- **Hardened:** news links must stay on their feed's own site (a hijacked feed can't point a headline at a phishing page); news links open with `noopener noreferrer`. Test added (271 tests).
- Re-check after deploy: securityheaders.com (A+), `curl -I` on the live domain (Phase 5 part 2).

## Pending (everything left, in order)

**A. Finish Phase 7**
1. Owner tests Phase 7 in a real browser (steps under "What to test" above).
2. Owner approves or edits the copy: the 74 skill explanations (`src/data/skills.ts`), the cert + badge lines (`src/data/explain.ts`), the phone roasts (`phoneFact` in `src/lib/roasts.ts`), the phish pool (`src/lib/phish.ts`), the 30 facts (`src/lib/vesper/facts.ts`), and the new Vesper lines: CR7, "too bright. going under." / "…is it safe?", the tomb's light-mode greeting, the betrayal pair, "hmm. lemme give you access." / "done. you're in. don't touch anything.", "extra, extra.", the two did-you-know pointers.
3. Owner decides the crack peek in light mode: keep or drop (`CRACK_PEEKS` in `director.ts`).
4. Commit `phase-7`, merge into `main`.

**B. Phase 5 part 2: deploy (Sonnet 5.5; details in the leftovers checklist above)**
5. Case study pages: Vantage, Argus, TrustVox (needs the owner's content).
6. Domain decision, then change `const SITE` in `astro.config.mjs`.
7. Deploy to Vercel.
8. Live news: `/news.json` as a cached Vercel function (or, as the fallback, the Deploy Hook secret `VERCEL_DEPLOY_HOOK` for the daily rebuild).
9. Check the live headers (securityheaders.com A+); HSTS preload only once the domain is final.
10. Google Search Console: verify, submit the sitemap, request indexing.
11. Backlinks: site URL on LinkedIn, GitHub, TryHackMe, Credly.
12. LinkedIn Post Inspector: check the share card.
13. Lighthouse: Performance ≥ 95, Accessibility / Best Practices / SEO 100.
14. Brief §14 acceptance checklist, last pass.

**C. Later / optional**
15. ~~2025 facts~~ done (6 added, checked against sources; DECISIONS §16 round 3). 2026: wait until the reporting is consistent.
16. ~~Hover explanations for certifications and TryHackMe badges~~ done (`src/data/explain.ts`, owner to approve the lines).
17. Writeups: switch on with the first post (`features.writeups`).
18. Diwali dates after 2030 (`lines.ts`). ~~Android phone-model line~~ done (`src/lib/probes/phone.ts`); iPhone model can't be read honestly, so it's not shown.

**D. Last: the photo (owner brings it this evening)**
19. Pick and crop from the shoot → `src/assets/portrait.jpg` (the hero picks it up; Vesper then climbs out of the real photo). Originals in `src/assets/photos/`, never in `public/`.
20. Check the published image carries no GPS/EXIF data.
21. Use the portrait as the JSON-LD `image` instead of the OG card.

---

## Phase 8: case studies, server setup, then go live

Plan: [docs/PHASE-8.md](docs/PHASE-8.md). **In progress on `phase-8`** (created from `main` 2026-11-27). Order (owner): case studies → server setup built + tested locally → domain + pre-launch tests → photo → go live. **No GitHub push or deploy until the photo is in.**

**Start prompt (new chat, Sonnet 5.5):**
> Read CLAUDE.md, docs/DECISIONS.md (§14 and §16), PROGRESS.md and docs/PHASE-8.md. Phase 7 is merged into `main`; create the `phase-8` branch from `main`. Work through PHASE-8.md in its order and stop after each part for me to test. Start with part 1, the case studies (Vantage, Argus, TrustVox): ask me for the content of one case at a time (what it is, the problem, setup, the incident with real logs, what broke, lessons, links), write it up in the site's voice without inventing anything, and show me the page before moving to the next. Before part 2 (the news and message server functions) tell me to switch to Opus. Don't push to GitHub or deploy until I say the photo is in. Keep the CSP strict (`npm run build` must pass `check-dist`) and update PROGRESS.md as you go.

### Part 1: case studies (written, waiting for the owner's review)

The owner sent all three write-ups at once (2026-11-27), so all three were written in one pass instead of one at a time.

**Done**
- `vantage.md`, `argus.md`, `trustvox.md` written from the owner's notes, nothing invented. Each has a summary, the problem, setup with an ASCII diagram (a `text` code block: Prism, CSP-safe), the incident/demo, what broke, and lessons.
- Argus: summary, stack and meta rewritten to match the README (dropped "plain English"; added Argon2, Jinja2, Bootstrap). TrustVox: roles and security points merged from the README; added Tailwind; the 9 checks shown as a table in a code block.
- Demo video removed from the site (owner): `demo` dropped from the cases schema. Nothing rendered it.
- Case page: a "view the code on GitHub" link at the end when `github` is set (Simple Icons GitHub + Lucide arrow); prose styles for lists, bold text and inline code.
- Vantage keeps the lab IPs (private VMware NAT `192.168.198.0/24`, not reachable from outside).
- `npm run check` (0 errors), `npm test` (279 passed), `npm run build` + check-dist ok.

**Round 2 (owner answers, 2026-11-27)**
- GitHub links taken from the repos under `aatheswaran-s` (the account was renamed from FANATICAL-SCOUT): Vantage `VANTAGE`, Argus, TrustVox.
- No raw logs: the owner's alerts live in Wazuh, and `docs/detections/ssh-bruteforce.md` in the VANTAGE repo is empty, so the alert list stands as the evidence. The placeholders are gone.
- Sysmon, VirusTotal and Grok stay (owner). The Vantage diagram now shows Windows 10 + Sysmon and the VirusTotal lookups (from the VANTAGE README).
- No screenshots, images or video on the case pages (owner).
- TrustVox: both the client and admin portals have approvals in the repo, so the page just says feedback "gets accepted".

**Owner's repos disagree with the case pages (owner to fix on GitHub):**
- VANTAGE README + `suricata-ids and working.md` say Suricata sees traffic between all VMs; lesson 2 says that was wrong. The README also says Active Response blocks the attacker, but the incident shows the brute force succeeding.
- Argus repo description still mentions the SDN controller panel (deleted, lesson 4) and Cytoscape.js (the page says React Flow).
- `ssh-bruteforce.md` is empty.

**Not done:** device checks (desktop + phone, light + dark, reduced motion, back button) and the owner's review of each page.

### Side fixes during part 1 (owner asks, 2026-11-27)
- **Recruiter view from the intro:** owner thought the header switch didn't turn on. Tested in headless Chromium (build + dev, 1440 and 1100 wide): it turns on ~0.2s before the intro closes, is saved, and Vesper stays home. Not a bug (owner confirmed).
- **Intro pace (owner: "too fast to follow what Vesper says"):** every bubble line now stays up for its read time before the next one replaces it (`Bubble.say` holds; `readTime` = 700ms + 40ms/char, max 3.5s, was 450 + 20/char, max 2s). Bubble typing 18–30ms/char (was 10–20). Clicking an answer or typing a command ends the hold (`seq.userActed()`), so replies are never delayed; fast-forward still divides it by 4. Measured: chained lines now stay up 2.5–3.7s. Tests: +2 (281).
- **Kaspersky on the owner's machine** injects a script into every page (localhost too) and rewrites the CSP in the browser. Its blocked inline styles show as console errors; they are not the site's (server CSP is clean). Ignore `kaspersky-labs.com` errors in part 3 testing, or turn off its web protection while testing.

### Part 4 (photo), done early: the owner had the photos on 2026-11-27
- Two studio photos (no EXIF/GPS in either). Originals: `src/assets/photos/formal.jpg`, `shades.jpg`.
- Crops (4:5, 880×1100, matched by eye line and head size so the swap doesn't jump): `src/assets/portrait.jpg` (formal, arms crossed) and `src/assets/portrait-light.jpg` (sunglasses). No EXIF in either.
- **Light mode = sunglasses** (owner picked it): `Hero.astro` renders both; CSS shows the sunglasses one under `html[data-theme=light]`, except in recruiter view (always formal). The sunglasses photo is `loading="lazy"` + `display:none`, so dark-mode visitors never download it. Served sizes: 5–18 KB webp.
- JSON-LD `Person.image` is now the formal portrait (880px jpg via `getImage`), the OG card stays the share image.
- Checked in headless Chromium: dark → formal, light → sunglasses, light + recruiter → formal.
- **Owner to decide before the push:** `src/assets/photos/` (full-size originals) will be in the git repo. If the repo is public, add it to `.gitignore`; the site only needs the two crops.
- Line endings: Python edits on Windows had written CRLF into 9 files (broke the Base.astro CSP-hash test); converted back to LF.

### Part 2: server functions (built + tested locally, 2026-11-27, Opus 5.5)

**Done**
- `@astrojs/vercel@11.0.22`. Every page still prerendered; `/news.json` and `/api/message` are the only on-demand routes (one function, Node 24, 10s).
- Security headers copied from `vercel.json` into `.vercel/output/config.json` as its first routes (`vercelSecurityHeaders()` in `astro.config.mjs`), so they're guaranteed on every response incl. the functions and the 404.
- `check-dist` now checks the deployed folder (`.vercel/output/static`), the header routes, that nothing else runs as a function, and that every page is a static file. Tested by breaking the config on purpose: it fails.
- `/news.json`: live feeds per request (5s per feed, parallel), CDN cache 1h + stale 1 day (empty paper: 5 min). Daily-rebuild workflow deleted.
- `/api/message`: Resend delivery, same-origin + JSON + 8 KB only, honeypot, 1/min per IP (salted hash, memory only, 1 minute) + 20 per 10 min per instance, never logs bodies. 503 until `RESEND_API_KEY` is set; the form then says "the message box is resting right now. email me instead".
- `/how-did-i-know`: one sentence added about the 1-minute scrambled IP (**owner to approve the copy**, DECISIONS §17).
- `npm run preview:headers` now runs the real Vercel output locally: routes from `config.json`, static files, and the built function.
- `path-to-regexp` pinned to 6.3.0 (overrides); `npm audit`: 0 vulnerabilities.
- Tests: `tests/server.test.ts` (+18: off-site links dropped, feed failures, cache headers, every message status, rate limit, no IP in the email, no body in logs, subject injection, header routes). 299 total. Check 0 errors. Build + check-dist ok.
- Checked live on the local preview: headers on every route (page, 308, 404, both functions), news from the real feeds (8 headlines, 4 sources), the form end to end (503 → "resting" message), no CSP violations from the site.

**Known**
- The rate limit is per warm instance (serverless memory isn't shared): a speed bump, not a wall. Fine for a portfolio; a shared store (e.g. Upstash) would be the upgrade if spam ever shows up.
- Feeds sometimes carry sponsored posts (e.g. a BleepingComputer Black Friday deal showed up). Could filter "deal"/"% off" titles if the owner wants.
- `/_image` and `/_server-islands` are Astro's own routes in the function; nothing on the site uses them.

**Requirements before go-live (owner)**
1. **Vercel account** (free Hobby plan), signed up with the GitHub account `aatheswaran-s`.
2. **GitHub repo:** name, and public or private. If public, keep `src/assets/photos/` (full-size originals) out of it.
3. **Resend account** (free tier) → API key → in Vercel as env var `RESEND_API_KEY` (Production). Until a domain is verified in Resend, the test sender only delivers to the email the Resend account was made with, so sign up with the site's email (or set `MESSAGE_TO`). After the domain is set up: verify it in Resend and set `MESSAGE_FROM` (e.g. `Portfolio <hello@your-domain>`).
4. **The domain** (part 3).
5. Test locally first, with your key: `$env:RESEND_API_KEY='re_…'; npm run build; npm run preview:headers`, then send a message from the footer.

### Owner tweaks after part 2 (2026-11-27)
- **Header while scrolling:** text read through the glass bar and showed in the gap above it. Once scrolled, the bar is near-opaque (`--glass-solid` 0.9 dark / 0.92 light, blur 20px) and a band fades the page out above it (`.site-header::before`, ends inside the bar, never covers content below it).
- **Buttons:** `$ mail -s "let's talk" aatheswaran` and "leave a message" are bordered buttons now (same look as "another one"), with Lucide `send` / `message-square-plus`.
- **Photo, hands visible:** the formal crop zoomed out to show the crossed arms, hands, cuffs and sleeve buttons. The sunglasses crop widened to the photo's full width to stay close (eyes on the same line; the head is ~8% bigger there, the photo is too narrow to match exactly). No EXIF. Owner to judge; the previous crop boxes are in git history of this note: formal (241, 34, 1392, 1473), shades (36, 76, 1497, 1902).

### Part 3: domain + local testing (2026-11-27)

**Domain:** `const SITE = 'https://aatheswaran.vercel.app'` (owner: free Vercel address). Vercel names it after the project; if `aatheswaran` is taken when the project is created, put the address Vercel gives in that one line and rebuild. Canonical, sitemap, robots.txt, security.txt, OG image and JSON-LD all checked in the build output.

**Lighthouse (local, 13.6.0, mobile = simulated slow phone unless noted)**

| Page | Perf | A11y | Best pr. | SEO |
|---|---|---|---|---|
| Home, first visit (intro), mobile | 91 | 100 | 100 | 100 |
| Home, first visit, desktop | 98 | 100 | 100 | 100 |
| Home, no intro (`?r=1`), mobile | 92 | 100 | 100 | 100 |
| Case page, mobile | 99 | 100 | 100 | 100 |
| /how-did-i-know, mobile | 99 | 100 | 100 | 100 |

- **Kaspersky skews local numbers:** it injects a script into every page (its CSP errors cost Best Practices), and it strips compression, so Chrome got the homepage as 237 KB instead of 51 KB (brotli). Runs used `--blocked-url-patterns=*kaspersky-labs.com*`; the size can't be fixed locally (127.0.0.1 is intercepted too). The homepage's mobile FCP (2.6s vs 1.7s on other pages) is mostly that. **Confirm on the live URL (PageSpeed Insights) in part 5.**
- `preview:headers` now compresses like Vercel (brotli/gzip), so the local numbers are realistic otherwise.

**Fixes from Lighthouse**
- Background canvas: phones and tablets (no fine pointer) keep the CSS radar; on desktop the plain dots are one pattern fill and only lit dots are drawn, colours pre-built; the canvas starts when the page is idle. Case/privacy pages 87/83 → 99.
- Intro: the WebGL GPU probe waits for the visitor's first click/key (only act 1 uses it). Home TBT 2,500 → ~100 ms.
- Layout shift 0.69 → 0.003: `scrollbar-gutter: stable` (the intro's scroll lock no longer widens the page and moves the centred rings) and `body { display: flow-root }` (the header's margin no longer moves the body when the intro sets overflow: hidden).
- Contrast: `.sub-note` in certifications was faded (opacity 0.75) on top of `--muted`.

**SEO: the intro covers the page instead of hiding it.** Search engines are always first-time visitors, so they got the intro with the homepage set to `visibility: hidden`. Now the background layer gets a solid fill and sits above the page (z 49, under the overlay at 50) while the intro is pending or playing: it looks exactly the same, but the page is real, visible content underneath (still `inert`: keyboard focus stays in the intro, checked). Everyone, crawler or person, gets the same thing.

**Security pass (local)**
- All security headers on every route: pages, 308, 404, `/news.json`, `/api/message`, robots, sitemap, security.txt, images, résumé.
- 12 traversal/hidden-file paths (`%2e%2e`, `..%2f`, double-encoded, backslashes, `.env`, `.git`, `.vercel/…`, `package.json`, source files): all 404.
- No source maps, source files or key-like strings in `.vercel/output/static`.
- XSS: 4 payloads as the intro name and in every message-box field: 0 injected elements, 0 dialogs, 0 CSP violations from the site. (Playwright's `waitForFunction` was blocked by the CSP's no-eval rule: as it should be.)

**Brief §14 acceptance checklist, first pass**
- [x] Full visitor intro → homepage (automated: 42 s, greets "hi, Ana").
- [x] Recruiter lane → homepage in ≤ 4 s: **was 5.9 s** after the slower reading pace; now the recruiter's buttons show at once and Vesper talks alongside (picking cuts him off): **1.8 s**.
- [x] `recruiter` typed as the name → recruiter lane.
- [ ] Real OS / GPU / battery on Chrome/Windows; fewer, never wrong, lines on Safari/iPhone (**owner, own devices**).
- [ ] Backspace / paste / autofill comments (**owner, by hand**; unit-tested).
- [x] Second visit skips the intro, greets by name ("welcome back, Ana."); replay intro works.
- [x] `<script>` as a name renders as text, never runs.
- [x] Reduced motion: intro text instant, background animations off.
- [x] Homepage readable with JS off (name, all sections, 3 case files).
- [ ] securityheaders.com A+, Lighthouse targets on the live URL (part 5).
- [ ] Deploys to Vercel with no config beyond `vercel.json` (part 5).

**Still for the owner (part 3):** a quick look on your phone (intro, light/dark, the background, the message box), and check that the intro still feels the same.

**Owner's own Lighthouse run (Brave DevTools, 2026-11-27):** Best Practices 74 = the HTTPS checks only (local http; gone on Vercel). Layout shift 0.814 on the big background ring: reproduced in Brave on localhost (timing-dependent; 0.011 on the LAN address). Fix: the rings and sweep keep their layout box at the top-left of `.bg` and are centred by a transform only (`translate: calc(50cqw - 50%) calc(50cqh - 50%)`, `.bg` is a size container), which browsers never count as a layout shift. Brave, localhost, two runs: CLS 0.011, Performance 99. Rings still centred.
- `preview:headers -- --host` (phone testing over Wi-Fi): the local server drops `upgrade-insecure-requests` and HSTS for requests to the LAN address, else the browser fetches CSS/JS over https and the page shows unstyled. Deployed headers unchanged.

### Part 5: go live (started 2026-11-27)
- [x] Part 3 committed (56fd8d8); phase-8 merged into `main` (1307c87) after the owner tested it.
- [x] Secret scan before the first push: no keys/tokens/`.env` in tracked files or history; photo originals and THM page saves not tracked.
- [x] Public repo created and `main` pushed: https://github.com/aatheswaran-s/portfolio (19 older commits carry the old handle FANATICAL-SCOUT as author name; same public email; left as is).
- [x] Vercel: imported, project `aatheswaran`, deployed 2026-11-27 → https://aatheswaran.vercel.app (build 31 s; Resend key later).
- [x] Resend key → Vercel env var `RESEND_API_KEY` (Secret, Production), redeployed; a test message sent through the live site returned 200 and was accepted by Resend (a local test arrived in Gmail Inbox earlier). The key is in no file, commit or GitHub search result. Owner may rotate it (it appeared in a screenshot).
- [ ] Live checks: headers (securityheaders.com), Lighthouse / PageSpeed, security pass, Search Console, LinkedIn preview, backlinks.

**Live checks (2026-11-27)**
- Headers on every live route (pages, 404, `/news.json`, `/api/message`, robots, sitemap, security.txt): CSP, HSTS, X-Frame-Options, nosniff all present. The inline script's hash on the live page equals the CSP's hash. http → https: 308.
- Traversal / hidden paths on the live site: `..%2f` variants → 400 (rejected at Vercel's edge), `.env`, `.git`, `package.json`, `.vercel/…`, `src/…` → 404.
- Live news: 8 headlines from 4 sources. Live message box: 200.
- Lighthouse on https://aatheswaran.vercel.app (run from the laptop, Kaspersky blocked): **mobile** perf 84 · a11y 100 · best-practices 100 · SEO 100 (FCP/LCP 3.1 s, TBT 40 ms, CLS 0.011); **desktop** perf 96 · 100 · 100 · 100. Mobile performance is under the ≥ 95 target (FCP 3.1 s on the simulated slow phone; five render-blocking CSS files + three fonts are the likely cost). PageSpeed Insights' free daily quota was used up; securityheaders.com wouldn't answer automated requests (owner: open https://securityheaders.com/?q=aatheswaran.vercel.app).
- Not done yet: Search Console, LinkedIn Post Inspector, backlinks, the owner's repo fixes (see memory: github-repo-fixes).

### 2026-11-28 follow-ups (owner)
- **IEEE paper wording:** the achievement card said "Published Feb 2027" for a paper that is still to come. Now "To be published Feb 2027" (`src/data/site.ts`); the label "Paper accepted at ICRETM" is unchanged.
- **README.md added** (owner's text, with the environment-variable section corrected to what actually works: production vars live in Vercel; local preview reads `.env.local`).
- **`npm run preview:headers` now loads `.env.local`** (git-ignored; real env vars win; only names are printed). Checked: it picks up `RESEND_API_KEY` and `MESSAGE_TO`. Without `MESSAGE_FROM` the sender is Resend's test sender, which is why the owner's mail arrives from `onboarding@resend.dev`.
- **Google Search Console** (done in another session, commit `be3daeb`): ownership verified with the HTML tag (`seo.googleSiteVerification`, live on the page, must stay); `sitemap-index.xml` submitted, processing pending; "Request indexing" for the homepage hit Google's daily quota, so retry on 2026-11-29.
- **securityheaders.com: A+** on https://aatheswaran.vercel.app/ (owner's scan, 2026-11-28; all six headers green). The earlier "R" was the http address, which only redirects.
- Owner decisions: no mobile-performance work (live mobile Lighthouse 84, desktop 96); the Resend key is not rotated.- **LinkedIn Post Inspector** (owner's scan, 2026-11-28): title, description, image and canonical URL all correct; no redirects. The preview looks soft because the inspector shows LinkedIn's 160 px cached copy; the source is a 1200×630 PNG. "No author / publish date" is only for articles.
- **Backlinks (owner, 2026-11-28):** done by the owner on LinkedIn, TryHackMe, Credly and GitHub; Search Console indexing requested. Claude added the portfolio link to the GitHub profile README (`aatheswaran-s/aatheswaran-s`, commit af831fa). The `portfolio` repo's website field points to the site.

### Phase 8 closed (2026-11-28)
Live at https://aatheswaran.vercel.app · securityheaders.com A+ · Lighthouse live: desktop 96/100/100/100, mobile 84/100/100/100 (owner: no mobile work) · Search Console verified, sitemap submitted, indexing requested · message box delivering to Gmail · LinkedIn preview checked.
**Nothing further is planned.** Only when asked: writeups (switch on `features.writeups` with the first post), 2026 facts for Vesper, Diwali dates after 2030, mobile speed. Next model for any new phase: Sonnet 5.5; Opus 5.5 only for server or CSP work.
**Still open (owner):** fix the GitHub repos that contradict the case pages (memory: github-repo-fixes).

### Repo clean-up (owner approved, 2026-11-28)
- **VANTAGE** (commit a67e4e7): Suricata is described as seeing the traffic to and from the Ubuntu VM only (a VM on a virtual switch only receives traffic addressed to it); the other VMs are covered by their Wazuh agents. The lab network is VMware **NAT (network address translation)**, not Host-Only: README plus 5 docs, 38 exact replacements, diagram labels included. **Active Response lines left exactly as they were** (owner: unsure, don't touch).
- **Profile README** (b0b8ce6): the Vantage line now matches the case page. Portfolio link added earlier (af831fa).
- **Old username** `FANATICAL-SCOUT` → `aatheswaran-s` in links: Portscanner README (bd0177d), SecureSync profile link (67b3db2). Left on purpose: LICENSE copyright lines and Argus `__author__` (identity, not links).
- **Argus not pushed.** The GitHub repo is the 4 July snapshot (SDN panel, Cytoscape). The local project (`E:\CYBERSEC PROJECTS\Argusrgus`, branch `scanner-core-s2`, 104 unpushed commits, fast-forward from `origin/main`) is newer, but pushing it as is would publish: tracked `.claude/settings*.json` and `docs/` (its own last gitignore commit says these stay local), a real device MAC `cc:2d:21:94:a9:30` and the home subnet in two source comments (`backend/core/discovery/tiers/ipv6_nd.py`, `backend/core/ipv6.py`), and a history that includes a past "data leak … history purged" commit. Needs a clean-up pass first (untrack `.claude/` and `docs/`, scrub the comments, review history), then push, then replace the README and About text and fix `README.md:32`, `pyproject.toml:42-43`.
- **Still open:** empty `VANTAGE/docs/detections/ssh-bruteforce.md` (offered to write it from the case page); Argus push as above.

### JSON-LD review (owner pasted an outside suggestion, 2026-11-28)
- The claim "the site has no JSON-LD" was wrong: `Base.astro` already emits a fuller `Person` + `WebSite` graph (credentials, alumniOf, address, knowsAbout, sameAs). Not duplicated.
- Added: `alternateName` "Aatheswaran Sanjayan" (the Credly name) and ORCID `https://orcid.org/0009-0001-3025-2263` in `sameAs` via `seo.moreProfiles` (search engines only; not in the footer). **ORCID to be confirmed by the owner:** the public record's name is "AATHESWARAN.S", with no works or website, so ownership can't be verified from outside. Remove it from `seo.moreProfiles` if it isn't theirs.
- Profile README contact line: Credly added.- **ORCID taken off the site** (owner: "has a bit of a problem", will confirm tomorrow): `seo.moreProfiles` is empty again; re-add `https://orcid.org/0009-0001-3025-2263` there once confirmed. Profile README: Portfolio row added to the projects table (f5d53b2). GitHub's edit-profile page showed the Website field filled in but unsaved when last seen.

### Site icon for Google (owner, 2026-11-29)
Google's results showed a generic globe: the site only had `favicon.svg` (no `.ico`, PNG or apple-touch icon, all 404). Owner chose to keep the `>_` terminal mark. Added, all rendered from `public/favicon.svg` (the script is not kept in the repo; re-render with `@resvg/resvg-js` if the mark ever changes): `favicon.ico` (16/32/48 px; Google wants a multiple of 48), `apple-touch-icon.png` (180, full-bleed), `icon-192.png`, `icon-512.png`, `site.webmanifest`, linked in `Base.astro`'s head. Google updates results icons slowly (days to a few weeks after a re-crawl); the site name there still shows "Vercel" until it re-reads the WebSite data (`name: Aatheswaran S.`). Don't change the icon again soon: Google re-learns it each time.

### Google indexing status (owner's Search Console, 2026-11-29)
Sitemap: Success, 5 discovered pages. `/cases/argus` is indexed; `/cases/vantage` and `/how-did-i-know` are "Discovered – currently not indexed" (normal for a new site; Google has queued them); `/cases/trustvox` is "unknown to Google" for now. Owner already requested indexing for each; don't repeat. To help discovery, a "Case study" link was added to the top of the **VANTAGE** (5362405) and **TrustVox** (e1db777) READMEs. **Argus README deliberately not touched**: the GitHub copy is the old July snapshot and the newer local branch is unpushed; add the case-study link when that is pushed. Re-check Search Console in about a week.



### Polish after go-live (owner, 2026-11-29)
- **Intro:** "speed up x4" is now a dedicated button (was: click anywhere); the visitor panel reads "visitor file" (recruiter lane: "recruiter file"), no case number, so "0001" stays the owner's (homepage portrait).
- **Vesper:** longer robe, torn at the hem; robe ripples (always a little, faster in flight and streaming behind him, `--trail` set in `body.ts`); the flight leans into the travel, strongest mid-flight, capped 15 degrees. Flight paths and timings untouched. New lines: résumé "one page. his whole story. go on, download it.", cloud "the cloud. he makes sure only the right people get in." (the old 80% line is gone everywhere).
- **Pinch-zoom lag fixed:** the background canvas and Vesper's relayout now wait 160 ms after the last resize event instead of running on every one.
- Tests: 300 pass. Not re-measured with Lighthouse (transform-only animations, no new script).

### Mobile pass (owner, 2026-11-29)
Tested at 390 and 360 px with Chrome mobile emulation (touch, `isMobile`) against the production build. Not yet tried on a real phone or an iPhone (keyboard behaviour, 16px no-zoom).
- **Name field** (intro): inline after `export NAME=` with a blinking block cursor (`caret-shape: block`) and a small `enter ↵` button, so phones have a way to submit. On phones the field wraps to its own row and gets a faint dashed underline plus 44 px height. The button and field are removed together on submit (the button used to stay on screen). Field scrolls into view on focus.
- **Empty name:** Vesper now asks "play anyway (y) / skip, show me the portfolio (n)" instead of carrying on. Skip closes the intro.
- **Page wider than the phone (fixed):** the certifications section label's no-wrap summary ran past the screen edge; `SectionLabel.astro` now wraps its meta under the command on phones.
- **Tap targets:** on `pointer: coarse`, links get an invisible bigger hit area and buttons (`.replay`, `.copy`, `.i-skip`, `.i-btn`, `.i-link`) are at least 44 px tall (`global.css`).
- **Live terminal `help`** reflowed into short lines (it wrapped raggedly on phones). Palette placeholder is shorter on phones.
- Checked and fine: landing, recruiter lane entry, phish game, last-chance name prompt, live terminal, command palette, hamburger menu, companion toggle, case pages, `/how-did-i-know`, 404, homepage (no sideways scroll at 360 and 390).
- The dev server restarts itself mid-session on this machine ("Vite module runner has been closed"); test intro flows against `npm run build` + `npm run preview:headers` instead.
