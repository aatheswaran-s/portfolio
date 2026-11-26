# Build prompt: Aatheswaran S. — personal portfolio (v1)

You are building my personal portfolio website from scratch. Read this whole document before writing any code. Then propose a short plan (file tree + order of work), wait for my OK, and build it step by step. If a `PREREQUISITE.md` exists in the project root, follow it as our working agreement.

A working prototype of the intro flow is attached as `reference/intro-prototype.dc.html`. It was made in a design tool, so its markup format (`<x-dc>`, `<sc-if>`, `{{holes}}`, `DCLogic`) is NOT what we ship. Use it only as the reference for look, copy, timing, colours, fonts and detection logic, and rebuild it properly in Astro.

---

## 1. Who I am and what the site is for

- **Name:** Aatheswaran S.
- Final-year **B.Tech CSE** student at SRM Institute of Science and Technology, Ramapuram (2023–2027), based in Chennai. Describe me as **CSE**, never as a "cybersecurity student".
- Career focus: **blue-team / defensive security** (SOC, detection, cloud security). Not offensive or pentesting.
- Certifications: **CompTIA Security+**, **Google Cloud Associate Cloud Engineer**.
- Experience: **Security Analyst Intern, AGH**, April–May 2026 (web application security testing).
- Profiles: LinkedIn `linkedin.com/in/aatheswaran`, GitHub `github.com/aatheswaran-s`, TryHackMe `Aatheswaran.S`, Credly (full name).

**Goals of the site**
1. Be the hub that ties all my profiles together so Google associates my name with them. My name currently returns nothing in search.
2. Pass a recruiter's 30-second scan: blue team, cloud, builds real things.
3. Have a memorable intro I can screen-record and post on LinkedIn.

---

## 2. The golden rule (non-negotiable)

**Every line the site says about a visitor must be 100% accurate.** If the browser does not confirm a value, that line does not render. No guesses, ever.

- No IP-based city or location guessing.
- No fingerprinting: no font enumeration, canvas, or audio fingerprinting.
- Nothing about the visitor is sent to a server or stored remotely in v1.
- Roast the device, never the person.
- Boring results are skipped (e.g. Chrome as browser, battery between 26–79%).

---

## 3. Stack

- **Astro** (latest), TypeScript, deployed on **Vercel Hobby (free)**.
- Interactive parts (intro, terminal) as small client-side islands. Vanilla TS or a single React island is fine. Keep JS minimal: the homepage content must be plain HTML so it is fast and indexable.
- Styling: plain CSS with custom properties (or Tailwind if you strongly prefer; ask first). No UI kit.
- Fonts **self-hosted** via `@fontsource` packages (needed for a strict CSP): Fragment Mono, Martian Mono (variable, uses the `wdth` axis), Familjen Grotesk.
- Content (case studies, later writeups) as **Astro content collections** in markdown.
- No analytics, trackers or third-party scripts in v1.

---

## 4. Design system

Dark, cold, precise. It must feel like you're being watched, but stay clean and professional below the intro. No green-on-black Matrix look, no neon glow, no gradient washes, no card grids with shadows.

### Colours

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#07080F` | Page background |
| `--panel` | `#0A0C18` | Terminal window background |
| `--line` | `#1E2238` | Borders, row dividers |
| `--line-soft` | `#151933` | Terminal title-bar divider |
| `--ring` | `#141833` | Radar rings |
| `--dot` | `#1A1E36` | Background dot grid |
| `--text` | `#E7E6EF` | Primary text |
| `--text-2` | `#A9ACC4` | Body copy on homepage |
| `--muted` | `#7C80A0` | Comments, meta, nav |
| `--prompt` | `#8BE28B` | `user@host` in prompts, `[ ok ]`, "active" status |
| `--path` | `#7AA2FF` | `~` in prompts, focus/hover borders, caret |
| `--path-hover` | `#B9CCFF` | Link hover, résumé button text |
| `--alert` | `#FF6B5E` | Only for the "observing" recording dot. Nowhere else. |
| `--hover-fill` | `#0F1330` | Option button hover |
| `--row-hover` | `#0C0F22` | Case row hover |

