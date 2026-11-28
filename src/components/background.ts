/**
 * The live radar backdrop (Phase 6, docs/PHASE-6.md §1). One canvas draws what Background.astro's CSS layers
 * draw (drifting dot grid, three rings, the sweep) plus:
 *   - blips: one per case file / homepage section, lit as the sweep passes, then fading;
 *   - range labels + ticks on the middle ring;
 *   - phosphor trail: dots just behind the sweep glow and fade;
 *   - cursor glow: dots near a mouse pointer brighten (fine pointers only).
 * Without JS, canvas or under any failure the CSS version stays. Reduced motion: one still frame.
 * Runs at ~30fps, pauses while the tab is hidden. The konami code (`vesper:konami`) spins it up for a moment.
 */

const TAU = Math.PI * 2;
const GRID = 28; // dot spacing, same as the CSS `.dots`
const DRIFT_MS = 8000; // one grid cell of drift, same as the CSS `drift`
const SWEEP_MS = 7000; // one turn, same as the CSS `sweep`
const SPAN = TAU * 0.18; // the sweep's wedge
const RINGS = [700, 350, 150]; // radii, same as the CSS rings (1400 / 700 / 300 px across)
const BLIPS = ['vantage', 'argus', 'trustvox', 'certs', 'thm', 'skills', 'exp', 'edu', 'off-duty', 'fortune'];
const FRAME_MS = 1000 / 30;

interface Blip {
  name: string;
  a: number;
  r: number;
}

let started = false;

