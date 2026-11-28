# Decisions (v1)

Everything agreed after the original brief ([portfolio-build-prompt.md](../portfolio-build-prompt.md)).
Where this file and the brief disagree, **this file wins**. Each phase chat should read this first.

Last updated: 2026-11-27 (Phase 8: case pages, photo, server functions, see §17).

---

## 1. What changed from the brief

### Dropped
- `whoami` in the reveal. Replaced by the prompt itself changing from `visitor@aatheswaran` to `<name>@aatheswaran` after `export NAME=…`.
- No display/screen, language, or colour-scheme lines. The owner explicitly does not want these.
- No `/changelog` page.
- The ASCII `cowsay` art. It looked broken. The keeper speaks through a real speech bubble instead.

### Accuracy fixes (golden rule: never show a guess)
- **Windows on Firefox/Safari:** 10 and 11 can't be told apart there. Print `Windows` (no 10/11, no roast). Never skip the line.
- **Battery at 100% + charging:** desktops with no battery report exactly this. **Skip** that case entirely.
- **GPU software rendering:** if the WebGL renderer is `Microsoft Basic Render Driver`, `SwiftShader`, `llvmpipe` or contains `software`, the browser isn't using the GPU. Don't print it as a GPU. Show `software rendering` and roast that hardware acceleration is off.
- **GPU on hybrid laptops (Intel + RTX):** request WebGL with `powerPreference: 'high-performance'`. Also try WebGPU `navigator.gpu.requestAdapter({powerPreference:'high-performance'})` → `adapter.info.vendor` / `.architecture`. If WebGL says Intel and WebGPU says NVIDIA, show both: `Intel Iris Xe + NVIDIA (lovelace)`. WebGPU never gives the exact model, only vendor and architecture.
- **CPU threads** (`hardwareConcurrency`): skip on Safari (it caps the value).
- **Memory** (`deviceMemory`): Chromium caps at 8 and rounds down, so always phrase it as `at least N GB`.

### Engineering notes found during planning
- **No-flash intro:** deciding intro vs. no intro must happen *before first paint*, which needs one tiny inline script. Allow exactly that one script in the CSP by its SHA-256 hash (static content gives a static hash). Every other script is an external file. Add a CI/build check that fails if `dist/` has any other inline `<script>`.
- securityheaders.com only grades the **HTTP header** CSP, not `<meta>`.
- **Permissions-Policy:** don't deny `battery` or the `ch-ua-*` client hints, or our own detection breaks.
- **Overlay without JS:** the intro overlay must be *created* by JS, never sit in the HTML. The inline script adds `class="js"` to `<html>`.

---

## 2. The keeper (mascot)

An **original** character. Not Marvel's Red Skull: no copying that design, the Hydra logo, the Vormir setting, the name or the film's lines. The *vibe* is a hooded grim reaper with a crimson skull.

**Look (owner approved the comic style + colour of the first sheet, wants it more detailed and menacing):**
- Grim-reaper silhouette: tall pointed hood, long tattered robe and a tattered shoulder mantle, floats (no feet), wisps at the hem.
- **Scythe in one hand**, **lantern in the other**. The lantern glows the site's radar blue (`#7AA2FF` / `#B9CCFF`). The scythe is an original design, not copied from any game.
- **Crimson skull**: base `#C42B30`, shadow `#6E1216`, highlight `#FF8F84`, halftone dot shading, a crack, cheekbones, a nasal cavity, upper teeth, and a **separate jaw** that moves when he talks.
- **Eyes** use `--alert` `#FF6B5E` and pulse in sync with the `● observing` dot. They're the only red besides that dot.
- **Skeletal hands** with proper finger joints, gripping the scythe staff and the lantern ring.
- Comic ink style: black outlines (`#04040A`), a blue rim light on one edge, flat cel shading plus halftone.
- **Expressions:** `idle`, `sus` (one brow up, squint), `smirk` (jaw tilted), `angry`, `laugh` (squint, jaw bouncing), `surprised` (wide eyes, jaw dropped). Driven by brow paths, eye ellipse size and jaw transform.
- **Talking:** the jaw opens and closes while his bubble text types out.
- Animations: slow float, lantern swing, hem sway. All off under `prefers-reduced-motion`.
- Name: `keeper` for now (owner may rename).

**Where he appears:** landing (reacts when you hover the options: smirk on [1], sus on [2]), name screen, the whole reveal, homepage companion, 404.

---

## 3. Intro: the readable reveal

Problem with the first mockup: the terminal alone was hard to read for non-technical visitors and got boring.

**Layout: three parts at once**
1. **Keeper + speech bubble** (left). Plain-English sarcasm in Familjen Grotesk, readable size.
2. **Terminal** (centre). Real commands and real-format output, in Fragment Mono. This is the flavour for technical visitors. Comments are optional here because the keeper says the roast.
3. **Subject file** (right). A dossier that fills in plain rows as facts arrive (`Graphics  RTX 4060`, `Battery  68% · charging`), with a short highlight on each new row. During the name screen it shows `Name ▒▒▒▒` redacted until they answer.

At ≤1240px the dossier drops under the terminal; at ≤760px it all stacks (keeper small beside the bubble).

