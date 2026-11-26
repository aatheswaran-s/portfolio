# Decisions (v1)

Everything agreed after the original brief ([portfolio-build-prompt.md](../portfolio-build-prompt.md)).
Where this file and the brief disagree, **this file wins**. Each phase chat should read this first.

Last updated: 2026-11-26 (planning chat, before Phase 1).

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
- Hovering a case row gets a line: Vantage "a whole SOC. in his house. he attacks himself for fun." · Argus "a port scanner that explains itself. unlike most people." · TrustVox "reviews that pay you. in tokens. i get paid in fear." · Résumé "that button is 80% of an offer." · contact links "go on. say hi. i'll be watching the inbox."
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