### Typography

- **Fragment Mono**: everything terminal, prompts, meta labels, small UI text.
- **Martian Mono**, width 112.5%, weight 800: the giant name on the homepage (~92px desktop, letter-spacing −5px, line-height 1). Scale down fluidly on mobile.
- **Familjen Grotesk** 400/500/600: homepage body copy, nav, case titles (32px, 600, −1px tracking).
- Sentence case everywhere. No all-caps labels.

### Background (persists across intro and homepage)

1. A dot grid (1px dots, 28px spacing, `--dot`) slowly drifting diagonally (8s loop).
2. A **radar sweep**: a large circle (~1400px) centred on the viewport with a conic gradient (`rgba(122,162,255,.16)` fading to transparent over ~18% of the circle), rotating 360° every 7s.
3. Three concentric thin rings (1400px, 700px, 300px) in `--ring`.

All of it is decorative (`aria-hidden`) and stops under `prefers-reduced-motion`.

---

## 5. The intro flow (the centrepiece)

States: `landing → (fast | name) → (reveal) → site`. Returning visitors skip the intro (see 5.6). A small `skip intro` link is visible on every intro screen, top-right.

### 5.1 Landing

Centred column (~720px). Lines type out one after another with a stepped typewriter animation (width from 0 to Nch, `steps(N)`):

```
> connection established.        (0.0s, muted)
> visitor detected.              (0.9s)
> how much time do you have?     (1.7s)
```

At ~2.7s, two option buttons fade in (full-width, 1px `--line` border, 10px radius; hover/focus: `--path` border + `--hover-fill`):

- `[1]  I've got time. Run the full scan.` → name screen
- `[2]  I'm a recruiter. Skip to the point.` → fast lane

`[1]`/`[2]` are in `--prompt` green. The keys `1` and `2` should also work while the landing is shown, but only via a handler scoped to this screen, removed when it unmounts.

### 5.2 Fast lane (recruiters), about 3 seconds

```
recruiter@aatheswaran:~$ ./skip-the-theatre.sh      (typed)
[ ok ] busy. respect.
[ ok ] <OS>. <weekday>. noted.                     (only if OS detected, else "[ ok ] noted.")
[ ok ] loading case files and résumé
[ open portfolio ↵ ]
```

No roasting in this lane. Then go to the site.

### 5.3 Name screen

A bash window: title bar with three grey dots (`#2A2F4D`) and the label `bash — visitor@aatheswaran`.

```
# identify yourself. first name is enough.
visitor@aatheswaran:~$ export NAME=█
press enter
```

- The input sits inline after `export NAME=`. Transparent, no border, caret in `--path`, autofocus, `autocomplete="name"`, max 40 characters, with a proper `<label>`/`aria-label`.
- **Track while typing:** number of Backspace presses, whether a paste happened, and whether the value arrived via autofill (`:autofill` / `:-webkit-autofill` detection or an input event without keystrokes). Keep this in memory only.
- **Enter** → if the cleaned name is `recruiter`, go to the fast lane; otherwise go to the reveal.
- Easter eggs: `admin` → print `nice try.` as an extra output line; `thanos` → `i've been expecting you.`; `aatheswaran` → `that's my name. get your own.`

**Name cleanup:** show only the first real name, title-cased, initials removed:

```ts
function firstName(raw: string): string {
  const parts = raw.normalize("NFC")
    .replace(/[^\p{L}\s.]/gu, "")
    .split(/[\s.]+/).filter(Boolean);
  const real = parts.filter(p => p.length > 2);
  const pick = real[0] || parts[0] || "";
  return pick ? pick[0].toUpperCase() + pick.slice(1).toLowerCase() : "";
}
// "S. Aatheswaran" → "Aatheswaran", "ganesh kumar r" → "Ganesh", "R K Priya" → "Priya", "<script>" → ""
```

