/**
 * Show only the first real name, title-cased, initials removed (brief §5.3).
 * "S. Aatheswaran" → "Aatheswaran", "ganesh kumar r" → "Ganesh", "R K Priya" → "Priya", "<script>" → "".
 * Tags are dropped whole first, so "<script>" doesn't come back as "Script".
 */
export function firstName(raw: string): string {
  const parts = raw
    .normalize('NFC')
    .replace(/<[^>]*>?/g, ' ')
    .replace(/[^\p{L}\s.]/gu, '')
    .split(/[\s.]+/)
    .filter(Boolean);
  const real = parts.filter((p) => p.length > 2);
  const pick = real[0] || parts[0] || '';
  return pick ? pick[0]!.toUpperCase() + pick.slice(1).toLowerCase() : '';
}
