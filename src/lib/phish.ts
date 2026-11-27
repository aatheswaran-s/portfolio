/**
 * "Spot the phish" (Phase 7, docs/PHASE-7.md §2): Vesper's dare, replacing the reflex test.
 * Three login links, exactly one fake. The visitor picks the fake one; Vesper explains it either way.
 * Pure and testable. The links are shown as button text only, never as real <a href>s.
 *
 * Real ones are the services' actual sign-in addresses. Fakes use one trick each:
 *   lookalike: a letter swapped for one that looks like it · subdomain: the real name is only a subdomain of
 *   someone else's domain · tld: right name, wrong ending.
 */

export type Trick = 'lookalike' | 'subdomain' | 'tld';

export interface RealLink {
  service: string;
  url: string;
}

export interface FakeLink {
  id: string;
  service: string;
  url: string;
  trick: Trick;
  /** One line on why it's fake, in Vesper's voice. */
  why: string;
}

export const REAL: readonly RealLink[] = [
  { service: 'paypal', url: 'paypal.com/signin' },
  { service: 'google', url: 'accounts.google.com' },
  { service: 'microsoft', url: 'login.microsoftonline.com' },
  { service: 'github', url: 'github.com/login' },
  { service: 'linkedin', url: 'linkedin.com/login' },
  { service: 'netflix', url: 'netflix.com/login' },
  { service: 'instagram', url: 'instagram.com/accounts/login' },
  { service: 'discord', url: 'discord.com/login' },
  { service: 'dropbox', url: 'dropbox.com/login' },
  { service: 'aws', url: 'signin.aws.amazon.com' },
  { service: 'steam', url: 'steamcommunity.com/login' },
  { service: 'amazon', url: 'amazon.in/ap/signin' },
];

export const FAKE: readonly FakeLink[] = [
  // lookalike letters
  { id: 'paypa1', service: 'paypal', url: 'paypa1.com/signin', trick: 'lookalike', why: '`1` instead of `l`. classic.' },
  { id: 'rnicrosoft', service: 'microsoft', url: 'login.rnicrosoftonline.com', trick: 'lookalike', why: '`rn` pretending to be `m`. squint and it works. that’s the point.' },
  { id: 'go0gle', service: 'google', url: 'accounts.go0gle.com', trick: 'lookalike', why: 'a zero where the second `o` should be.' },
  { id: 'linkedln', service: 'linkedin', url: 'linkedln.com/login', trick: 'lookalike', why: '`ln`, not `in`. a lowercase L dressed as an i.' },
  { id: 'steamcornmunity', service: 'steam', url: 'steamcornmunity.com/login', trick: 'lookalike', why: '`rn` again, posing as `m`. gamers fall for it daily.' },
  { id: 'dlscord', service: 'discord', url: 'dlscord.com/login', trick: 'lookalike', why: 'an `l` where the `i` should be.' },
  { id: 'githuh', service: 'github', url: 'githuh.com/login', trick: 'lookalike', why: '`h` instead of `b`. one letter, whole account.' },
  // the real name is only a subdomain
  { id: 'paypal-sub', service: 'paypal', url: 'paypal.com.secure-login.io/signin', trick: 'subdomain', why: 'the real domain is secure-login.io. "paypal.com" is just its subdomain.' },
  { id: 'google-sub', service: 'google', url: 'accounts.google.com.verify-session.net', trick: 'subdomain', why: 'read it from the right: verify-session.net. google is only decoration.' },
  { id: 'github-sub', service: 'github', url: 'github.com.login-check.app/login', trick: 'subdomain', why: 'it ends in login-check.app. that’s who you’d be talking to.' },
  { id: 'netflix-sub', service: 'netflix', url: 'netflix.com.billing-update.info/login', trick: 'subdomain', why: 'billing-update.info owns this one. netflix is a costume.' },
  { id: 'discord-sub', service: 'discord', url: 'discord.com.nitro-gift.xyz/login', trick: 'subdomain', why: 'free nitro, from nitro-gift.xyz. it’s never free nitro.' },
  // right name, wrong ending
  { id: 'linkedin-cam', service: 'linkedin', url: 'linkedin.cam/login', trick: 'tld', why: '.cam, not .com. one letter, different owner.' },
  { id: 'dropbox-cm', service: 'dropbox', url: 'dropbox.cm/login', trick: 'tld', why: '.cm is cameroon. one missing `o` away from .com.' },
  { id: 'microsoft-cm', service: 'microsoft', url: 'login.microsoftonline.cm', trick: 'tld', why: 'it ends in .cm, not .com. typo-squatters love that one.' },
  { id: 'instagram-tld', service: 'instagram', url: 'instagram.com-login.support/accounts', trick: 'tld', why: 'the domain is com-login.support. the dash does the lying.' },
];

export interface Round {
  /** Three URLs in display order. */
  links: [string, string, string];
  /** Index (0–2) of the fake one. */
  fake: number;
  phish: FakeLink;
}

/** One round: one fake (not `avoid`, the last round's fake) plus two real links for other services, shuffled. */
export function makeRound(random: () => number = Math.random, avoid: string | null = null): Round {
  const fakes = FAKE.filter((f) => f.id !== avoid);
  const phish = fakes[Math.floor(random() * fakes.length)]!;
  const reals = REAL.filter((r) => r.service !== phish.service).slice();
  const picked: string[] = [];
  for (let i = 0; i < 2; i++) {
    const j = Math.floor(random() * reals.length);
    picked.push(reals.splice(j, 1)[0]!.url);
  }
  const fake = Math.floor(random() * 3);
  picked.splice(fake, 0, phish.url);
  return { links: picked as [string, string, string], fake, phish };
}

/** Vesper's reaction to a pick: index chosen, or null for no answer in time. */
export function verdictLine(r: Round, pick: number | null): { text: string; expr: 'impressed' | 'laugh' | 'sus'; caught: boolean | null } {
  if (pick === null) return { text: 'too slow. in real life, that’s fine. slow is safe.', expr: 'sus', caught: null };
  if (pick === r.fake) {
    const lines = ['spotted it. you’d survive a monday inbox.', 'correct. you read the whole link. rare.', 'sharp. the phishers hate you.'];
    return { text: lines[r.phish.url.length % lines.length]!, expr: 'impressed', caught: true };
  }
  const lines = ['that one’s real. you just reported the actual login page.', 'nope, that’s legit. the fake got past you. so would your password.', 'wrong one. that’s the real site. the bait was right next to it.'];
  return { text: lines[r.links[pick]!.length % lines.length]!, expr: 'laugh', caught: false };
}