Empty result → use `visitor`. **Always render user-provided text with `textContent`, never `innerHTML`.**

### 5.4 Reveal (real bash, not a key–value table)

Same bash window, wider (~900px). The title bar adds a red blinking dot and the word `observing` on the right.

Every fact is a **real Linux command** with its output, and the roast is a **bash comment** (`#`, muted) under it. Each command types out (≈0.03s per character, stepped), its output appears 0.15s after, the comment 0.2s after that, then the next command starts ~0.75s later. Show at most 8 commands. A `continue ↵` button fades in after the last one.

Order and rules (render a command only if its data is available):

| # | Command | Output | Comment (roast) | Data source / condition |
| --- | --- | --- | --- | --- |
| 1 | `whoami` | name in lowercase | — | Cleaned name |
| 2 | `uname -o` | `Windows 11` / `Windows 10` / `macOS` / `Android` / `iOS` / `iPadOS` / `Linux` | Win 11: `# have you turned off copilot yet?` · Win 10: `# still on windows 10. support ended. living dangerously.` | UA + iPad fix (`Macintosh` UA with `maxTouchPoints > 1` = iPadOS). Windows 11 vs 10 via `navigator.userAgentData.getHighEntropyValues(['platformVersion'])`: major ≥ 13 → 11. Unknown → skip |
| 3 | `getprop ro.product.model` | e.g. `Galaxy Note10` | `# still rocking it? respect.` | Android + Chromium only: `getHighEntropyValues(['model'])`, mapped through a small lookup table of popular model codes (Samsung `SM-…`, OnePlus/Oppo `CPH…`, Pixel). Unknown code → skip |
| 4 | `lspci \| grep -i vga` | e.g. `RTX 4060` / `Apple M2` / `Intel Iris Xe` | RTX/GTX/RX/Radeon: `# gaming rig pretending to be a work laptop` · Apple M: `# of course it is.` · Intel/integrated: `# integrated graphics. office laptop. i see you.` | WebGL `WEBGL_debug_renderer_info` → `UNMASKED_RENDERER_WEBGL`, cleaned to the model name. Masked or unavailable (Safari, Firefox often) → skip |
| 5 | `cat /sys/class/power_supply/BAT0/capacity` | e.g. `14` | ≤10% not charging: `# bold of you to visit me now.` · 11–25% not charging: `# don't you ever charge it?` · ≥80% not charging: `# fully charged. someone's organised.` · charging: `# charging. settling in. good.` · 100% + charging: `# 100% and still plugged in. your battery is crying.` · 26–79% not charging: skip | `navigator.getBattery()` (Chromium only) |
| 6 | `history \| tail -1` | `  1  export NAME=<name>` (or `<paste>`) | Pasted: `# pasted it. couldn't even type it.` · Autofilled: `# your browser typed it for you. it knows you better than i do.` · Backspaces > 0: `# N backspaces. you misspelled your own name.` · Waited > 5s before the first key: `# stared at the prompt for Ns first.` | Tracked on the name screen. If none apply → skip |
| 7 | `echo $BROWSER` | `brave` / `edge` / `firefox` | brave: `# privacy nerd. we'd get along.` · edge: `# bold choice.` · firefox: `# a person of culture.` | `navigator.brave` (Brave), `Edg/` (Edge), `Firefox/`. Chrome and Safari → skip |
| 8 | `date +%A` | e.g. `Sunday` | Only for: 12–5 AM `# can't sleep either?` · 5–8 AM `# early bird or never slept?` · weekend `# job hunting on a weekend? dedicated.` · Friday after 6 PM `# friday night and you're here. respect.` · timezone not Asia/Kolkata: `# it's <their time> where you are. hello from chennai.` | Visitor's own clock and `Intl.DateTimeFormat().resolvedOptions().timeZone`. Normal weekday hours → skip |
| 9 | `last <name>` | `<name>   pts/0   first login` or `<name>   pts/0   visit N` | Visit 2–4: `# back again.` · same day: `# back already? clingy.` · after days: `# last here N days ago. missed me?` · 5+: `# at this point just hire me.` | `localStorage` (wrapped in try/catch) |
| 10 | `sudo ./verdict` | `i didn't track you. i just paid attention.` | `# every site sees this. most just don't tell you.` | Always last |

