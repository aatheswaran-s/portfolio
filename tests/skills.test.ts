import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { skillDomains } from '../src/data/skills';
import { BRAND_HEX, logoColour, luminance } from '../src/data/brands';
import { BANDS, QUADRANT, R, bandOrder, blipsFor, minGap, point } from '../src/lib/skillsRadar';
import { scrambleFrame } from '../src/lib/scramble';
import { SECTIONS, SKILL_DOMAIN_BEATS, sectionBeats } from '../src/lib/vesper/lines';
import { ask, CHIPS, TARGETS } from '../src/lib/vesper/answers';

const ctx = () => ({ name: null, recruiter: false }) as never;

describe('skills data', () => {
  it('has four domains with three non-empty groups each', () => {
    expect(skillDomains.map((d) => d.key)).toEqual(['off', 'def', 'cloud', 'fs']);
    for (const d of skillDomains) {
      expect(d.groups).toHaveLength(3);
      for (const g of d.groups) expect(g.skills.length).toBeGreaterThan(0);
    }
  });

  it('keeps projects out of the skills (they live in case files)', () => {
    const names = skillDomains.flatMap((d) => d.groups.flatMap((g) => g.skills.map((s) => s.name.toLowerCase())));
    for (const project of ['argus', 'portscanner', 'vantage', 'trustvox', 'verifex']) expect(names).not.toContain(project);
  });

  it('labels the cloud domain as GCP', () => {
    expect(skillDomains.find((d) => d.key === 'cloud')!.name).toBe('Cloud (GCP)');
  });

  it('gives every skill either a brand logo with a known colour or a Lucide icon', () => {
    for (const d of skillDomains)
      for (const g of d.groups)
        for (const s of g.skills) {
          if (s.mark) expect(existsSync(`src/assets/logos/${s.mark}.png`), s.name).toBe(true);
          else if (s.logo) expect(BRAND_HEX, s.name).toHaveProperty(s.logo);
          else expect(s.icon, s.name).toMatch(/^[a-z0-9-]+$/);
        }
  });

  it('only uses icons that exist in the installed sets', () => {
    const si = JSON.parse(readFileSync('node_modules/@iconify-json/simple-icons/icons.json', 'utf8')).icons;
    const lu = JSON.parse(readFileSync('node_modules/@iconify-json/lucide/icons.json', 'utf8'));
    const hasLucide = (n: string) => n in lu.icons || n in (lu.aliases ?? {});
    for (const d of skillDomains) {
      expect(hasLucide(d.icon), d.icon).toBe(true);
      for (const g of d.groups)
        for (const s of g.skills) {
          if (s.logo) expect(s.logo in si, s.logo).toBe(true);
          if (s.icon) expect(hasLucide(s.icon), s.icon).toBe(true);
        }
    }
  });
});

describe('brand colours', () => {
  it('falls back to the text colour for logos too dark to see on the panel', () => {
    for (const slug of ['github', 'nextdotjs', 'owasp', 'shadcnui', 'sqlite']) expect(logoColour(slug), slug).toBeNull();
  });

  it('keeps the real colour for the rest', () => {
    expect(logoColour('metasploit')).toBe('#2596CD');
    expect(logoColour('burpsuite')).toBe('#FF6633');
    expect(logoColour('kalilinux')).toBe('#7FA3BC');
    expect(logoColour('nope')).toBeNull();
  });

  it('computes WCAG luminance', () => {
    expect(luminance('000000')).toBe(0);
    expect(luminance('FFFFFF')).toBeCloseTo(1, 5);
  });
});

describe('skills radar layout', () => {
  it('places one blip per skill', () => {
    for (const d of skillDomains) {
      const total = d.groups.reduce((n, g) => n + g.skills.length, 0);
      expect(blipsFor(d)).toHaveLength(total);
    }
  });

  it('keeps every blip inside its own quadrant and inside the radar', () => {
    for (const d of skillDomains) {
      const [a0, a1] = QUADRANT[d.key];
      for (const b of blipsFor(d)) {
        const dx = b.x - 200;
        const dy = b.y - 200;
        expect(Math.hypot(dx, dy)).toBeLessThan(R);
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        const lo = a0 % 360;
        const hi = a1 === 360 ? 360 : a1;
        expect(deg, `${b.name} at ${deg}`).toBeGreaterThan(lo - 0.01);
        expect(deg, `${b.name} at ${deg}`).toBeLessThan(hi + 0.01);
      }
    }
  });

  it('never crowds blips together (owner flagged overlap)', () => {
    for (const d of skillDomains) expect(minGap(blipsFor(d)), d.key).toBeGreaterThanOrEqual(14);
  });

  it('puts the biggest group on the outer ring', () => {
    expect(bandOrder([6, 5, 3])).toEqual([2, 1, 0]);
    expect(bandOrder([3, 9, 4])).toEqual([0, 2, 1]);
    expect(bandOrder([6, 6, 7])).toEqual([0, 1, 2]);
    expect(BANDS[2]).toBeLessThan(R);
  });

  it('maps angles like SVG (0° right, clockwise)', () => {
    expect(point(0, 100)).toEqual([300, 200]);
    expect(point(90, 100)).toEqual([200, 300]);
  });
});

describe('title decode', () => {
  it('settles left to right and keeps spaces', () => {
    const text = 'Vantage lab';
    expect(scrambleFrame(text, 1000)).toBe(text);
    // frame 14: characters 0–3 have settled (14 > i * 1.6 + 8)
    const mid = scrambleFrame(text, 14, () => 0);
    expect(mid.startsWith('Vant')).toBe(true);
    expect(mid[7]).toBe(' ');
    expect(mid).not.toBe(text);
  });
});

describe('vesper and the skills section', () => {
  it('has a face and a line for every domain', () => {
    expect(SKILL_DOMAIN_BEATS.off.expr).toBe('mischief');
    expect(SKILL_DOMAIN_BEATS.def.expr).toBe('vigilant');
    expect(SKILL_DOMAIN_BEATS.cloud.expr).toBe('dreamy');
    expect(SKILL_DOMAIN_BEATS.fs.expr).toBe('focused');
    for (const k of ['off', 'def', 'cloud', 'fs'] as const) expect(SKILL_DOMAIN_BEATS[k].at).toBe(`#sk-panel-${k} h3`);
  });

  it('points at the skills section like the others', () => {
    expect(SECTIONS.skills.el).toBe('#skills');
    expect(sectionBeats('skills', () => 0)).toHaveLength(1);
  });

  it('routes the new section expressions', () => {
    expect(SECTIONS.certs.pool.every((b) => b.expr === 'impressed')).toBe(true);
    expect(SECTIONS.work.pool.every((b) => b.expr === 'nosy' && b.then)).toBe(true);
    expect(SECTIONS.offduty.pool.some((b) => b.expr === 'sleepy')).toBe(true);
  });

  it('answers questions about skills and takes you there', () => {
    for (const q of ['skills', 'what tools does he use?', 'does he know wazuh', 'full stack?', 'offensive stuff']) {
      const r = ask(q, ctx());
      expect(r.topic, q).toBe('skills');
      expect(r.target).toBe('skills');
    }
    expect(TARGETS.skills.scroll).toBe('#skills');
    expect(CHIPS.some((c) => c.ask === 'skills')).toBe(true);
  });

  it('still sends certificate questions to the certificates', () => {
    expect(ask('security+', ctx()).topic).toBe('certs');
    expect(ask('google cloud ace', ctx()).topic).toBe('certs');
  });
});