export function initBackground(): void {
  if (started) return;
  const host = document.querySelector<HTMLElement>('.bg');
  const canvas = host?.querySelector<HTMLCanvasElement>('canvas.radar-live');
  const ctx = canvas?.getContext('2d');
  if (!host || !canvas || !ctx) return;
  started = true;

  // colours come from the tokens, re-read whenever the theme changes (Phase 7: light mode)
  let BG = '#07080f';
  let DOT = '#1a1e36';
  let RING = '#141833';
  let LABEL = '#2c3260';
  let TICK = '#20264a';
  let SWEEP = '122, 162, 255';
  let BLIP = '139, 226, 139';
  let BLIP_LABEL = '124, 128, 160';
  const readColours = () => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    BG = v('--bg', BG);
    DOT = v('--dot', DOT);
    RING = v('--ring', RING);
    LABEL = v('--radar-label', LABEL);
    TICK = v('--radar-tick', TICK);
    SWEEP = v('--radar-sweep', SWEEP);
    BLIP = v('--radar-blip', BLIP);
    BLIP_LABEL = v('--radar-label-rgb', BLIP_LABEL);
  };

  let reduced = false;
  let fine = false;
  try {
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  } catch {
    /* defaults */
  }
  // Phase 8 (Lighthouse): phones and tablets keep the CSS radar (same dots, rings and sweep, animated by the
  // compositor). What the canvas adds is mostly for a mouse (cursor glow, labels in the side margins), and
  // redrawing a full-screen canvas 30 times a second costs a phone real time and battery.
  if (!fine) {
    started = false;
    return;
  }
  readColours();

  // blips: spread around the ring band between the middle and outer rings (lands in the side margins on
  // wide screens, where their labels can show without sitting behind text)
  let seed = 20261127;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blips: Blip[] = BLIPS.map((name, i) => ({
    name,
    a: ((i + rnd() * 0.6) / BLIPS.length) * TAU,
    r: 390 + rnd() * 240,
  }));

  let W = 0;
  let H = 0;
  let dpr = 1;
  let colL = 0; // content column, for keeping labels out from behind text
  let colR = 0;

  // Phase 8 (Lighthouse): a pre-drawn tile for the plain dots and pre-built colours for the lit ones, so a
  // frame doesn't build ~1,500 colour strings. Rebuilt on resize (pixel ratio) and theme change (colours).
  const LIT_STEPS = 40;
  let litStyles: string[] = [];
  let dotPattern: CanvasPattern | null = null;
  const buildDots = () => {
    litStyles = Array.from({ length: LIT_STEPS + 1 }, (_, i) => `rgba(${SWEEP}, ${(0.1 + (i / LIT_STEPS) * 0.55).toFixed(3)})`);
    dotPattern = null;
    try {
      const px = Math.round(GRID * dpr);
      const tile = document.createElement('canvas');
      tile.width = px;
      tile.height = px;
      const t = tile.getContext('2d');
      if (!t) return;
      t.fillStyle = DOT;
      const dot = Math.max(1, Math.round(2 * dpr));
      t.fillRect(0, 0, dot, dot);
      const p = ctx.createPattern(tile, 'repeat');
      p?.setTransform(new DOMMatrix().scaleSelf(GRID / px));
      dotPattern = p;
    } catch {
      dotPattern = null; // the frame loop draws the dots one by one instead
    }
  };
  const size = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const main = document.querySelector('main');
    const r = main?.getBoundingClientRect();
    colL = r ? r.left : 0;
    colR = r ? r.right : W;
    buildDots();
  };

  let mouse: { x: number; y: number } | null = null;
  if (fine && !reduced) {
    addEventListener('pointermove', (e) => (mouse = { x: e.clientX, y: e.clientY }), { passive: true });
    document.addEventListener('pointerleave', () => (mouse = null));
  }

  // konami: a few fast turns
  let boostUntil = 0;
  document.addEventListener('vesper:konami', () => (boostUntil = performance.now() + 3000));

  let angle = 0;
  let drift = 0;
  let last = 0;

  // keep the sweep where it was across page changes (animation state only, nothing about the visitor)
  const KEY = 'aat_sweep';
  const restore = (): number => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return 1.2;
      const [a, t] = raw.split(':').map(Number);
      if (!Number.isFinite(a) || !Number.isFinite(t)) return 1.2;
      return (a! + ((Date.now() - t!) / SWEEP_MS) * TAU) % TAU;
    } catch {
      return 1.2;
    }
  };
  addEventListener('pagehide', () => {
    try {
      sessionStorage.setItem(KEY, `${angle.toFixed(4)}:${Date.now()}`);
    } catch {
      /* fine */
    }
  });

  const draw = () => {
    const cx = W / 2;
    const cy = H / 2;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    const since = (a: number) => (((angle - a) % TAU) + TAU) % TAU;

    // dot grid: the plain dots in one fill from a pre-drawn tile (Phase 8: was ~1,500 fillRects a frame)
    const off = drift % GRID;
    if (dotPattern) {
      const t = off - 1;
      ctx.save();
      ctx.translate(t, t);
      ctx.fillStyle = dotPattern;
      ctx.fillRect(-t, -t, W, H);
      ctx.restore();
    }
    // then only the lit ones: the trail behind the sweep and the glow around the cursor
    for (let x = off - GRID; x < W + GRID; x += GRID) {
      for (let y = off - GRID; y < H + GRID; y += GRID) {
        let b = 0;
        if (Math.hypot(x - cx, y - cy) < RINGS[0]!) {
          const s = since(Math.atan2(y - cy, x - cx));
          if (s < 1.3) b = 0.55 * (1 - s / 1.3);
        }
        if (mouse) {
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          if (d < 130) b = Math.max(b, 0.7 * (1 - d / 130));
        }
        if (b > 0.02) {
          ctx.fillStyle = litStyles[Math.round(b * LIT_STEPS)] ?? litStyles[LIT_STEPS]!;
          ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
        } else if (!dotPattern) {
          ctx.fillStyle = DOT;
          ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
    }

    // sweep: a wedge, brightest at its leading edge
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a0 = angle - SPAN + (SPAN * i) / n;
      ctx.fillStyle = `rgba(${SWEEP}, ${((0.15 * (i + 1)) / n).toFixed(4)})`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, RINGS[0]!, a0, a0 + SPAN / n + 0.003);
      ctx.closePath();
      ctx.fill();
    }

    // rings
    ctx.strokeStyle = RING;
    ctx.lineWidth = 1;
    for (const r of RINGS) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.stroke();
    }

    // ticks + range labels on the middle ring
    const mid = RINGS[1]!;
    ctx.strokeStyle = TICK;
    ctx.beginPath();
    for (let d = 0; d < 360; d += 5) {
      const a = (d * Math.PI) / 180;
      const l = d % 30 === 0 ? 10 : 4;
      ctx.moveTo(cx + Math.cos(a) * mid, cy + Math.sin(a) * mid);
      ctx.lineTo(cx + Math.cos(a) * (mid - l), cy + Math.sin(a) * (mid - l));
    }
    ctx.stroke();
    ctx.font = '11px "Fragment Mono", ui-monospace, monospace';
    ctx.fillStyle = LABEL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [t, d] of [['N', -90], ['E', 0], ['S', 90], ['W', 180]] as const) {
      const a = (d * Math.PI) / 180;
      ctx.fillText(t, cx + Math.cos(a) * (mid + 14), cy + Math.sin(a) * (mid + 14));
    }
    // range labels sit on the rings at 30° above east, clear of the N/E/S/W marks
    ctx.textAlign = 'left';
    const lx = Math.cos(-Math.PI / 6);
    const ly = Math.sin(-Math.PI / 6);
    ctx.fillText('150m', cx + lx * RINGS[2]! + 6, cy + ly * RINGS[2]! - 6);
    ctx.fillText('350m', cx + lx * mid + 6, cy + ly * mid - 6);

    // blips
    for (const b of blips) {
      const x = cx + Math.cos(b.a) * b.r;
      const y = cy + Math.sin(b.a) * b.r;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const s = since(b.a);
      const br = reduced ? 0.6 : Math.max(0, 1 - s / (TAU * 0.8));
      if (br <= 0.01) continue;
      ctx.fillStyle = `rgba(${BLIP}, ${(br * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, TAU);
      ctx.fill();
      if (!reduced && s < 0.9) {
        ctx.strokeStyle = `rgba(${BLIP}, ${(0.5 * (1 - s / 0.9)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 3 + s * 16, 0, TAU);
        ctx.stroke();
      }
      // labels only in the side margins, never behind the text column
      if (br > 0.25 && (x < colL - 70 || x > colR + 8)) {
        ctx.fillStyle = `rgba(${BLIP_LABEL}, ${(br * 0.55).toFixed(3)})`;
        ctx.fillText(b.name, x + 8, y);
      }
    }
  };

  let raf = 0;
  const start = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const frame = (now: number) => {
    raf = 0;
    if (document.hidden) return; // resumed by visibilitychange
    start();
    const dt = last ? now - last : FRAME_MS;
    if (dt < FRAME_MS - 2) return;
    last = now;
    const speed = now < boostUntil ? 6 : 1;
    angle = (angle + (TAU * dt * speed) / SWEEP_MS) % TAU;
    drift = (drift + (GRID * dt) / DRIFT_MS) % GRID;
    draw();
  };

  try {
    size();
    angle = reduced ? 1.2 : restore();
    draw();
  } catch {
    started = false;
    return; // keep the CSS radar
  }
  host.classList.add('live');

  // Pinch-zooming fires resize many times a second; re-allocating the full-screen canvas each time made it stutter,
  // so wait until the zoom settles (the canvas just stays stretched by CSS meanwhile).
  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      size();
      if (reduced) draw();
    }, 160);
  });
  document.addEventListener('aat:theme-applied', () => {
    readColours();
    buildDots();
    draw();
  });

  if (reduced) return;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      last = 0;
      start();
    }
  });
  start();
}