If more than 8 qualify, drop the lowest priority first: date, then browser, then model.

Prompt formatting: `visitor@aatheswaran` in `--prompt`, `:` normal, `~` in `--path`, then `$ command`.

### 5.5 Flip to the site

On `continue`, the homepage enters with a ~0.7s **glitch**: stepped `clip-path: inset()` slices plus small horizontal jitter and a brief hue shift, settling to normal. Disabled under reduced motion.

### 5.6 Returning visitors and skip

- The intro plays once per browser. Store a flag plus the cleaned first name in `localStorage`.
- Returning: no intro. The homepage greeting reads `$ echo "welcome back, <name>"`.
- `skip intro` goes straight to the site with the greeting `hi, there`.
- A `replay intro` button sits in the footer.
- Exclude my own devices: if `localStorage.aat_owner === "1"`, don't increment visit counts.

---

## 6. Homepage (plain HTML, server-rendered)

The intro is an overlay on top of the homepage, so the homepage HTML is always in the DOM and indexable.

1. **Header:** `Aatheswaran S.` (left) · nav `Work`, `Contact`, `Résumé` (outlined button, `--path` border).
2. **Greeting line** (Fragment Mono, `--prompt`): `$ echo "hi, <name>"`.
3. **Name:** `Aatheswaran S.` in Martian Mono (see §4).
4. **Intro paragraph** (Familjen Grotesk, 23px, `--text-2`, max ~640px): `Final-year CSE at SRM. I work on the defensive side of security: detection, cloud, and the tools between them.`
5. **Status row** (Fragment Mono, 14px, muted): `● open to work, mid-2027` (green dot) · `CompTIA Security+` · `Google Cloud ACE`.
6. **Case files:** a `$ ls ./case-files` label, then full-width rows (not cards). Each row is a grid `150px | 1fr | 1.5fr`: status meta (`001 · closed`, mono, muted; active ones in `--prompt`), title, one-line description. Hover: background `--row-hover` and the row content slides 12px right.
   - **001 · closed — Vantage**: A home SOC. Wazuh, Suricata and Sysmon watch a lab I attack from Kali, with VirusTotal enrichment.
   - **002 · active — Argus**: A port scanner that maps the network and explains it in plain English.
   - **003 · active — TrustVox**: A feedback platform that rewards reviewers in TVX tokens. Next.js front end, Supabase back end.
7. **Experience:** Security Analyst Intern, AGH, April–May 2026. `[PLACEHOLDER: one line on what I tested or found]`.
8. **Writeups:** renders ONLY if `src/content/writeups/` has at least one post (see §8). Same for its nav link.
9. **Contact / footer:** Email `[PLACEHOLDER]`, LinkedIn, GitHub, TryHackMe, Credly · `may the skills be with you` · `replay intro`.

Mobile: everything stacks, the case grid collapses to one column, the name scales down, and the terminal window stays readable at 375px (wrap long outputs, horizontal scroll inside the window if needed).

---

## 7. Case study pages

Route `/cases/[slug]` from a content collection. Create `vantage`, `argus`, `trustvox` with placeholder sections I'll fill in:

1. Summary (2 lines) + screenshot placeholder
2. The problem
3. Setup (architecture diagram placeholder)
4. The incident: for Vantage, "attacked from Kali → this alert fired → here's the log"
5. What broke and how I fixed it
6. Lessons
7. Stack + links (GitHub, demo video)

Same visual language. Code and log blocks styled like the terminal window.

---

## 8. Writeups (auto-enabling)

