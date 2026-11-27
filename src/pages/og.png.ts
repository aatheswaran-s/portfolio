/**
 * The Open Graph / Twitter share image (brief §10), generated at build time: 1200×630 PNG in the site's style.
 * satori lays out the text with the real fonts (static @fontsource files, devDependencies), resvg rasterises it.
 * Reads from src/data/site.ts and the `site` domain in astro.config.mjs, so it never goes stale.
 * Preview it at http://localhost:4321/og.png
 */
import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { site } from '../data/site';

const W = 1200;
const H = 630;
const PAD_X = 72;
const PAD_Y = 56;

// Tokens (src/styles/tokens.css). --alert is only the observing dot, as on the site.
const c = {
  bg: '#07080F',
  line: '#1E2238',
  ring: '#141833',
  dot: '#1A1E36',
  text: '#E7E6EF',
  text2: '#A9ACC4',
  muted: '#7C80A0',
  prompt: '#8BE28B',
  path: '#7AA2FF',
  alert: '#FF6B5E',
};

const font = (pkg: string, file: string) => readFile(join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file));

/** Dot grid + radar rings + a frozen sweep wedge, as one SVG behind the text. */
function backdrop(): string {
  const cx = 990;
  const cy = 330;
  const dots: string[] = [];
  for (let y = 14; y < H; y += 28) for (let x = 14; x < W; x += 28) dots.push(`M${x} ${y}h1v1h-1z`);
  // The sweep: ~18% of the circle (65°) behind the leading edge, fading out like the site's conic gradient.
  const r = 700;
  const lead = -90;
  const slices = 26;
  const p = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  };
  // Nested wedges that all start at the leading edge: stacked faint layers = a smooth fade, no seams.
  const sweep = Array.from({ length: slices }, (_, i) => {
    const to = lead - (65 * (i + 1)) / slices;
    return `<path d="M${cx} ${cy} L${p(lead)} A${r} ${r} 0 0 0 ${p(to)} Z" fill="#7AA2FF" fill-opacity="${(0.17 / slices).toFixed(4)}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${c.bg}"/>
  <path d="${dots.join('')}" fill="${c.dot}"/>
  ${sweep}
  <g fill="none" stroke="${c.ring}" stroke-width="1.5">
    <circle cx="${cx}" cy="${cy}" r="700"/>
    <circle cx="${cx}" cy="${cy}" r="350"/>
    <circle cx="${cx}" cy="${cy}" r="150"/>
  </g>
  <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r}" stroke="#7AA2FF" stroke-opacity="0.35" stroke-width="1.5"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" stroke="${c.line}"/>
</svg>`;
}

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});
const span = (text: string, color: string) => h('span', { color }, text);

export const GET: APIRoute = async ({ site: siteUrl }) => {
  const [martian, fragment, familjen500, familjen600] = await Promise.all([
    font('martian-mono', 'martian-mono-latin-800-normal.woff'),
    font('fragment-mono', 'fragment-mono-latin-400-normal.woff'),
    font('familjen-grotesk', 'familjen-grotesk-latin-500-normal.woff'),
    font('familjen-grotesk', 'familjen-grotesk-latin-600-normal.woff'),
  ]);
  const host = siteUrl ? siteUrl.host : '';
  const chip = (label: string) =>
    h(
      'div',
      { display: 'flex', padding: '8px 18px', border: `1.5px solid ${c.line}`, borderRadius: 999, background: c.bg, color: c.text2 },
      label,
    );

  const tree = h(
    'div',
    {
      // satori sizes boxes content-box: take the padding off so the whole card fits 1200×630.
      width: W - 2 * PAD_X,
      height: H - 2 * PAD_Y,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: `${PAD_Y}px ${PAD_X}px`,
      backgroundImage: `url("data:image/svg+xml;base64,${Buffer.from(backdrop()).toString('base64')}")`,
      backgroundSize: `${W}px ${H}px`,
      fontFamily: 'Fragment Mono',
      fontSize: 24,
      color: c.text,
    },
    [
      // top: prompt + observing
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, [
        h('div', { display: 'flex' }, [
          span('visitor@aatheswaran', c.prompt),
          span(':', c.muted),
          span('~', c.path),
          span('$ whoami', c.text2),
        ]),
        h('div', { display: 'flex', alignItems: 'center', color: c.muted, fontSize: 20 }, [
          h('div', { width: 10, height: 10, borderRadius: 999, background: c.alert, marginRight: 10 }),
          'observing',
        ]),
      ]),
      // middle: name + line
      h('div', { display: 'flex', flexDirection: 'column' }, [
        h('div', { fontFamily: 'Martian Mono', fontWeight: 800, fontSize: 92, letterSpacing: -5, lineHeight: 1 }, site.name),
        h(
          'div',
          { display: 'flex', marginTop: 28, fontFamily: 'Familjen Grotesk', fontWeight: 600, fontSize: 44, letterSpacing: -1, color: c.text },
          'Blue-team & cloud security',
        ),
        h(
          'div',
          { display: 'flex', marginTop: 10, fontFamily: 'Familjen Grotesk', fontWeight: 500, fontSize: 30, color: c.text2 },
          'Final-year CSE at SRM · detection, SOC, cloud',
        ),
      ]),
      // bottom: credentials + status
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 22 }, [
        h('div', { display: 'flex', gap: 12 }, [chip('CompTIA Security+'), chip('Google Cloud ACE'), chip('TryHackMe top 1%')]),
        h('div', { display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }, [
          h('div', { display: 'flex', alignItems: 'center', color: c.prompt }, [
            h('div', { width: 10, height: 10, borderRadius: 999, background: c.prompt, marginRight: 10 }),
            site.status,
          ]),
          h('div', { display: 'flex', marginTop: 6, color: c.muted, fontSize: 20 }, host),
        ]),
      ]),
    ],
  );

  const svg = await satori(tree as never, {
    width: W,
    height: H,
    fonts: [
      { name: 'Martian Mono', data: martian, weight: 800, style: 'normal' },
      { name: 'Fragment Mono', data: fragment, weight: 400, style: 'normal' },
      { name: 'Familjen Grotesk', data: familjen500, weight: 500, style: 'normal' },
      { name: 'Familjen Grotesk', data: familjen600, weight: 600, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
