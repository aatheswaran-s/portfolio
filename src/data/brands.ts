/**
 * Official brand colours for the skill logos (Phase 6, owner: "let the logo have its colour").
 * Copied from Simple Icons' own data (simple-icons@15, data/simple-icons.json), not guessed.
 * Used only inside skill logos: a deliberate, recorded exception to "no colour outside the tokens".
 *
 * Logos too dark to see on the panel fall back to the text colour (see `logoColour`), like those brands'
 * own dark-mode versions. Kali's thin dragon is lifted from #557C94 so it stays visible (owner, 2026-11-27).
 */
export const BRAND_HEX: Record<string, string> = {
  burpsuite: 'FF6633',
  docker: '2496ED',
  fastapi: '009688',
  firebase: 'DD2C00',
  git: 'F05032',
  github: '181717',
  gnubash: '4EAA25',
  googlecloud: '4285F4',
  googlecloudstorage: 'AECBFA',
  googlepubsub: 'AECBFA',
  javascript: 'F7DF1E',
  jenkins: 'D24939',
  kalilinux: '7FA3BC',
  kubernetes: '326CE5',
  linux: 'FCC624',
  metasploit: '2596CD',
  nextdotjs: '000000',
  nodedotjs: '5FA04E',
  owasp: '000000',
  pnpm: 'F69220',
  postgresql: '4169E1',
  python: '3776AB',
  react: '61DAFB',
  shadcnui: '000000',
  sqlite: '003B57',
  supabase: '3FCF8E',
  tailwindcss: '06B6D4',
  terraform: '844FBA',
  typescript: '3178C6',
  virustotal: '394EFF',
  wireshark: '1679A7',
};

/** WCAG relative luminance of a 6-digit hex colour (no #). */
export function luminance(hex: string): number {
  const c = [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

/**
 * Light mode (Phase 7): logos this pale (JavaScript yellow, React cyan, Linux, the light GCP blues…) lose
 * their shape on a white chip, so they're darkened there with a CSS filter (same hue, deeper).
 */
export function logoPale(slug: string): boolean {
  const hex = BRAND_HEX[slug];
  return !!hex && /^[0-9A-Fa-f]{6}$/.test(hex) && luminance(hex) > 0.3;
}

/** The colour a logo is drawn in, or null = use the text colour (unknown brand, or too dark for the panel). */
export function logoColour(slug: string): string | null {
  const hex = BRAND_HEX[slug];
  if (!hex || !/^[0-9A-Fa-f]{6}$/.test(hex)) return null;
  return luminance(hex) < 0.06 ? null : `#${hex}`;
}
