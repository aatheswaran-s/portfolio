export type ReferrerSource = 'linkedin' | 'google' | 'github' | 'x' | 'other';

export interface ReferrerResult {
  source: ReferrerSource;
  host: string;
  /** Origin + path, trimmed. Browsers usually send only the origin cross-site. */
  url: string;
}

/** Where the visitor came from, per `document.referrer`. Empty, same-site or non-http → null. */
export function classifyReferrer(referrer: string | null | undefined, selfHost = ''): ReferrerResult | null {
  if (!referrer) return null;
  let u: URL;
  try {
    u = new URL(referrer);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (!host || host === selfHost.toLowerCase().replace(/^www\./, '')) return null;

  const is = (d: string) => host === d || host.endsWith(`.${d}`);
  let source: ReferrerSource = 'other';
  if (is('linkedin.com') || is('lnkd.in')) source = 'linkedin';
  else if (/(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) source = 'google';
  else if (is('github.com')) source = 'github';
  else if (is('x.com') || is('twitter.com') || host === 't.co') source = 'x';

  const url = (u.origin + u.pathname).slice(0, 80);
  return { source, host, url };
}