**Pacing (so it doesn't get boring)**
- Quick facts arrive in bursts with no roast. Juicy ones get a keeper line.
- Typing is fast (≈14–40ms/char) with tab-completion on long paths.
- Clicking anywhere fast-forwards (×4).
- **Act 1: your device.** OS, GPU, battery (+ time left), CPU threads, memory, browser, local time.
- **Act 2: how you behaved.** Keeper: "now the fun part. how you behaved." Where you came from (referrer), what you clicked with (mouse/touch/pen/keyboard), decision time on the landing, hovering over "recruiter" before picking [1], how the name was typed (paste/autofill/backspaces/long stare), tabbing away, visit count, GPC on, webdriver = bot.
- Then a **Wazuh-style alert** about the visitor (`Rule: 100420 (level 3) -> 'Curious human detected'`, `mitre: T1592`).
- **Act 3: "want more of you?"** Buttons `yes. test me.` / `no. show me his work.` (keys y/n). Yes runs:
  - **Reflex test:** his eyes go dark, then flash; click as fast as you can. Early clicks get teased, one retry.
  - **Typing test:** type `aatheswaran is hired`; measure WPM and corrections. Pasting gets roasted.
- **Verdict:** "i didn't track you. i just paid attention." / "every site sees this. most just don't tell you."
- Then the terminal **goes live** (see §5) with a `continue ↵` button.

**Fast lane / recruiter flow** is unchanged from the brief.

**XSS in the name field** (`<script`, `' or`, `--`, `${`, `../`): print a Wazuh alert (`Rule: 31106 (level 6) -> 'Injection attempt in NAME'`, `result: blocked. CSP says no.`), the keeper says "nice try.", then continue with the cleaned name.

---

## 4. Signals, terminal commands, roasts

More sarcasm than the brief. Always roast the **device or behaviour**, never the person.

| Signal | Terminal | Dossier | Roast (examples) |
|---|---|---|---|
| OS | `uname -o` | System | Win11: "windows 11. have you turned off copilot yet, or is it reading this too?" · Win10: "windows 10. support ended. you like living dangerously. so do i." · macOS: "a mac. let me guess, you'll tell me about it." · Linux: "linux. you've told at least three people this week." · Android: "android. you like freedom." · iOS: "an iphone. the walled garden let you out for a bit." · `Windows`: "windows. which one? your browser won't say. loyal." |
| GPU | `lspci \| grep -i vga` → `01:00.0 VGA compatible controller: …` | Graphics | RTX: "an RTX 4060. all those cores, and you're using them to read my portfolio." · hybrid: "two GPUs. the intel one is doing all the work right now. classic." · Apple: "apple silicon. of course it is." · Intel only: "integrated graphics. office laptop. IT department says hi." · phone GPU: "a phone GPU. reading on the go. respect." · software: "your browser isn't even using your graphics card. hardware acceleration is off. i'm judging." |
| Battery | `cat /sys/class/power_supply/BAT0/capacity` (tab-complete) | Battery `68% · charging · full in 40m` | ≤10%: "{p}%. and you chose to spend it here. bold." · ≤25%: "{p}% and not charging. don't you ever charge it?" · has time left: "{p}%, about {t} left. spend it wisely. hire me." · charging: "charging. settling in. good." · ≥80%: "fully charged. someone's organised." |
| CPU threads | `nproc` | CPU threads | ≥16: "{n} threads. all of them, reading about me." |
| Memory | `grep MemTotal /proc/meminfo` | Memory `at least 8 GB` | none (quick) |
| Browser | `echo $BROWSER` | Browser | chrome: "google already knew all of this, by the way." · safari: "apple already knew all of this." · edge: "bold choice. microsoft thanks you personally." · brave: "privacy nerd. we'd get along." · firefox: "a person of culture." · opera: "didn't know people still—never mind." |
| Local time | `date` | Local time (+ Time zone if not Asia/Kolkata) | 12–5am "can't sleep either?" · 5–8am "early bird or never slept?" · Fri after 6pm "friday night and you're here. respect." · weekend "job hunting on a weekend? dedicated." · other tz "it's {time} where you are. hello from chennai." |
| Referrer | `grep Referer /var/log/nginx/access.log \| tail -1` | Came from | linkedin: "you came from linkedin. so the post worked." · google: "you googled him. flattering." · github: "you've seen the code and you're still here?" · x/t.co: "from x. brave of you to leave." · other: "from {host}. noted." |
| Pointer | `cat /dev/input/last_event` | Clicked with | mouse: "a mouse. a desk person. serious about this." · touch: "tapped it. phone in one hand." · keyboard: "pressed a number key. a keyboard person. we'd get along." · pen: "a stylus. fancy." |
| Decision time | `time ./choose` → `real 0m3.412s` | Decision time | >5s: "{s}s to pick between two buttons. i timed it." · <1.2s: "{s}s. didn't even read the options." |
| Hesitation | `grep recruiter ~/.cursor_log` | Hesitated | "you hovered over 'recruiter' for {s}s. tempted. i saw." |
| Name typing | `history \| tail -1` | Name typed | paste: "pasted it. couldn't even type it." · autofill: "your browser typed it for you. it knows you better than i do." · backspaces: "{n} backspaces. you misspelled your own name." · stare >5s: "stared at the prompt for {n}s first." |
| Tabbed away | `jobs` → `[1]+ Stopped ./intro.sh` | Left the tab | "you tabbed away mid-intro. i waited. i always wait." |
| Visits | `last {name}` | Visit | 2–4: "back again." · same day: "back already? clingy." · days later: "last here {n} days ago. missed me?" · 5+: "at this point just hire me." |
| GPC | `echo $GPC` | Privacy signal | "global privacy control is on. respected. i'm not selling anything anyway." |
| Webdriver | `echo $WEBDRIVER` | Automation | "a bot. hello, crawler. index me well." |

**Owner wants more signals later** (an upgrade after v1): permission-based location → city + weather (Open-Meteo), and more "skit" style interactions.

---

## 5. Live terminal easter eggs (after the reveal)

All output uses `textContent`. Up arrow recalls history.

`help` · `ls` · `ls -la` (shows `.secrets`, `.keeper`) · `cat about.txt` · `cat resume.pdf` ("binary file. try `sudo hire-me`") · `cat .secrets` ("there are no secrets. only logs." + laugh) · `ls case-files` · `whoami` ("you forgot already?") · `history` · `nmap` (22 filtered, 443 open, "1337/tcp (you wish)"; "scanning me? on my own box? cute.") · `sudo hire-me` (mail subject; "finally. a person of taste.") · `sudo su` / `sudo -i` ("{name} is not in the sudoers file. this incident will be reported." / "reported. to me.") · `rm -rf /` (angry: "on MY box? logged. twice.") · `vim` (stuck until `:q` → "you escaped vim. most don't.") · `ping keeper` (`ttl=666`, "always here.") · `coffee` (`418 i'm a teapot`) · `matrix` ("wrong portfolio. this one has standards.") · `hack` ("no.") · `thanos` ("i've been expecting you.") · `fortune` · `date` · `uptime` · `clear` · `exit` (goes to site) · unknown → `bash: x: command not found`.

---

## 6. Keeper on the homepage (companion)

- Small keeper fixed bottom-right with a bubble. Greets on arrival ("welcome in, {name}. i'll be around.").
- Hovering a case row gets a line: Vantage "a whole SOC. in his house. he attacks himself for fun." · Argus "a port scanner that explains itself. unlike most people." · TrustVox "reviews that pay you. in tokens. i get paid in fear." · Résumé "one page. his whole story. go on, download it." · contact links "go on. say hi. i'll be watching the inbox."
- Idle 30s: "still reading? good."
- Click him for a small menu: show me his work / how did you know all that? / banish keeper ("i'll be back. i always am."). A `summon keeper` link in the footer brings him back.

---

## 7. Phase plan

| Phase | Scope | Suggested model |
|---|---|---|
| 1 | Astro setup, tokens, fonts, background, base layout, static homepage, content collection for cases, folder architecture | (done in the planning chat) |
| 2 | Intro engine: sequencer, probes + tests, landing, recruiter lane, name screen, readable reveal (3-part layout), acts, tests, alert, verdict. Uses a simple placeholder keeper | **Opus 5.5** (accuracy logic, async flow) |
| 3 | Keeper character: detailed SVG component, expressions, talking jaw, animations, wired into the intro | **Opus 5.5** (hardest visual work) |
| 4 | Live terminal easter eggs, homepage companion, toasts, console message, idle title, 404 | **Sonnet 5.5** (mostly wiring and copy) |
| 5 | Case study pages, writeups auto-enable, SEO (OG image, sitemap, JSON-LD), CSP + headers, security.txt, Vercel deploy, Lighthouse | **Sonnet 5.5** (switch to Opus only if CSP hashing fights back) |
| fixes | Small bugs, copy tweaks | Sonnet 5.5, or Haiku 5.5 for one-line text edits |

**Proposed, not yet confirmed by the owner:** a `/how-did-i-know` page (each reveal line, the API behind it, how to block it), `/detections` (Sigma/Wazuh rules + ATT&CK heatmap), `/colophon`, `/lab`, `/now`, an HTML `/resume` with print styles.

---

## 8. Homepage additions (Phase 2)

**Achievements row**, between the status row and the case files. Data is in `src/data/site.ts` → `achievements` (from the résumé):
- Top 1%: TryHackMe worldwide (270-day streak)
- IEEE: paper accepted at ICRETM (published Feb 2027)
- 9.32: CGPA, B.Tech CSE, SRMIST
- 7th: ShellSmash CTF
- Most liked: Defy 2025 hackathon (Devfolio)

Style: a single horizontal band of figures, not cards. Each item has a large figure (Familjen Grotesk 600, tight tracking), a label under it in `--text-2`, and an optional detail in mono `--muted`. Thin `--line` dividers between items. It wraps to two columns on a phone. Section label: `$ cat ./achievements`. Plain HTML, no JS.

---

## 9. Owner feedback after testing Phase 2 (v2 of the intro)

Agreed 2026-11-26 after the owner tested the first Phase 2 build. **Where §9 disagrees with §2–6, §9 wins.**

### The keeper is called Vesper
A soul trapped in this portfolio, bound to guide travellers through Aatheswaran's work. Sarcastic, a bit menacing, never mean. Layers: menacing → funny → nervous (with recruiters). Every line is tagged with a mood that drives pose + eyes.

### Pacing and structure (Phase 2)
- Much faster: typing ≈3× quicker, short gaps. Whole reveal ≈20s, not ≈60s.
- The reveal opens by **announcing the programme**, as a numbered list: `1. your machine` · `2. how you behaved` · `3. a little test (optional)`. The current act is shown in the terminal bar.
- **Act 1 opens with the laptop config in one go:** a `neofetch`-style block (system, graphics, CPU threads, memory, battery, browser, local time). Then Vesper comments on only the 1–2 juiciest facts. No more one command per fact.
- **Act 2** keeps only things worth a line: came from, hesitated on "recruiter", how the name was typed (now including typing speed), tabbed away, returning visit, GPC, bot. Dropped: "clicked with", normal decision time, "first login".
- **Typing test removed** (`aatheswaran is hired`). Typing speed comes from the name instead: time taken + backspaces, and WPM only when the name has 5+ letters (shorter is too noisy to be honest).
- Act 3 is just the reflex test (optional).

### Live reactions (Phase 2 logic, Phase 3 visuals)
- **Tab switch:** the moment the visitor comes back, Vesper interrupts whatever he was saying: "you skipped me? mid-sentence? disrespectful." It's also logged in act 2.
- **Name refusal still plays the game:** ~8s idle → "don't trust me? fill it." while pointing at the Name row; again at ~18s. Empty Enter → "fine. keep your secrets." and the scan continues as `visitor`. Before the verdict: "still don't want to tell me your name? …don't you." with one last chance (and a "no" button).
- **Entrance:** after the landing lines, Vesper cuts in front of the options: "wait. where do you think you're going?" Option [1] becomes "fine. lead the way." → "follow me." → name screen.
- **Recruiters:** Vesper gets visibly nervous: "oh. a recruiter. i'll behave." Two choices: "play the 20-second version" (act 1 + verdict) or "just show me the work" (fast lane). This replaces the brief's "no roasting in this lane".
- **Returning visitors** are remembered with the date: homepage greeting `welcome back, Sam. last here Tuesday, 11:40 pm.` (local only).

### Vesper the character (Phase 3)
Layered SVG, CSS-animated, no animation library:
- Skeleton eyes: dark sockets with red pin pupils that follow the cursor and look at the name field while typing.
- A mouth that moves properly: several jaw shapes timed to the bubble text.
- Hands: pointing (scythe at the Name row), gripping the terminal edge, peeking.
- Poses: enter/block the path, peek over the terminal with just head + fingers, duck behind the panel and pop up with a bubble, lean in to read the typing, hide (recruiter).
- Phase 2 drives these through a `data-pose` attribute on the placeholder; Phase 3 draws them.

### Ask Vesper (Phase 4, extends §5–6)
The live terminal and the homepage companion answer plain questions with **scripted, keyword-matched answers**. No AI API: nothing the visitor types leaves the browser (golden rule) and it stays tiny.
- `who are you` → his backstory (a soul trapped here, guiding travellers).
- `tell me a joke` → a curated list of genuinely funny, non-mean jokes (owner approves the list).
- "looking for projects / certs / contact / résumé" → points to and scrolls to that section.
- "about him" → the about text plus a few facts from `site.ts`.
- The answer bank is lazy-loaded only when someone opens the terminal or companion.

### Homepage: certifications + TryHackMe badges (when the owner provides assets)
- **Certifications** get their own section with real weight: CompTIA Security+ and Google Cloud ACE with badge image, issuer, date and a Credly verify link.
- **TryHackMe** section: the owner's important badges as images, self-hosted in `src/assets/badges/` (no hotlinking, CSP stays strict).

### Weight budget
- Intro JS is **only downloaded when the intro plays** (dynamic import). Returning visitors and skippers get just the tiny boot script.
- Intro + Vesper ≤ ~25 KB gzipped. Vesper is one inline SVG (~6–10 KB). No Lottie, no images, no libraries.

---

## 10. Vesper on the site: lurking mode + the tomb (Phase 4, needs Phase 3's character)

Agreed 2026-11-26 (Phase 2 chat, second round of feedback). Replaces the small static companion in §6.

### Lurking mode (on by default for the first 2–3 minutes on the site)
- Vesper drifts around the homepage (and every other page) **in the margins and behind content**, never over text, so reading isn't disturbed. Easy to spot against the transparent background.
- As each section scrolls into view (IntersectionObserver), he points at something in it and says a line. **Random pick per visit**, from a pool per section, so it isn't the same every time.
  - Achievements: **always** points at "Top 1%" at least once (that's the flex). Others: "placed 7th. still tried. respect." · "9.32. he studied. i haunted." etc.
  - Photo / ID card: "cute, isn't he? 😏". Same for everyone (see below).
  - Case files, experience, contact: a jab or a hype line each.
  - "still scrolling? impressed, aren't you."
- **Emoji are allowed in Vesper's speech only** (an exception to "no emoji icons", which is about UI icons).
- After 2–3 minutes he leaves with a rotating sarcastic excuse (3–4 variants: "my bones are hurting. i'm 600 years old.", "union break. even the dead get one.", …). Before going he **tells the visitor about the lurk toggle**, then turns into the tomb. Lurking then stays off unless the visitor switches it back on (remembered in localStorage).

### The tomb (bottom-right, always there)
- A small tombstone. While Vesper is lurking: just the tombstone. While he's "home": his face peeks out of it.
- Click it, or type **`v3sper`** (the 3 is deliberate) anywhere on the page, and he comes out to help.
- It's a **help tab / static chatbot**: suggested questions as chips (projects · certs · résumé · contact · about him · tell me a joke · who are you?), plus a free-text box matched on keywords. Unknown input → a funny "i'm dead, not psychic" line and the chips again.
- Answers scroll to and point at the right section. "about him" repeats the about text + facts from `site.ts`.
- **Jokes:** a curated list of 20–30 genuinely funny, non-mean jokes (skeleton/ghost puns + security/dev humour). Drafted in Phase 4, **owner approves the list** before shipping.
- More easter eggs in the same answer bank (shared with the live terminal, §5).
- The lurk toggle lives in the tomb's menu.

### Gender: not guessed (golden rule)
Guessing gender from a name is a guess, and it misfires publicly (Sam, Alex, Kiran…). Instead:
- Vesper's "glazing" lines about Aatheswaran ("cute, isn't he?") are the same for everyone.
- Optional, if the owner wants it: a vibe choice in the intro (`hype him up` / `roast me`) that the visitor picks themselves. It changes Vesper's tone for them. Not built until confirmed.

### Weight and comfort
- Same inline SVG as the intro, CSS transforms only, no 3D, no libraries. Companion code + answer bank lazy-loaded after the page is idle; jokes/answers as a small JSON.
- Pauses when the tab is hidden. Under `prefers-reduced-motion` he never lurks: tomb only.
- Never blocks clicks (pointer-events off while lurking), never covers the résumé button or contact links. A "go home, Vesper" option always works.
- Golden rule still applies: anything he says about the visitor must be something the browser confirmed.

---

## 11. Certifications + TryHackMe on the homepage

Agreed 2026-11-26 (Phase 2 chat).

### Certifications (data done: `src/data/credentials.ts`, images in `src/assets/badges/credly/`)
- Fetched once from the public Credly JSON; refreshed on request. No live calls from visitors' browsers.
- **Security+ and Google Cloud ACE** get full weight: Credly badge image + name + one plain line on what it proves + "valid until" + "verify on Credly ↗".
  - Security+: "Vendor-neutral proof of core security skills: threats, secure architecture, incident response, governance."
  - ACE: "Deploys and runs workloads on Google Cloud: IAM, networking, compute, monitoring."
- The six Google Cloud skill badges: a smaller row (image + name). Course certificates: owner decides whether to include.

### TryHackMe (data: `src/data/tryhackme.ts`, images: `src/assets/badges/tryhackme/`)
- TryHackMe blocks automated fetches (bot checkpoint), so the data is a **snapshot the owner saves from their own browser**; "refresh THM" re-imports it. Never fetched from visitors' browsers (golden rule + CSP).
- A **stats card in the site's own style** (not a pixel copy of TryHackMe's card): Top %, streak, badges, rooms, level, an activity heatmap if the data has it, then the 8–12 badges the owner picks, and "view all 37 on TryHackMe ↗".
- Badge images self-hosted.

### When
Built in the Phase 2 chat (2026-11-27). Order: hero → achievements → certifications → case files → TryHackMe → experience. Streak shown as TryHackMe's "295-day best streak" (current streak is 0, so never call it current).

---

## 12. Education + off-duty (hobbies) on the homepage

Agreed 2026-11-27 (owner request, built on branch `homepage-education`).
- **Education** after experience: `$ cat ./education`, same dated rows as experience (`Experience.astro` now takes `id` / `command` / `items` props). Data: `education` in `src/data/site.ts`, from the résumé (B.Tech CSE, SRMIST Ramapuram, 2023–2027, CGPA 9.32). LinkedIn needs a login, so the résumé is the source.
- **Off-duty** at the bottom, after education, before contact: `$ cat ./off-duty`, a small band like achievements. Cricket (fast bowler, division cricket), football (defender), guitar (plays for fun). Data: `hobbies` in `site.ts`.
- Order now: hero → achievements → certifications → case files → TryHackMe → experience → education → off-duty → contact.
- Phase 4: Vesper's lurking needs line pools for these two sections too (e.g. a fast-bowler joke).
- **Scroll reveal** (same branch): section labels, rows, band items, card parts and the contact footer fade + slide up (0.7s, 28px) as they scroll into view, side-by-side items staggered 70ms. Tiny IntersectionObserver script (`src/components/Reveal.astro`, bundled, not inline) + `.rv/.in` in `global.css`. Only elements the script marks are hidden, so no JS / reduced motion = everything visible. The hero never animates. (A pure-CSS `animation-timeline: view()` version was tried first: too subtle, and it left the last footer line half-faded because the page can't scroll past it.)

---

## 13. Phase 4 decisions (lurking, tomb, live terminal)

Agreed 2026-11-27 in the Phase 4 chat. **Where §13 disagrees with §10, §13 wins.**

- **Copy approved:** the 26 jokes (`src/lib/vesper/jokes.ts`), every per-section line incl. education + off-duty (`src/lib/vesper/lines.ts`), chatbot answers (`answers.ts`) and the expression/pose for each line, as drafted in the chat.
- **He lurks for the first 2.5 minutes of every visit** (owner: "it makes the page alive"), not just the first. A visit = a tab session: the 2.5 minutes carry across pages and stop once he's left. Leaving does **not** turn lurking off; only the tomb's switch does (remembered in localStorage). "go home, vesper" ends it for this visit only.
- Because of that, the toggle reminder changed from "lurking's off until you turn it back on" to: "if you miss me, i'm in the tomb, bottom-right. click it or type v3sper. sick of me lurking? the switch is in there."
- **Where he lurks:** in the side margins when they're ≥100px (about 1366px+ wide screens), mirrored in the right margin. Narrower screens: he peeks over the bottom-left screen edge and rises out of the corner while he talks. Always `pointer-events: none` while lurking.
- **Pointing:** each section once per visit, only after its scroll-reveal item has `.in` (+0.9s), at most one line every 6s (start to start). Achievements always lead with Top 1%.
- **Ask Vesper** answers that go somewhere ("projects", "certs"…) close the chat / intro, scroll there and he points at it. In the live terminal, anything that isn't a command is tried as a question before `command not found`.
- "about him" is in Vesper's voice ("he works on…"), not `site.intro`'s first person.
- The 404 has its own Vesper on the page and **no tomb** (one keeper instance per page; the 404 is a dead end anyway).
- Under reduced motion: no lurking, no gliding; the tomb + chat still work, answers just scroll; the lurk switch is disabled with a note.
- **Wandering, not gliding** (owner, after first look): he flies along a random spline through 1–3 waypoints with a slow wobble and leans into the turn, never a straight line or a zig-zag. He stays inside his margin unless he's crossing to the other one. A new wander every 5–9s when he has nothing to say.
- **Header** (owner: "sections clubbed properly"): sticky, with a hairline once scrolled, a monogram brand, and five grouped links in page order of first appearance: **About** (hero, achievements, off-duty) · **Credentials** (certifications, TryHackMe) · **Work** (case files) · **Experience** (experience, education) · **Contact**. The group you're reading is underlined (`aria-current`). A clicked link stays lit until you scroll yourself. Phones: links fold into a menu next to Résumé (a `<details>`, works without JS). Page order is unchanged.
- **Round 4 extras** (owner: "the ideas are great, implement it"), all built in Phase 4:
  - **Secrets tracker:** 12 easter eggs (`src/lib/vesper/secrets.ts`), found ones kept in localStorage `aat_found` (known ids only), a toast per find, the list in the tomb ("secrets n/12", or ask about secrets). Found = name, hidden = a hint.
  - **Poke Vesper:** clicking him while he lurks: "what." → "stop." → "i have a scythe." → "i'm reporting you to the admin." (was "i'm telling him.", changed by the owner 2026-11-27: "him" read as unclear) → "that's it. i'm moving." and he flies off (a secret). Settled in a margin he sits above the content so he can be clicked; mid-flight he's behind it.
  - **Reactions** (once per visit, events only, nothing stored): hovering a case row leans + a line; selecting a chunk of text; scrolling very fast by hand; reaching the bottom after seeing every section; the konami code.
  - **Time-of-day + seasons** from the browser's own clock: an extra arrival line at night / early morning, a brighter lantern at night; Halloween (24 Oct–1 Nov, orange lantern), Diwali (±2 days, gold lantern, dates through 2030 in `lines.ts`), December (18 Dec–1 Jan, snow on the tomb). `?season=` previews one.
  - **Ctrl/⌘+K jump bar** (`palette.ts`, loaded on first use): `cd work`, `open case-files/…`, `cat resume.pdf`, `man how-did-i-know`, `ask vesper`, `ls ~/.secrets`, `mail …`. Button in the header.
  - **`/how-did-i-know`** (was a §7 proposal): every intro line, the API behind it, where it works and how to block it, plus what the site never does. Data in `src/data/disclosure.ts`; keep it in step with the probes. Linked from the footer, the verdict (`man how-did-i-know`), the chatbot and the jump bar.
- **One Vesper switch, easy to find** (owner, UI round): a ghost button in the header (lit while he lurks) and the chat's footer button ("go home, vesper" ⇄ "free vesper") are the same switch. Out → home means he stays home on later visits too; home → out gives a fresh 2.5 minutes. The old "lurking: on/off" switch inside the tomb is gone. His exit line now points at the ghost.
- **Header is a floating glass bar** (see-through, blurred, hairline edge, more solid once scrolled).
- **Hover everywhere** (owner: "the project rows' hover, on every field and button"): rows/cells light up and slide or lift (experience, education, achievements, off-duty, certifications, credly strip, TryHackMe stats, /how-did-i-know rows); buttons and links get small icon motions; every button presses in on click.
- Status reads just "open to work" (owner: "mid-2027" meant nothing there). TrustVox uses the **Grok** API (xAI), as on the résumé.
- **Education:** Class 12 (+2, Computer Science), Edustar International School, Feb 2023, grade 74% (from the owner's LinkedIn). 10th left out on purpose.
- **Deferred upgrade (owner: "no need now, note it"):** the brief's Android phone-model line (`getprop ro.product.model` → e.g. "Galaxy Note10", roast "still rocking it? respect."). Chromium on Android only, via `navigator.userAgentData.getHighEntropyValues(['model'])`, shown only when the code is in a small lookup table (Samsung `SM-…`, OnePlus/Oppo `CPH…`, Pixel), else skipped. Never built; don't build until asked.
- Intro audit against the brief §5 (Phase 4): everything present or deliberately changed by §3/§4/§9; the only gap is the phone-model line above. Fixed on the way: the 18s name nudge claimed "i already know your battery level", which isn't true where the browser gives no battery.
- **Recruiter view** (owner, Phase 4): a calm mode for people hiring. `<html data-mode="recruiter">`, remembered in localStorage `aat_mode` (`src/lib/mode.ts`).
  - On via the header briefcase (phone: menu item "recruiter view"), `./recruiter-view` in Ctrl+K, the link `?r=1` (for job applications; `?r=0` turns it off), or by choosing "I'm a recruiter" in the intro.
  - What it does: no intro, a **TL;DR panel** on top of the homepage (role + status, facts as chips, the internship, the three case files, Résumé / Email / LinkedIn, "exit recruiter view"), Vesper says "oh. a recruiter. i'll behave." and stays in his tomb (the chat still works), no typing/counting flourishes.
  - The homepage's inline head script now also reads `aat_mode` / `?r=` before paint (no flash of the intro or the panel). Phase 5 hashes this script for the CSP, so hash the final version.

---

## 14. Phase 5 part 1: SEO, security headers, writeups held back

Agreed 2026-11-27 (Phase 5 chat, part 1). Part 2 = case study pages + Vercel deploy + Lighthouse, **on hold until Phase 6 is done** ([PHASE-6.md](PHASE-6.md)); leftovers checklist in PROGRESS.md.

### Writeups: not featured yet (owner)
- `features.writeups = false` in `src/data/site.ts`. While off: no nav link, no homepage section, no `/writeups` routes, no sitemap entry, no Ctrl+K entry, and nothing in the HTML source. `scripts/check-dist.mjs` fails the build if any of that leaks.
- The collection and the auto-enable logic stay (brief §8): set the flag to `true` and the section, nav link, Ctrl+K entry, `/writeups` and `/writeups/<id>` appear once there's a non-draft post (`src/lib/writeups.ts`, `src/pages/writeups/[...path].astro`, `src/components/Writeups.astro`).
- The "writeups collection is empty" build warnings are gone: the content loader skips the folder while off or empty, and `getCollection('writeups')` is never called while off.

### SEO
- **Goal:** first result for "Aatheswaran" / "Aatheswaran S", with a title and description that say who he is.
- Homepage title: `Aatheswaran S. — Blue-team & cloud security, SRM CSE` (52 chars). Description (155 chars): "Aatheswaran S., final-year CSE student at SRM: blue-team detection and cloud security. CompTIA Security+, Google Cloud ACE, TryHackMe top 1%. Open to work." Both in `site.ts`.
- Person JSON-LD (`@graph` with a WebSite): name, alternateName (`Aatheswaran`, `Aatheswaran S`), jobTitle "Cybersecurity student (blue team, cloud security)" (not "Security Analyst": he's a student, and the golden rule applies to claims about him too), alumniOf SRMIST, knowsAbout, hasCredential (Security+ and ACE with issuer, dates and Credly verify URL), award (TryHackMe top 1%), sameAs LinkedIn/GitHub/TryHackMe/Credly. Lists in `seo` in `site.ts`.
- OG/Twitter image: generated at build (`src/pages/og.png.ts`, satori + resvg, 1200×630) in the site's style: dot grid, radar rings + sweep, prompt line, name in Martian Mono 800, the three credentials, "open to work", the domain. Static (non-variable) font files are devDependencies for this only, so Martian Mono is at normal width, not 112.5%.
- Sitemap via `@astrojs/sitemap`: home, the three cases, `/how-did-i-know`. Never the 404 or writeups (while off); `?r=1` isn't a route, and the canonical always drops query strings. `robots.txt` and `security.txt` are endpoints built from the domain.
- **Domain = one line:** `const SITE` in `astro.config.mjs`. Canonical, sitemap, robots.txt, og:image, JSON-LD and security.txt's Canonical all derive from it. Placeholder `aatheswaran.dev` until bought.
- Google Search Console: `seo.googleSiteVerification` in `site.ts` (paste the token; empty = no tag). DNS TXT verification on the domain is the alternative and needs no code.
- Case pages take `metaTitle` / `metaDescription` from frontmatter; `/how-did-i-know` has its own.

### Security headers (`vercel.json`)
- CSP: `default-src 'self'; script-src 'self' 'sha256-<no-flash script>'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; media-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. No `'unsafe-inline'` anywhere, styles included. Styles set from JS through `el.style` (CSSOM) are allowed by CSP; `style="…"` in HTML is not, and the build check forbids it.
- Plus HSTS (2 years, includeSubDomains, **no preload** until the domain is final), `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `COOP: same-origin`, Permissions-Policy denying unused features (camera, mic, geolocation, payment, USB…). It does **not** list battery, `ch-ua-*` or clipboard-write (the intro and the copy-email button need them). Only features Chrome recognises are listed, so the console stays clean.
- `/_astro/*` gets `Cache-Control: immutable` (hashed file names).
- **Line endings:** `.gitattributes` forces LF. Git on this PC checked files out as CRLF, which would have made the local hash differ from Vercel's.
- **Hash guard:** `npm run build` = `astro build && node scripts/check-dist.mjs`. It fails if `dist/` has any executable inline script whose hash isn't in vercel.json, more than one inline script, a stale hash, inline `on*=` handlers, `javascript:` URLs, `style=""` or `<style>`, writeups while off, or an expired security.txt (warns 60 days before). `tests/csp.test.ts` checks the hash against `index.astro` too. **Changing the no-flash script:** run `npm run check:dist`, paste the printed hash into vercel.json.
- `Reveal.astro` is no longer inlined (`vite.build.assetsInlineLimit: 0`); fonts are files, not `data:` URIs.
- Markdown code blocks use Prism (classes) instead of Shiki (inline `style=""`), for the strict `style-src`.
- `/.well-known/security.txt`: Contact (mailto), Expires 2027-11-27, Preferred-Languages en, Canonical on the domain. Expiry lives in `securityTxt` in `site.ts`.
- **Local header testing:** `npm run preview:headers` serves `dist/` on :4322 with vercel.json's headers (`scripts/serve-dist.mjs`); `npm run preview` doesn't apply them.

---

## 15. Phase 6: skills section, section entrances, Vesper upgrades, background, type

Agreed 2026-11-27 in a planning chat. The owner approved a live demo: https://claude.ai/artifact/K6zos6WYYsMkg4dNyXws4n. Full plan: [PHASE-6.md](PHASE-6.md). Built on `phase-6`.

### Order and placement
- **Phase order:** Phase 6 runs before Phase 5 part 2 (deploy), so the deploy covers the finished site. Light mode + Vesper hiding in the tomb is a later, separate phase.
- **Placement:** the skills section sits after TryHackMe.
  - The header's Credentials group lights up for it.
  - Ctrl+K has `cd skills`.
  - Ask Vesper has a `skills` topic and chip.

### Colours and icons
- **Offensive crimson is not `--alert`.** New tokens:

  | Token | Value | Domain |
  |---|---|---|
  | `--dom-off` | `#e8506f` | Offensive (crimson) |
  | `--dom-def` | `#7aa2ff` | Defensive |
  | `--dom-cloud` | `#e9eefc` | Cloud |
  | `--dom-fs` | `#b48cff` | Full-stack (violet; green was rejected because it's the prompt colour) |

  `--dom-off` only colours the offensive domain's name, dot, quadrant and chip borders. `--alert` stays reserved for the observing dot and Vesper's eyes.
- **Brand colours on skill logos** (owner: "let the logo have its colour"). This is an exception to "no colour outside the tokens", and it applies to skill logos only.
  - The hex values are copied from Simple Icons' data into `src/data/brands.ts`.
  - Logos darker than luminance 0.06 fall back to the text colour: GitHub, Next.js, OWASP, shadcn/ui and SQLite.
  - Kali is lifted to `#7FA3BC` so its thin logo stays visible.
  - The colour is set with the SVG `color` presentation attribute, which the strict CSP allows. A `style=""` attribute would not be allowed.
- **Icons:**
  - Tools use their Simple Icons logo.
  - Concepts, and tools with no Simple Icon (Wazuh, Suricata, Nmap, Sysmon, Scapy, MITRE ATT&CK…), use a fitting Lucide icon.
  - No hand-drawn lookalikes of trademarks.
  - **Real logos for the missing tools** (owner, after testing, 2026-11-27): an exception like LinkedIn's, using official files only, kept in `src/assets/logos/`.
    - Wazuh: the official wazuh.com site icon (blue "W." circle).
    - Suricata: the official suricata.io site icon (meerkats).
    - Nmap: the eye from nmap.org's site logo, the same eye nmap.org uses alone as its favicon.
    - Scapy: the S mark from its official logo, without the wordmark.
    - Sysmon was removed from the skills (owner: "it ain't a skill"); it stays in the Vantage case file's stack.

### Skills content
- `src/data/skills.ts`, built from the owner's LinkedIn, Credly and GitHub.
- Projects (Argus, Portscanner) are not skills; they stay in the case files.
- The cloud domain is labelled "Cloud (GCP)".
- **Radar layout:** each domain has 3 groups, and each group owns one ring.
  - The biggest group gets the outer ring.
  - Blips are evenly spaced.
  - No text sits on the radar; a caption names the hovered skill.
  - Tests keep blips at least 14px apart.

### Motion and page changes
- **Section entrances** ride on the existing scroll reveal: `data-enter` on each section, CSS in `src/styles/entrances.css`. Typing labels and counters still work.
  - Off under reduced motion.
  - Off in recruiter view, which gets the plain fade (calm mode). The one exception is the recruiter brief's dossier drawer, which plays there.
- **Smooth page changes** use the browser's own cross-document view transitions (`@view-transition`, CSS only), not Astro's `<ClientRouter />`.
  - Every page stays a full load, so the hashed no-flash script, the intro and Vesper behave as before.
  - The backdrop and header hold still during the change.
  - The sweep angle carries across pages, via sessionStorage `aat_sweep` (animation state only).
  - Works in Chromium and Safari 18.2+; other browsers navigate as before.
- **Konami:** the existing approved line stays, and the radar now also spins fast for 3s. The demo's "intrusion detected" text was not added.

### Case titles
- **No hover-redaction** (owner, 2026-11-27: "it will be bad"). Instead, hovering or tabbing onto a case file **decrypts its title**: it scrambles and settles quickly (`decode(title, 1.6)`), and won't retrigger mid-decode. Off under reduced motion and in recruiter view.

### Vesper
- **New copy, owner to approve:**
  - skills section lines: "offence, defence, cloud and code. four quadrants. he wanted all of them." and "pick a quadrant. i'll pull a face. it's what i do now."
  - the four domain lines from the demo
  - the chatbot's skills answer
- **Faces on approved lines:** each starts on a new face, then switches (`then`) to the face approved in Phase 4.

  | Section | Opening face |
  |---|---|
  | Certifications | `impressed` |
  | Case files | `nosy` |
  | Off-duty | `sleepy` |

- `reading` exists for writeups, but has no trigger while writeups are off.

---

## 16. Phase 7: light mode, spot the phish, boxed sections, Vesper upgrades, did you know

Agreed 2026-11-27 ([PHASE-7.md](PHASE-7.md)), built on `phase-7`. **Where §16 disagrees with §3, §9 or §12–15, §16 wins.**

### Light mode
- Dark is the default for everyone. The sun/moon switch (Lucide `sun` / `moon`) sits in the header, and in the phone menu as "light mode"; it shows only when no intro is pending or playing. The intro is always dark: "replay intro" in light mode goes dark for the intro and back after (`holdDark` in `src/lib/theme.ts`).
- State: `<html data-theme="light">`, remembered in localStorage `aat_theme`. Light tokens in `tokens.css` under `:root[data-theme='light']`, every text colour checked at ≥ 4.5:1 on every light surface. Formerly hard-coded colours (header glass, tomb, radar canvas, sweep, blips, calendar, declassify bar, grain) are tokens now; the canvas re-reads them on `aat:theme-applied`.
- Ice-white cloud becomes a slate blue on light (`#2f6787`). Pale brand logos (luminance > 0.3: JavaScript, React, Linux, the light GCP blues, Supabase, Tailwind) get a CSS darkening filter on light only (`logoPale` in `brands.ts`).
- **The no-flash head script moved to `Base.astro`** (every page, one hash): it applies the stored theme before paint everywhere; the intro check runs only on the homepage (`<html data-home>`). Recruiter view is now also applied before paint on every page. New hash in vercel.json; `tests/csp.test.ts` reads Base.astro.
- **Vesper hides from the light:** switching to light, his eyes flash, he raises an arm across his face (new `shield` pose) saying "too bright. going under.", flies home, ducks, and a stone lid slides shut over the tomb. While light is on he never comes out (lurking, guiding and the ghost switch are off; the ghost says why). The chat still works: "too bright out there. i'll answer from in here. ask away."
- **Back to dark:** the lid shifts a few pixels, his red eyes look left and right in the crack, the lid slides off, he rises halfway (`peek`, scanning), stands up and says "…is it safe?", then carries on lurking if he has lurk time left.
- **Crack peeks (open question, built ON, owner to confirm):** in light mode the lid lifts a crack every 25–50s and his eyes look out for ~2s. One switch: `CRACK_PEEKS` in `director.ts`.
- Reduced motion: he simply vanishes or appears; no crack peeks.

### Intro: "spot the phish" replaces the reflex test
- The programme reads `1. your machine · 2. how you behaved · + a bonus, if you dare`; acts are `act 1/2`, `act 2/2`, then `bonus · spot the phish`. Vesper: "wanna see if you've got a brain?" with `try me (y)` / `skip. show me his work. (n)`.
- Three login links as plain buttons (full URL as the text, keys 1/2/3), exactly one fake, drawn from a pool (`src/lib/phish.ts`: 12 real sign-in URLs, 16 fakes over three tricks: lookalike letters, the real name as a subdomain, wrong ending). The last round's fake id is kept in localStorage `aat_phish` so a returning visitor gets another. 20s without an answer: "too slow. in real life, that's fine. slow is safe."
- After the pick: a line (respect or roast), then why it's fake. Dossier: `Phish test  spotted it / took the bait / no answer`. Nothing is sent.
- **Typing speed dropped** from the name (owner: the "so what" line): no seconds, no wpm, no speed roasts. Paste / autofill / backspaces / stare stay.
- `/how-did-i-know`: "Reflexes" replaced by "Phish test"; the "kept in your browser" list now names the theme and the last phish.

### Page
- **Off-duty:** football `Defender · #4`, `big CR7 fan. siuuu.`; cricket "divisions cricket" (site.ts + Vesper's line). New Vesper line (owner to approve): "a cr7 fan. he does the siuuu after every closed ticket."
- **Boxed sections:** every homepage section except the hero (and the recruiter brief, which has its own panel) sits in a translucent box: `--box` tint, `--box-line` hairline, 16px radius, the `$ command` inside, 48px between boxes (smaller on phones). The footer's contact block too. No backdrop blur, no shadows. Homepage only (`html[data-home]`).
- **Entrances:** trigger once an item is past the bottom quarter of the screen (`rootMargin 0 0 -25% 0`, ~15% visible), 1.4× slower (base fade 1s, every `entrances.css` timing ×1.4), stagger 110ms up to 6 items; at the bottom of the page anything left reveals. Small hover replays: the verify tick pops, the experience dot pings, the radar's lock brackets twitch, education rows nudge.
- **Back buttons** (`BackLink.astro`): a pill with Lucide `arrow-left`, the command and a muted hint (`cd ~ back home`, `cd .. back to case files`, `ls case-files see his work`). Still a plain `<a>`. On `/how-did-i-know`, case pages, writeups and the 404.

### Vesper
- **Skill explanations:** every skill has a `what` line (74, `WHAT` in `src/data/skills.ts`, owner to approve). The radar caption shows `Name · what` on hover, with or without Vesper; screen readers get it inside the chip. While he lurks, a ~700ms hover makes him fly over and say it, once per skill per visit, skipped if the cursor moved on.
- **Scythe pointing:** new `reap` pose: the scythe swings round the grip to aim its staff at the target (`--reap`, clamped 24°–150° so the blade never crosses his face, mirrored in the right margin). Used for dramatic faces (angry, sus, mischief, vigilant) and about one in three other pointing lines.
- **Did you know:** new section `$ fortune --cyber` after off-duty: one fact at a time with year and a source link, "another one" (shuffled, incidents first, no repeats until it wraps). 24 facts in `src/lib/vesper/facts.ts` (owner to approve). After the "read everything" moment he says a fact every 20–30s until he leaves, never one already shown this visit (sessionStorage `aat_facts`, ids only). No 2025–2026 events yet: they need checking against current sources first. Header About group, Ctrl+K `fortune --cyber`, and a radar blip cover it.

### Fixed on the way
- Hovering a skill chip made it invisible: the radar ring's scoped `.hot { opacity: 0 }` also matched `.chip.hot` (Phase 6 bug). Now `circle.hot`.

### Round 2 (owner, same day, after seeing Phase 7)
- **Out of the photo:** on the homepage, once the hero's photo has faded in (~1.5s), Vesper climbs out of it (the frame flashes blue, he rises and grows out of it) and flies off to lurk. Off-screen photo, other pages, reduced motion: the old slide-in.
- **Betrayal:** someone who played the intro to the end (localStorage `aat_played`, set only then) and later turns recruiter view on gets "wait. you played my whole game… and now you're a recruiter?" then "betrayal. this isn't fair. i'm going to my tomb." and he goes home. Once per visit. Everyone else still gets "oh. a recruiter. i'll behave."
- **Tomb:** `R.I.P`, a short rule, then `vesper` under it.
- **Labelled switches:** the ghost reads `lurk: on/off`, the briefcase `recruiter: on/off` (1240px and wider). Narrower: icon only, with the same words as a tip on hover/focus. The phone menu has `vesper lurking: on/off` next to `recruiter view: on/off`.
- **Laptop on continue:** after the live terminal's `continue` (the full intro only; the recruiter lane is unchanged) he sets the lantern down, tucks the scythe under his arm, pulls a laptop out of a puff, types, a progress bar fills and ticks: "hmm. lemme give you access." → "done. you're in. don't touch anything."
- **Props pose rule** (`laptop`, `read` in `Keeper.astro`): the lantern is lowered to the ground beside him (eased, ~0.9s, then it stays there glowing), the scythe goes under his right arm, both forearms come forward, and the prop appears in a puff.
- **Newspaper (news mode):** headlines from BleepingComputer, The Hacker News, The Record, Krebs on Security and Ars Technica, **fetched at build time** into the site's own `/news.json` (`src/lib/news.ts`, `src/pages/news.json.ts`). Visitors never contact a news site (CSP stays `connect-src 'self'`, no third party sees them). Up to 8 headlines, fresh (72h) first, round-robin by source; titles cleaned and shown with textContent; links https only. A feed that fails is skipped; no feeds = "the paper didn't come today."
  - In the tomb: a `today's news` chip (or ask "news"): he reads the top 3 with the newspaper out, each with a `source, today ↗` link. Ctrl+K: `cat /var/news`.
  - While lurking: once per visit, after 45s, "extra, extra." and the top headline.
  - Daily: `.github/workflows/daily-news.yml` calls a Vercel Deploy Hook at 06:00 IST (needs the `VERCEL_DEPLOY_HOOK` secret after deploy; does nothing until then).

### Round 3 (owner: "do the C part": newer facts, hover explanations, phone models)
- **Phone model (Android only), built** (`src/lib/probes/phone.ts`, the brief's `getprop ro.product.model`; replaces the deferred note in §13). Chromium on Android reports the model via `getHighEntropyValues(['model'])`. Shown only for a Samsung code in a fixed table (S10 → S25, Note10/20, Z Fold2–6, Z Flip3–6, A52–A55; the region letters are ignored), or a plain name the phone reports itself (Pixel, OnePlus, Nothing Phone, Redmi, POCO, Xiaomi, moto, realme). Unknown codes are skipped. Intro act 1: `Device:` in the neofetch block, `Phone  Galaxy S23 Ultra (SM-S918B)` in the dossier. Lines: 4+ years old "a {phone}. still rocking it? respect." · Ultra / Fold / Pro XL "that phone costs more than my funeral. and i had a nice one." · otherwise "your browser told me that. it tells every site." `/how-did-i-know` has a Phone row.
- **iPhone model: not possible.** Safari never reports which iPhone it is; only screen size hints, and several models share each size, so it would be a guess (golden rule). iPhones get no model line.
- **More facts:** 6 from 2025, checked against current sources (FBI IC3, AWS's post-event summary, The Register, The Hacker News, Wikipedia, Microsoft): Bybit ($1.5B, FBI → North Korea), the npm chalk/debug phishing compromise, the CVE program's funding scare, the Jaguar Land Rover shutdown, the AWS us-east-1 DynamoDB DNS outage, Windows 10 end of support. 30 facts now. **2026 left out on purpose:** the reporting found was inconsistent (single sources, claimed breaches, conflicting figures).
- **Hover explanations for certifications + TryHackMe badges** (`src/data/explain.ts`, owner approves): every Credly credential and every featured badge has a line; markup opts in with `data-explain`. Same rules as the skills: held hover ~700ms while he lurks, once per item per visit, skipped if the cursor moved on.


### Round 4 (owner, while testing)
- **TryHackMe calendar** stretches to the card's full width (53/54 week columns, square cells), with the month labels on the same columns, so it lines up with the stats row. Phones scroll it sideways inside its own box.
- **Out of the photo, behind it:** Vesper rises from *behind* the photo card (under the content layer) and peeks over its top edge before flying off, so the photo is never covered.

### Round 5 (owner, while testing)
- **Hero:** `$ whoami` above the name; the photo card sits beside the name block, vertically centred (one ID block). The name shrinks with its column to stay on one line (container query). The visitor greeting (`$ echo "hi, <visitor>"` + replay intro) moved to the bottom of the hero as a session line under a dashed rule, so it never reads as part of his name. Phones: photo, name, session, stacked.
- **No floating fingers:** the gripping fingers only show where there's an edge to grip (the tomb, the phone corner), never in a margin. "still scrolling?" uses `lean` instead of `peek`.
- **Bubble stays on screen:** long lines (facts) used to grow up under the header; the bubble now slides back into view whenever it grows.
- **Chat less static:** small talk answers (where are you / why hide / what are you doing / how are you / how old / i love you / lol / bye), aware of light mode; the "i'm dead, not psychic" fallback rotates through 4 lines; greetings and thanks (Phase 4's approved lines, unchanged) moved below the topics so "hi, show me projects" goes to the projects.
- **Light mode tomb, no lid** (owner: the floating slab looked silly): a dark slit opens in the stone's face while he hides; on a peek his red eyes appear in it and look left and right. Back to dark: eyes in the slit, it closes, he rises from behind the stone, "…is it safe?".

### Round 6 (owner: "don't want facts said randomly")
- **Fun facts only at the bottom:** Vesper never volunteers a fact while people are reading. Only once the visitor has scrolled to the very end (contact) and sits there without input for 5s does he say "fun fact: …", then another every 14–20s while they stay. Scrolling back up stops him mid-sentence. He does it while lurking or from his tomb after his lurk time is over (most people reach the bottom after 2.5 minutes), but never in light mode, recruiter view, or if he was switched off. No repeats in a visit; facts already shown in the `fortune --cyber` box are skipped.
- **No pointing at the contact section** any more (its pool is empty); the contact line survives only as the chat's "contact" answer (`CONTACT_GUIDE`).

### Round 7 (owner: badges, certificates, a message box)
- TryHackMe: the featured badges heading is just "featured badges" (no "hardest first").
- **Advent of Cyber 3×** card in the TryHackMe section (`adventOfCyber` in `tryhackme.ts`): the three certificates (2023, 2024, 2025; all 24 challenges each, 72 in total) fanned as a collage; hover or tab onto one and it lifts, with year · 24/24 · date · certificate ID. Images self-hosted in `src/assets/certs/` (all three; a missing image would fall back to a text card).
- Achievements: ShellSmash CTF reads "7th place finish"; Vesper's line is respect now ("7th place at shellsmash ctf. out of a whole room of hackers. respect."), not "still tried".
- **Google Cloud Cybersecurity Certificate and Google Cybersecurity Professional Certificate are programs** (kind `program`), shown as full rows under "professional certificate programs", not in the small badge strip.
- **Courses** row (credentials.ts `courses`, with certificate thumbnails and the issuer's verify link): Stanford Online · Coursera "Cryptography I" (Dan Boneh, 5 Mar 2025), Udemy "Learn Ethical Hacking From Scratch 2024" (Zaid Sabih, 15.5 hours, 28 Jun 2024). Vesper explains each on a held hover.
- **Leave a message** in the footer's contact box (a `<details>`, works without JS): name optional, email optional (only if they want a reply), message required; honeypot; lengths capped; validation in `src/lib/message.ts`. Posts to the site's own `/api/message`. **The endpoint comes with the deploy** (Phase 5 part 2); until then the form says it goes live at launch and shows the email. `/how-did-i-know` says this is the one thing that can leave the page, only on send.
- Not added, on purpose (owner): the second Udemy course, DBMS, Intro to Machine Learning, HP Intro to AI; the "Cybersecurity Specialization" is the Google Cybersecurity Professional Certificate V2 already shown; Cyberthon'25 / Hackverse'25 CTFs (no placing).
- Certifications headings (owner): Security+ and ACE sit under **industry certifications · proctored exams** (not "license": a license is a legal permit to practise), matching **professional certificate programs** below.
- **Bug fixed (from Phase 6):** case-page titles stayed scrambled ("+/[<-0/") because `decodeAll` used `forEach(decode)`, which passed the index (0) as the speed, so the decode never advanced. Now each title scrambles for a moment and settles on the real text; a zero/junk speed falls back to 1, and a timeout plus `pagehide` guarantee the real title shows. Recruiter view: no decode at all, names plain. Regression test added.

### Closing Phase 7 (owner, 2026-11-27)
- Phase 7 tested and approved, **copy included** (skill lines, phish pool, facts, cert/badge/course lines, phone roasts, Vesper's new lines). Merged into `main`.
- The light-mode eye peeks in the tomb stay on; the 45s lurking headline stays as built.
- **Phase 8 order:** case studies → server setup built and tested locally → domain + pre-launch tests → photo → go live. No GitHub push or deploy until the photo is in, so the first public version has it. Plan: [PHASE-8.md](PHASE-8.md).

---

## 17. Phase 8: case pages, photo, server functions

Agreed 2026-11-27 ([PHASE-8.md](PHASE-8.md)), built on `phase-8`. **Where §17 disagrees with earlier sections, §17 wins.**

### Case pages (part 1)
- Written from the owner's notes, nothing invented. No demo video anywhere (owner): `demo` removed from the cases schema. No screenshots, images or video on the case pages for now (owner).
- Each case page ends with a "view the code on GitHub" link. Repos live under `github.com/aatheswaran-s` (the GitHub account was renamed from FANATICAL-SCOUT; `aatheswaran-s` is right).
- No raw Wazuh/Suricata log on the Vantage page (owner: the alerts live in Wazuh); the list of rule IDs that fired is the evidence.
- Sysmon, VirusTotal (Vantage) and the Grok API (TrustVox) stay (owner).

### Intro pace
- Vesper's intro lines stay up long enough to read (owner: "too fast"): each line holds for its read time (700ms + 40ms a character, max 3.5s) before the next one replaces it; bubble typing 18–30ms a character. Answering or typing ends the hold at once, so replies are never delayed; clicking to fast-forward still works.

### Photo (part 4, done early)
- Main portrait: the formal, arms-crossed studio photo. **Light mode = the sunglasses photo** (owner), except in recruiter view, which always shows the formal one. Both are 4:5 crops matched by eye line and head size. The card stays black and white with colour on hover (owner kept it).
- The formal portrait is the JSON-LD `Person.image`; the OG share card is unchanged.
- Crop shows the crossed arms, hands and cuffs (owner, to judge in the browser).

### Header and contact (owner)
- Once scrolled, the header bar is near-opaque and a band fades the page out above it, so headlines never read through or show above the bar.
- "let's talk" and "leave a message" are bordered buttons, like "another one".

### Server functions (part 2)
- `@astrojs/vercel` adapter. **Every page is still prerendered;** only `/news.json` and `/api/message` run as one Vercel function (Node 24, `maxDuration` 10s). `check-dist` fails the build if anything else becomes on-demand or a page stops being a static file.
- **Security headers are copied into `.vercel/output/config.json`** as its first routes by a small integration (`vercelSecurityHeaders()` in `astro.config.mjs`, `src/lib/vercelHeaders.ts`), because whether Vercel applies `vercel.json` headers on top of a Build Output isn't clearly documented. `vercel.json` stays the one place the headers are written; `check-dist` verifies the copy. They apply to every response, functions and the 404 included.
- **News:** fetched by the function per request (5s per feed, all in parallel), CDN-cached `s-maxage=3600, stale-while-revalidate=86400`; an empty paper only 5 minutes, so a bad moment retries soon. Off-site links are still dropped. The daily-rebuild workflow is deleted (a rebuild no longer refreshes anything).
- **Message box:** `POST /api/message` → Resend's email API (key in `RESEND_API_KEY`, never in the repo; `MESSAGE_TO` defaults to the site email, `MESSAGE_FROM` to Resend's test sender until a domain is verified). Only what the visitor typed is sent; message bodies are never logged. Same-origin only (Origin / Sec-Fetch-Site), JSON only, 8 KB max. Honeypot → pretend success. One message a minute per IP: the IP is hashed with a random per-instance salt, kept in memory for the minute, never stored, logged or sent; plus 20 messages per 10 minutes per instance overall. Answers 200 / 400 / 403 / 413 / 415 / 429 / 502 / 503; the form shows "the message box is resting right now. email me instead" for 404/405/503.
- `/how-did-i-know` says so: the message line now adds "To stop spam, the server keeps a scrambled form of your IP address in memory for one minute. It's never saved, logged or sent with the message." (**copy for the owner to approve**)
- `npm run preview:headers` now serves the real Vercel output: it follows `config.json` route by route and runs the built function, so pages, headers and both functions can be tested together locally.
- `path-to-regexp` (build-time dependency of the adapter) pinned to the patched 6.3.0 via `overrides`; `npm audit` is clean.

### Domain, performance, SEO (part 3)
- **Domain:** the free Vercel address, `aatheswaran.vercel.app` (owner). One line in `astro.config.mjs` if Vercel gives a different name.
- **Background on phones/tablets:** the CSS radar only (no canvas). The canvas adds mouse things (cursor glow, margin labels) and costs a phone real time and battery. Desktop: the canvas starts once the page is idle and draws plain dots from one pattern.
- **GPU probe** waits for the visitor's first click or key press (it's only shown in act 1).
- **The intro covers the page, it doesn't hide it** (SEO: crawlers are always first-time visitors). The background layer is solid and sits above the page while the intro runs; the page stays `inert`. Same experience for people and crawlers; nothing is served differently to bots.
- **Recruiter screen:** the two buttons show at once; Vesper talks alongside and stops when they pick (brief §14: homepage in ≤ 4 s; measured 1.8 s).
- No scrollbar jump: `scrollbar-gutter: stable` on `html`, `display: flow-root` on `body`.
- The radar rings and sweep are centred by a transform only (container units), so they can never count as a layout shift.
