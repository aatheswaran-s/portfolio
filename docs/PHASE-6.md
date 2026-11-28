# Phase 6: skills section, section entrances, Vesper upgrades, background and type

**Status:** done, merged into `main` (2026-11-27). See PROGRESS.md and DECISIONS §15. Agreed with the owner on 2026-11-27, in a planning chat separate from Phase 5.
**Model:** Opus (new section, Vesper SVG and behaviour, many small effects).
**Branch:** `phase-6`, created from `main` after `phase-5` part 1 is merged.
**Live demo of every item:** https://claude.ai/artifact/K6zos6WYYsMkg4dNyXws4n (the owner tested it and approved it).

## Phase order (changed)
1. Phase 5 part 1: done.
2. **Phase 6 (this file):** runs next.
3. Light mode + Vesper hiding in the tomb: confirmed idea, its own phase (Opus). Order relative to the step below still to be confirmed.
4. Phase 5 part 2 (case page content, deploy to Vercel, headers, Search Console, Lighthouse): **on hold until Phase 6 is done**, so the deploy and final checks cover the finished site.

When Phase 6 starts, move the confirmed parts of this file into DECISIONS.md and log the phase in PROGRESS.md as usual.

## 1. Background (Background.astro)
Keep the dot grid, rings and sweep. Add:
- **Blips:** one per case file and homepage section. A blip lights up when the sweep passes over it, then fades over most of a rotation. Use `--prompt` green or `--path` blue, never `--alert`.
- **Range labels and ticks:** degree ticks on the middle ring, N/E/S/W, and two range labels. Very faint.
- **Phosphor trail:** dots just behind the sweep glow briefly, then fade.
- **Cursor glow:** dots within about 130px of the pointer brighten. Fine pointer only, so desktop.
- **Film grain:** a small tiled noise texture at about 6–7% opacity, generated once.

Not picked: packet lines, edge logs. Rejected: world map.
Reduced motion: a static frame, no sweep, no trail.

## 2. Section entrances
One small IntersectionObserver marks each section as entered once. CSS does the motion. Each plays once per visit, never on the way back up. No GSAP or Three.js.

| Section | Effect | What happens |
|---|---|---|
| Recruiter brief | Dossier drawer | Slides down out of the header like a file pulled from a cabinet; text fades in after |
| Hero | Boot sequence | Two shell lines type out, then the name widens (Martian Mono `wdth` 75 → 112.5) |
| Achievements | Counter roll | Numbers count up from 0, with tabular digits |
| Certifications | Verify scan | A scan line passes over each badge in turn, then a check mark draws itself |
| Case files | Declassify | Black redaction bars slide off each title, staggered |
| TryHackMe | Terminal print | Rows print line by line, ending on a blinking cursor |
| Experience | Timeline trace | The rail draws downward; each job pings as the rail reaches it |
| Education | Log append | Entries slide in from the left with timestamps |
| Skills (new) | Target lock | Four corner brackets close in, then the content appears |
| Off-duty | Off-shift calm | Slower: content drifts up out of a blur |
| Writeups | Decrypt | Titles scramble through glyphs, then settle (only when writeups are switched on) |

Reduced motion: every section appears instantly.
Must keep working with the existing `Reveal.astro` scroll reveal: replace it or merge with it, never run both on the same section.

## 3. Skills and tools section (new)
Four domains, each with 2–3 subsections:

| Domain | Colour | Subsections (sample, owner to confirm the final list) |
|---|---|---|
| Offensive security | crimson `#e8506f` | Recon and scanning; Exploitation; Web testing |
| Defensive security | blue `#7aa2ff` (`--path`) | SIEM and detection; Analysis; Response and intel |
| Cloud | ice white `#e9eefc` | Platform; Identity; Security |
| Full-stack | violet `#b48cff` (suggested; amber and green were the alternatives) | Frontend; Backend; Data |

- **Skill list:** built on 2026-11-27 from the owner's LinkedIn skills (pasted by the owner), Credly badges, case files, site.ts and public GitHub repos.
  - Each domain has exactly 3 subsections, so each subsection maps to one radar ring band.
  - Each subsection has at most 9 skills, so the rings stay readable.
  - The owner still needs to sign off this list before the build.

### Skill list
**Offensive security**
- *Web and API testing:* Burp Suite, OWASP Top 10, SQL injection, access control flaws, API and token handling, CWE reporting
- *Recon and exploitation:* Nmap, Metasploit, Scapy, port and service enumeration, vulnerability scanning. Projects like Argus and Portscanner are not skills and stay in case files.
- *Labs and CTF:* Kali Linux, ethical hacking, CTF workflows (TryHackMe top 1%, ShellSmash 7th)

