# Phase 7: light mode, Vesper upgrades, boxed sections, did you know, polish

**Status:** built and committed on `phase-7` (2026-11-27), waiting for the owner's final test before the merge. Leftovers: [PHASE-8.md](PHASE-8.md). Decisions: DECISIONS §16. Agreed with the owner on 2026-11-27, after testing Phase 6.
**Model:** Opus. This phase covers a full light theme, Vesper's SVG and behaviour, and a new section.
**Branch:** `phase-7`, created from `main`.
**Order:** Phase 7 runs before Phase 5 part 2 (deploy), so the deploy covers the finished site.

Already done on `main` (commit cb36810): the poke line "i'm telling him." became "i'm reporting you to the admin." (owner; DECISIONS §13 updated).

When this phase starts, move confirmed decisions into DECISIONS.md and log the phase in PROGRESS.md as usual.

---

## 1. Light mode + Vesper hiding in the tomb
- **Dark is the default for everyone.** The light toggle (Lucide `sun` / `moon`, in the header) appears only after the visitor finishes or skips the intro. The intro is always dark.
- Remember the choice in localStorage (the visitor's own browser only).
- **Light mode needs a full set of light tokens:**
  - colours: radar, dots, rings, grain, glass header, code colours, chips, skills domain colours (check crimson/ice white contrast on light), brand-logo fallback (dark logos stay dark on light)
  - entrances: check they still read on light
  - contrast: check every text colour against its background
- **Switching to light:** Vesper's eyes flash as if blinded, he shields his face, ducks into the tomb, and the lid slides shut. Line: *"too bright. going under."*
- **While light mode is on:** he stays in the tomb and never comes out.
  - Open question for the owner: should a thin crack open now and then, showing only his red eyes for a second?
  - The chat still works; he answers from inside the tomb.
- **Switching back to dark:**
  1. The lid moves a few pixels, then stops.
  2. His eyes appear in the gap and look left and right (`sus`).
  3. He rises halfway (`peek`) and checks around again.
  4. He comes out fully and goes back to normal. Line: *"…is it safe?"*
- **Reduced motion:** he simply vanishes or appears, with no sequence.
- Golden rule unaffected. Keep the strict CSP: no inline styles; theme via a `data-theme` attribute on `<html>`. If the theme must apply before first paint, the hashed no-flash head script changes, so update its hash in vercel.json (`npm run check:dist`).

## 2. Replace the reflex test with "spot the phish" (owner picked, 2026-11-27)
Today the intro's third part is an optional reflex test: "act three. optional. want more of you?" → click when Vesper's eyes flash. The owner finds it boring.

- **Replace it with "spot the phish".**
  - Vesper shows 3 short login links (e.g. `paypal.com/login`, `paypa1.com/login`, `paypal.com.secure-login.io`).
  - The visitor clicks the fake one.
  - One click, about 10s. He roasts a wrong pick and respects a right one.
- **Don't call it "act three"** (owner): drop the "act 3/3" label and the numbered "3. a little test" in the programme list.
  - Frame it as Vesper's dare, e.g. *"wanna see if you've got a brain?"*, with buttons like `try me (y)` / `skip. show me his work. (n)`.
  - The intro announces two acts plus a bonus, or doesn't number the dare at all.
- Draw the links from a small pool, so a returning visitor gets a different set. Exactly one fake per round; mix lookalike-letter, extra-subdomain and wrong-TLD tricks.
- After answering, show one line on why it's fake (e.g. "`1` instead of `l`. classic.").
- Keyboard: 1/2/3 to pick. Screen readers: plain buttons with the full URL as text. Reduced motion: no flourishes.
- Record the result in the dossier (`Phish test  spotted it` / `took the bait`). Nothing is stored or sent.

Also drop the "typing speed" comment taken from the name field (the "so what" line). The name question stays: it's skippable and powers the greeting.

## 3. Off-duty copy (owner)
- **Football:** jersey **#4**, defender, big **CR7** fan, with a **"siuuu"** in there. Example: label `Defender · #4`, detail `big CR7 fan. siuuu.`
- **Cricket:** "division cricket" → **"divisions cricket"**, in `site.ts` and in Vesper's line in `lines.ts`.
- Optional Vesper line for football, e.g. *"a cr7 fan. he does the siuuu after every closed ticket."* (owner to approve).

## 4. Sections should feel boxed, but keep the transparency
The owner loves the see-through background, but sections look "printed on the background".
- Give each homepage section (not the hero) a **translucent panel**:
  - a faint tint, about `rgb(10 12 24 / 0.4)`
  - a hairline border, about `rgb(185 204 255 / 0.07)`
  - a radius around 16px, inner padding, and spacing between boxes
  - the `$ command` label inside the box
- Same treatment for the contact block in the footer.
- **No `backdrop-filter` blur on these:** blurring the animated canvas behind every section would cost a lot of performance and hide the radar the owner likes. Tint plus hairline only. No shadows (hard rule: no card grids with shadows).
- Check that Vesper still lurks in the margins and that the radar blips' margin labels still sit outside the boxes.
- On phones, use smaller padding.

## 5. Section entrances fire too early
The effects finish before the visitor is looking at that section. The scroll reveal triggers when ~12% of an item enters at the very bottom of the screen.
- **Trigger later:** an IntersectionObserver `rootMargin` of about `0px 0px -25% 0px`, so items animate once they're properly on screen.
- **Bottom-of-page fallback:** when the page is scrolled to the end, reveal anything left (the footer can never reach the trigger line otherwise).
- **Slower:** make the entrances about 1.3–1.5× slower, with a clearer stagger, so the effect is actually watched.
- Consider replaying a small, subtle hover effect per item, so the motion also responds to the cursor ("transitions should happen when I hover").
- `flair.ts` (typing labels, counters) waits for `.in`, so it follows the new timing automatically. Check that.

## 6. "cd ~" / "cd .." should look like a back button
- On `/how-did-i-know`, case pages, writeups and the 404, turn the back link into a clear button:
  - a bordered pill with Lucide `arrow-left`
  - text like `cd ~` with a muted `back home`, or `cd ..` with `back to case files`
  - hover + focus states
- Keep it a real `<a>`.

## 7. Vesper explains what you hover (skills first)
- Hovering a skill chip (or its radar blip) gives a **very basic explanation**:
  - Nmap: "network scanner. finds hosts and open ports."
  - Wazuh: "open-source SIEM. collects logs, raises alerts."
  - Terraform: "infrastructure as code. cloud setup in text files."
- **Everywhere:** the radar caption shows `Nmap · network scanner…`, so it works with or without Vesper.
- **While Vesper lurks:** after a ~700ms hover he says the line, at most one every few seconds. He skips it if the cursor has moved on (the same pattern as the case-row hover).
- Write one short line per skill (74) in `src/data/skills.ts` (`what` field). Owner approves the list.
- Later, possibly: certifications, TryHackMe badges.

## 8. Vesper points with his scythe too
- Add a pose (e.g. `reap`) where the scythe swings to aim at the target, instead of only the bony pointing hand.
- Use it some of the time (e.g. 1 in 3 pointing lines, or for dramatic lines).
- Rotate `.k-scythe` around the grip using the same `--arm` angle maths as `point`, clamped so the blade never crosses his face. Mirror correctly in the right margin (`[data-flip]`).
- Reduced motion: no swing; the scythe just appears in the pointing position.

## 9. "Did you know?" (new section + Vesper's spare-time facts)
- **New section** near the bottom (after off-duty, before contact), e.g. `$ fortune --cyber`:
  - one fact at a time, in Vesper's voice
  - a "another one" button (keyboard-friendly), interactive instead of static
  - topics: cyber incidents first, plus notable tech moments
- **Vesper says them while lurking**, once he has nothing left to explain: after the visitor has scrolled the whole page (the existing "read all" moment), he drops a fact every ~20–30s until his lurk time ends. No repeats in a visit.
- **Facts must be accurate and verifiable.** Use well-documented events only (no rumours). Owner approves the list. Candidates:
  - WannaCry (2017) was slowed by Marcus Hutchins registering its kill-switch domain.
  - The xz utils backdoor (CVE-2024-3094) was found because Andres Freund noticed SSH logins getting ~500ms slower.
  - The CrowdStrike update on 19 July 2024 crashed about 8.5 million Windows machines.
  - Log4Shell (CVE-2021-44228, CVSS 10.0), disclosed December 2021.
  - Equifax (2017): an unpatched Apache Struts flaw exposed data on ~147 million people.
  - The Mirai botnet (2016) used IoT devices with default passwords to knock Dyn's DNS offline.
  - Stuxnet (found 2010) sabotaged Iranian uranium centrifuges.
  - Colonial Pipeline (2021): a ransomware attack shut down the pipeline; the US DOJ later recovered about $2.3M of the ransom.
  - The 1988 Morris worm, one of the first internet worms.
  - The 1947 "first bug": a moth taped into the Harvard Mark II logbook.
  - Jensen Huang co-founded Nvidia in 1993 (famously planned at a Denny's).
  - For recent events (2025–2026), check current sources at build time before adding anything.
- Data in `src/lib/vesper/facts.ts` (pure, testable). Text via `textContent`.

## Constraints (whole phase)
- Hard rules in CLAUDE.md still apply:
  - sentence case
  - `textContent` for visitor text
  - `prefers-reduced-motion` everywhere
  - one icon set (plus the recorded logo exceptions)
  - `--alert` only for the observing dot and Vesper's eyes
- Keep the strict CSP: `npm run build` must pass `check-dist`.
- `npm run check`, `npm test` and `npm run build` must all pass before handing over.