- Collection at `src/content/writeups/`, frontmatter: `title`, `date`, `tags`, `summary`.
- When the collection is empty: no homepage section, no nav link, and no `/writeups` route generated.
- When it has posts: the homepage shows the latest 3, `/writeups` lists all, `/writeups/[slug]` renders each.

---

## 9. Small extras for v1

- Copying my email shows a toast: `you copied my email. i like where this is going.`
- Clicking résumé download shows a toast: `résumé downloaded. that's 80% of an offer.`
- When the tab is hidden, the document title becomes `⚠ session idle…` and restores on return.
- DevTools console message: my name in small ASCII, a pointer to `/.well-known/security.txt`, and a global `hireMe()` that opens a `mailto:` with a prefilled subject.
- A hidden HTML comment in the page source: `<!-- if you're reading this, you're my kind of person. -->`
- A themed 404 page: `> target not found. nice recon though.`

---

## 10. SEO (my #1 priority)

- `<title>`: `Aatheswaran S. — Blue-team & cloud security`. Meta description to match.
- schema.org `Person` JSON-LD with `name`, `jobTitle`, `alumniOf`, and `sameAs` linking LinkedIn, GitHub, TryHackMe and Credly.
- Open Graph + Twitter card tags with a generated OG image (dark, name in Martian Mono).
- `sitemap.xml`, `robots.txt`, canonical URLs.
- All homepage content present in the static HTML (not injected by JS).

---

## 11. Security and privacy (this site must practise what I preach)

- `vercel.json` headers: strict **Content-Security-Policy** (`default-src 'self'`; no inline scripts unless hashed; fonts self-hosted), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` denying everything unused (camera, mic, geolocation for v1), `frame-ancestors 'none'`. Target an **A+ on securityheaders.com**.
- `/.well-known/security.txt` with contact email and expiry.
- Only one visible name input; never hidden autofill fields.
- No visitor data leaves the browser in v1. `localStorage` holds only: intro-seen flag, cleaned first name, visit count, last-visit timestamp, owner flag.
- Every detection call is feature-detected and wrapped in try/catch. A failure means the line is skipped, never an error and never a guess.

---

## 12. Accessibility and performance

- Real `<button>`s and `<a>`s, visible focus states, labelled input.
- `prefers-reduced-motion`: no sweep, drift, typewriter or glitch. Lines appear instantly.
- The intro is skippable at all times and never traps focus.
- Lighthouse targets: Performance ≥ 95, Accessibility 100, Best Practices 100, SEO 100.
- Total JS for the intro island under ~15 KB gzipped.

---

## 13. Out of scope for v1 (do NOT build yet, but keep the structure open for them)

- `?org=` / `?via=` personalised links and the `?k=` secret-code links with a `/forge` link maker
- Visitor counter in Supabase, Telegram alerts, `/soc` dashboard
- Location (permission-based) + weather line
- `/how-did-i-know` page, hidden `⌘K` terminal, print-to-résumé stylesheet, security.txt hall of fame, GitHub/THM live data, Konami code

---

## 14. Acceptance checklist

- [ ] Landing → full scan → name → reveal → glitch → homepage works end to end
- [ ] Landing → recruiter lane → homepage in ≤ 4 seconds
- [ ] Typing `recruiter` as the name goes to the fast lane
- [ ] On Chrome/Windows, the reveal shows real OS, GPU and battery; on Safari/iPhone it shows fewer lines and none are wrong
- [ ] Backspace, paste and autofill each produce their `history` comment correctly
- [ ] Second visit skips the intro and greets by name; `replay intro` works
- [ ] `<script>` typed as a name renders as nothing and never executes
- [ ] Reduced motion fully respected
- [ ] Homepage readable with JS disabled
- [ ] securityheaders.com A+, Lighthouse targets met
- [ ] Deploys to Vercel with zero config beyond `vercel.json`

Start by proposing the plan and file tree. Don't write code until I approve.