**Defensive security**
- *SOC and detection:* Wazuh, Suricata, Sysmon, SIEM, log analysis, intrusion detection, threat hunting
- *Response and analysis:* incident response, malware analysis, Wireshark, VirusTotal API, MITRE ATT&CK, threat intel
- *Security foundations:* network security, access control, firewalls, cryptography and PKI, risk assessment, vulnerability management

**Cloud (GCP)**: the domain is labelled "Cloud (GCP)" everywhere, with the tab and corner label reading "gcp cloud".
- *Services:* Compute Engine, GKE, App Engine, Cloud Storage, Firestore, Cloud Functions, Pub/Sub, Cloud SQL, load balancing
- *Security and identity:* IAM, service accounts, Cloud KMS, VPC networks and peering, secure network design
- *Infrastructure as code and ops:* Terraform, Kubernetes and kubectl, Cloud Monitoring, cloud-native architecture

**Full-stack**
- *Frontend:* React, Next.js, TypeScript, JavaScript, Tailwind CSS, shadcn/ui, React Flow, Recharts
- *Backend and data:* Node.js, Python, FastAPI, REST APIs, SSE, PostgreSQL, Supabase, SQLite, row-level security
- *DevOps and tools:* Docker, Jenkins, Git, GitHub, Linux, Bash, pnpm

**Logos on chips (owner asked for them):**
- Every tool chip shows its logo from `@iconify-json/simple-icons`, which is already installed and used through `astro-icon`.
- **Logos use their official brand colour** (owner's request, 2026-11-27).
  - The hex values come from Simple Icons' own data (`simple-icons` package, `data/simple-icons.json`). Add `simple-icons` as a devDependency or copy the hex values into `site.ts`; don't guess them.
  - The logo is filled with that colour.
  - Logos whose brand colour is too dark to see on the panel fall back to `--text` white, the same as those brands' own dark-mode versions. The rule: relative luminance below 0.06. This covers GitHub, Next.js, OWASP, shadcn/ui and SQLite.
  - Chip text and borders stay in the domain colour.
  - Record this in DECISIONS as a deliberate exception to "no colour outside tokens": brand colours appear only inside skill logos.
- Skills that are concepts, not products, each get a fitting Lucide icon in the domain colour. The owner asked for icons that resemble each skill.

  | Domain | Skill → Lucide icon |
  |---|---|
  | Offensive | SQL injection `database-zap` · access control flaws `lock-open` · API and token handling `key-round` · CWE reporting `file-warning` · port and service enumeration `plug` · vulnerability scanning `scan-line` · ethical hacking `terminal` · CTF workflows `flag` |
  | Defensive | SIEM `monitor-dot` · log analysis `logs` · intrusion detection `shield-alert` · threat hunting `crosshair` · incident response `siren` · malware analysis `bug` · MITRE ATT&CK `grid-3x3` (the matrix) · threat intel `telescope` · network security `network` · access control `lock` · firewalls `brick-wall` · cryptography and PKI `key-square` · risk assessment `gauge` · vulnerability management `list-checks` |
  | Cloud | IAM `user-check` · service accounts `bot` · Cloud KMS `key-round` · VPC networks and peering `waypoints` · secure network design `route` · cloud-native architecture `boxes` · load balancing `split` |
  | Full-stack | REST APIs `webhook` · SSE `radio` · row-level security `rows-3` · React Flow `workflow` · Recharts `chart-line` |

  Any skill not in the table falls back to its domain icon: offensive `bug`, defensive `shield-check`, cloud `cloud`, full-stack `code`.
- **Brand tools without a Simple Icon** (Wazuh, Suricata, Nmap, Sysmon, Scapy) use a fitting Lucide icon too: Wazuh `shield-half`, Suricata `radar`, Nmap `scan-eye`, Sysmon `activity`, Scapy `binary`.
  - We don't hand-draw lookalikes of their trademarked logos.
  - If the owner wants their real logos, use the vendor's official asset, as an exception like LinkedIn, and record it in DECISIONS.
- Kali Linux's Simple Icons colour (`#557C94`) is too faint on its thin logo. Lighten it to `#7FA3BC`.
- Google Cloud services without their own Simple Icon (Compute Engine, App Engine, Cloud Functions, Cloud SQL, load balancing, Cloud Monitoring) use the `googlecloud` logo.
- Mapping used in the demo:

  | Simple Icon | Skills |
  |---|---|
  | `kubernetes` | GKE, Kubernetes and kubectl |
  | `firebase` | Firestore |
  | `googlecloudstorage` | Cloud Storage |
  | `googlepubsub` | Pub/Sub |
  | `gnubash` | Bash |
  | `nextdotjs` | Next.js |
  | `nodedotjs` | Node.js |

  Everything else uses its own name.
- Icons render at build time (astro-icon), so there are no runtime requests, and the CSP is unaffected.

Left off for space, each the owner's call to add back:
- C++, HTML/CSS, Bootstrap, Zod
- AI and machine learning
- the Gemini Enterprise badge
- VERIFEX's blockchain work
- tcpdump (not on LinkedIn)
- **Rule to record in DECISIONS:** offensive crimson is a separate token from `--alert`. It's used only for the offensive domain's name, dot and chip borders. `--alert` stays reserved for the observing dot and Vesper's eyes.
- **Layout (option A):**
  - The radar is split into four quadrants:

    | Position | Domain |
    |---|---|
    | Top-left | Offensive |
    | Top-right | Defensive |
    | Bottom-right | Cloud |
    | Bottom-left | Full-stack |

  - Tabs sit above a detail panel. Tapping a quadrant or a tab selects that domain: the other quadrants dim and the panel shows its subsections as chips.
- **Readability rules (the owner flagged overlap in the first demo):**
  - Each subsection owns one ring band, and its skills are spaced evenly across the quadrant. No random placement.
  - No text sits on the radar except the corner labels, which show the domain and its count.
  - Hovering or focusing a chip highlights its blip and shows "name · subsection" in a caption under the radar. Hovering a blip does the same.
  - Must stay clean at 360px wide: the radar stacks above the panel.
- Data lives in `src/data/site.ts`. Chips are rendered with `textContent` or static markup.
- Add the section to the nav, the Ctrl+K palette, the recruiter view and the terminal, wherever the other sections appear.

## 4. Vesper
New `data-expr` values. Keep the existing contract (`data-expr`, `data-pose`, `data-eyes`, `data-mood`) and extend it:

| Expression | Trigger | Look |
|---|---|---|
| mischief | Skills: offensive selected | Slanted, narrowed eyes, wide grin, leans |
| vigilant | Skills: defensive selected | Eyes scan left and right |
| dreamy | Skills: cloud selected | Eyes look up, slow bob |
| focused | Skills: full-stack selected | Squint, small blinking `>_` |
| impressed | Certifications verify scan | Sockets widen, eyes flash |
| nosy | Case files declassify | Leans in, one eye bigger |
| reading | Writeups | Eyes step left to right |
| sleepy | Off-duty | Eyes closed, a floating "z" |

- **Train him on the skills section** like the other sections, using the companion's per-section behaviour from Phase 4. He reacts when a domain is selected, using its expression plus a line:
  - offensive: "ah. the fun side."
  - defensive: "my side of the fence."
  - cloud: "the cloud. he makes sure only the right people get in."
  - full-stack: "he builds his own tools. respect."
- **Check every expression is routed and working everywhere:** homepage companion, tomb, 404, and the recruiter view hiding him. Test with reduced motion too.
- He still never covers text.

## 5. Fonts and type
- Name in the hero animates `wdth` 75 → 112.5 on load (part of the boot entrance).
- Decode/scramble effect on case and writeup titles, once each. Never on paragraphs.
- `font-variant-numeric: tabular-nums` on dates, stats, counters and TryHackMe numbers.
- Section headings as terminal output: `// case_files ──── 3 results`.
- Code blocks in writeups and case pages are coloured with site tokens: `--path` keys, `--string` strings, `--prompt` values, `--muted` comments.

## 6. Page effects
- Blinking green block cursor after the hero tagline.
- Case file titles redacted until hover or focus. On touch devices, always shown.
- Smooth page changes with Astro's `<ClientRouter />` (View Transitions). The radar and Vesper persist between pages.
- Scroll progress in the header as `range 42% · sector 3/7`.
- Easter egg: typing ↑ ↑ ↓ ↓ speeds up the radar and Vesper glares, with "intrusion detected. nice try."

## Constraints for the whole phase
- Hard rules in CLAUDE.md still apply: sentence case, `textContent` for visitor text, `prefers-reduced-motion` everywhere, Lucide icons only.
- Keep the strict CSP from Phase 5: `npm run build` must still pass `check-dist`. No new inline scripts, no external scripts.
- Keep it light: CSS for motion, one observer for entrances, a single canvas or CSS layer for the background.
- `npm run check`, `npm test` and `npm run build` pass before handing over.
