/**
 * Ask Vesper (DECISIONS §9, §10): scripted, keyword-matched answers shared by the tomb chatbot and the
 * live terminal. No AI API: nothing the visitor types leaves the browser, and none of it is stored.
 */
import { site, achievements } from '../../data/site';
import { JokeDeck, OUT_OF_JOKES } from './jokes';
import { GO_HOME_BEAT, type Beat } from './lines';

/** Places an answer can take the visitor to. */
export type Target = 'work' | 'certs' | 'resume' | 'contact' | 'about' | 'thm' | 'skills' | 'experience' | 'education' | 'offduty';

/** `scroll`: what to bring into view · `at`: what he points at once it's there. */
export const TARGETS: Record<Target, { scroll: string; at: string }> = {
  work: { scroll: '#work', at: '#work [data-case="vantage"]' },
  certs: { scroll: '#certifications', at: '#certifications .cert:nth-child(1)' },
  resume: { scroll: '.site-header', at: '.site-header .resume' },
  contact: { scroll: '#contact', at: '#contact .email' },
  about: { scroll: 'section.hero', at: 'section.hero .idcard' },
  thm: { scroll: '#tryhackme', at: '#tryhackme .stats li:nth-child(1)' },
  skills: { scroll: '#skills', at: '#skills .radar' },
  experience: { scroll: 'section[aria-labelledby="exp-label"]', at: 'section[aria-labelledby="exp-label"] .row' },
  education: { scroll: 'section[aria-labelledby="edu-label"]', at: 'section[aria-labelledby="edu-label"] .row' },
  offduty: { scroll: 'section[aria-labelledby="offduty-label"]', at: 'section[aria-labelledby="offduty-label"] .item' },
};

export type Action = 'home' | 'lurk-on' | 'lurk-off' | 'hire' | 'secrets';

export interface Reply {
  /** Which rule answered (tests + analytics-free debugging). */
  topic: string;
  beats: Beat[];
  /** Plain facts shown under the answer (about him). */
  facts?: string[];
  target?: Target;
  action?: Action;
  /** A secret this unlocked (secrets.ts ids). */
  secret?: string;
  /** An internal page to offer as a link under the answer. */
  link?: { href: string; label: string };
  /** false = nothing matched: show the chips again. */
  known: boolean;
}

/** The suggested questions, in order. `ask` is what clicking the chip sends. */
export const CHIPS: readonly { label: string; ask: string }[] = [
  { label: 'projects', ask: 'projects' },
  { label: 'certs', ask: 'certs' },
  { label: 'skills', ask: 'skills' },
  { label: 'résumé', ask: 'résumé' },
  { label: 'contact', ask: 'contact' },
  { label: 'about him', ask: 'about him' },
  { label: "today's news", ask: 'news' },
  { label: 'tell me a joke', ask: 'tell me a joke' },
  { label: 'who are you?', ask: 'who are you?' },
  { label: 'how did you know all that?', ask: 'how did you know all that?' },
];

export const ABOUT =
  'final-year cse at srm. he works on the defensive side of security: detection, cloud, and the tools between them.';

export const GREETING: Beat = { text: "you rang? ask me anything. within reason. i'm dead, not a search engine.", expr: 'smirk' };
export const UNKNOWN: Beat = { text: "i'm dead, not psychic. try one of these:", expr: 'sus' };
/** Phase 7: he rotates through these instead of repeating himself (ctx.misses counts the unknowns so far). */
export const UNKNOWNS: readonly Beat[] = [
  UNKNOWN,
  { text: "that one's beyond me, and i've been around 600 years. these i can do:", expr: 'smirk' },
  { text: 'no idea. ask me something from the list. i shine there.', expr: 'sus' },
  { text: 'the dead have limits. mine are listed below.', expr: 'laugh' },
];

/** Lowercase, accents off, punctuation to spaces (keeps + for security+), single spaces. */
export function normalize(raw: string): string {
  return raw
    .slice(0, 200)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9+\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface AskContext {
  name: string | null;
  deck: JokeDeck;
  /** Phase 7: light mode is on, so he's hiding in the tomb. */
  light?: boolean;
  /** Phase 7: unknown questions so far, so the fallback line rotates. */
  misses?: number;
}

export function aboutFacts(): string[] {
  const top = achievements.find((a) => a.figure === 'Top 1%');
  return [
    top ? `${top.figure} on TryHackMe worldwide` : 'TryHackMe regular',
    `CGPA ${achievements.find((a) => a.label === 'CGPA')?.figure ?? '9.32'}, B.Tech CSE at SRMIST`,
    site.certifications.join(' and '),
    site.status,
  ];
}

export function jokeBeats(deck: JokeDeck): Beat[] {
  const j = deck.next();
  if (!j) return [{ text: OUT_OF_JOKES, expr: 'idle' }];
  return [
    { text: j.setup, expr: 'sus' },
    { text: j.punch, expr: j.punchExpr ?? (j.dry ? 'smirk' : 'laugh'), wait: 450 },
  ];
}

type Rule = { topic: string; re: RegExp; reply: (ctx: AskContext) => Omit<Reply, 'topic' | 'known'> };

/** First match wins, so the specific eggs sit above the broad topics. */
const RULES: Rule[] = [
  { topic: 'go-home', re: /\bgo home\b|\bgo away\b|\bbanish\b|\bleave me\b/, reply: () => ({ beats: [GO_HOME_BEAT], action: 'home' }) },
  // Phase 7 (owner: "he's a bit static"): small talk, and he knows when he's hiding from light mode
  {
    topic: 'why-hide',
    re: /\bwhy\b.*\b(hide|hiding|hidden|tomb|inside|in there)\b|\blight mode\b|\btoo bright\b|\bdark mode\b/,
    reply: (c) => ({
      beats: [
        c.light
          ? { text: "light mode. i'm a creature of the dark. hit the moon up top and i'll come out.", expr: 'sus' }
          : { text: "i'm not hiding. i'm lurking. there's a difference. mostly attitude.", expr: 'smirk' },
      ],
    }),
  },
  {
    topic: 'where',
    re: /\bwhere (are|r) (you|u)\b|\bwhere did (you|u) go\b|\bwhere s vesper\b/,
    reply: (c) => ({
      beats: [
        c.light
          ? { text: "in the tomb. it's far too bright out there. switch to dark and i'll show my face.", expr: 'sus' }
          : { text: 'right here. bottom-right. the stone with my name on it.', expr: 'smirk' },
      ],
    }),
  },
  {
    topic: 'doing',
    re: /\bwhat (are|r) (you|u) doing\b|\bwhat (you|u) doing\b|\bwyd\b/,
    reply: (c) => ({ beats: [c.light ? { text: 'hiding from your screen brightness. you?', expr: 'sus' } : { text: 'watching you scroll. professionally.', expr: 'smirk' }] }),
  },
  {
    topic: 'how-are-you',
    re: /\bhow (are|r) (you|u)\b|\bhow s it going\b|\bwhat s up\b|\bwassup\b|\bhow do you do\b/,
    reply: () => ({ beats: [{ text: 'dead. otherwise fine. you?', expr: 'laugh' }] }),
  },
  { topic: 'age', re: /\bhow old\b|\byour age\b/, reply: () => ({ beats: [{ text: '600. give or take a plague.', expr: 'smirk' }] }) },
  { topic: 'love', re: /\bi (love|like) (you|u)\b/, reply: () => ({ beats: [{ text: "no heart, no lungs. but i'll take it.", expr: 'surprised', then: 'smirk' }] }) },
  {
    topic: 'lurk-off',
    re: /\b(stop|no|dont|don t) (lurk|lurking|following|follow)\b|\blurk(ing)? off\b/,
    reply: () => ({ beats: [{ text: "fine. i'll stay in my tomb. switch it back on whenever.", expr: 'sus' }], action: 'lurk-off' }),
  },
  {
    topic: 'lurk-on',
    re: /\blurk(ing)? on\b|\b(start )?lurk(ing)?\b|\bfollow me\b|\bcome out\b/,
    reply: () => ({ beats: [{ text: 'finally. someone who appreciates a good haunting.', expr: 'laugh' }], action: 'lurk-on' }),
  },
  {
    topic: 'hire',
    re: /\bhir(e|ed|ing)\b|\bjob offer\b|\boffer letter\b/,
    reply: () => ({ beats: [{ text: 'finally. a person of taste.', expr: 'laugh' }], target: 'contact' }),
  },
  {
    topic: 'secrets',
    re: /\bsecrets?\b|\beaster ?eggs?\b|\bhidden\b|\bachievements? unlocked\b/,
    reply: () => ({ beats: [{ text: 'twelve of them. here is what you have. the rest, you earn.', expr: 'smirk' }], action: 'secrets' }),
  },
  {
    topic: 'joke',
    re: /\bjoke|\bfunny\b|\bmake me laugh\b|\bpun\b|\bfortune\b/,
    reply: (c) => ({ beats: jokeBeats(c.deck) }),
  },
  {
    topic: 'how',
    re: /\bhow (did|do|does|could) (you|u) know\b|\btrack(ing|ed)?\b|\bprivacy\b|\bspy(ing)?\b|\bfingerprint/,
    reply: () => ({
      beats: [{ text: 'your browser told me. it tells every site. i just say it out loud. nothing left this page.', expr: 'sus', pose: 'lean' }],
      link: { href: '/how-did-i-know', label: 'every line, the API behind it, and how to block it' },
    }),
  },
  {
    topic: 'who',
    re: /\bwho (are|r) (you|u)\b|\bwhat are you\b|\byour name\b|\bwho s vesper\b|\bwho is vesper\b|^vesper$|^v3sper$/,
    reply: () => ({
      beats: [
        { text: "i'm vesper. a soul trapped in this portfolio,", expr: 'angry' },
        { text: 'bound to guide travellers through his work. hobbies: lanterns, scythes, reading your browser out loud.', expr: 'smirk' },
      ],
    }),
  },
  {
    topic: 'real',
    re: /\bare (you|u) (real|alive|human|ai|a bot|an ai)\b/,
    reply: () => ({ beats: [{ text: 'realer than your screen time.', expr: 'laugh' }] }),
  },
  {
    topic: 'password',
    re: /\bpassword|\bpasswd\b|\bcredentials?\b/,
    reply: () => ({ beats: [{ text: 'never share that. not with anyone. especially not me.', expr: 'angry', pose: 'block' }] }),
  },
  {
    topic: 'thanos',
    re: /\bthanos\b|\bsnap\b/,
    reply: () => ({ beats: [{ text: "i've been expecting you.", expr: 'angry', eyes: 'flash' }], secret: 'thanos' }),
  },
  {
    topic: 'resume',
    re: /\bresume\b|\bcv\b|\bresum\b/,
    reply: () => ({ beats: [{ text: 'one page. his whole story. worth the click.', expr: 'surprised' }], target: 'resume' }),
  },
  {
    topic: 'skills',
    re: /\bskills?\b|\btools?\b|\btech ?stack\b|\bwazuh\b|\bsiem\b|\bburp\b|\bmetasploit\b|\bkali\b|\bnmap\b|\bterraform\b|\bkubernetes\b|\bdocker\b|\breact\b|\bfull[- ]?stack\b|\boffensive\b|\bdefensive\b/,
    reply: () => ({ beats: [{ text: 'offence, defence, gcp cloud and code. four quadrants. follow me.', expr: 'mischief' }], target: 'skills' }),
  },
  {
    topic: 'certs',
    re: /\bcerts?\b|\bcertif|\bsecurity\+|\bsecurity plus\b|\bcomptia\b|\bace\b|\bgoogle cloud\b|\bcredly\b|\bgcp\b/,
    reply: () => ({ beats: [{ text: 'security+ and google cloud ace, plus nine more. follow me.', expr: 'idle' }], target: 'certs' }),
  },
  {
    topic: 'thm',
    re: /\btryhackme\b|\bthm\b|\bctf\b|\bstreak\b|\brank(ing)?\b|\bbadges?\b|\btop 1\b/,
    reply: () => ({ beats: [{ text: 'top 1% worldwide. 37 badges. follow me.', expr: 'smirk' }], target: 'thm' }),
  },
  {
    topic: 'experience',
    re: /\bexperience\b|\bintern(ship)?\b|\bjobs?\b|\bworked\b|\bclub\b/,
    reply: () => ({ beats: [{ text: 'a security internship and a club he actually shows up for. follow me.', expr: 'idle' }], target: 'experience' }),
  },
  {
    topic: 'education',
    re: /\beducation\b|\bcollege\b|\buniversity\b|\bdegree\b|\bc?gpa\b|\bsrm\b|\bstud(y|ies|ying)\b|\bgraduat/,
    reply: () => ({ beats: [{ text: 'b.tech cse at srm. 9.32. graduating 2027. follow me.', expr: 'smirk' }], target: 'education' }),
  },
  {
    // Phase 7: the tomb reads the paper itself (tomb.ts); elsewhere (live terminal) he points you there
    topic: 'news',
    re: /\bnews\b|\bheadlines?\b|\bnewspaper\b/,
    reply: () => ({ beats: [{ text: "i keep today's paper in the tomb. open it and ask for the news. i'll read it to you.", expr: 'smirk' }] }),
  },
  {
    topic: 'offduty',
    re: /\bhobb(y|ies)\b|\bcricket\b|\bfootball\b|\bguitar\b|\bbowl(er|ing)?\b|\bsports?\b|\bfree time\b|\bfun\b/,
    reply: () => ({ beats: [{ text: 'fast bowler, defender, guitarist. he has a life. unlike me.', expr: 'laugh' }], target: 'offduty' }),
  },
  {
    topic: 'work',
    re: /\bprojects?\b|\bwork\b|\bcase|\bportfolio\b|\bbuilt\b|\bbuild\b|\bvantage\b|\bargus\b|\btrustvox\b|\bsoc\b/,
    reply: () => ({ beats: [{ text: 'three case files. vantage is my favourite. follow me.', expr: 'idle' }], target: 'work' }),
  },
  {
    topic: 'contact',
    re: /\bcontact\b|\be ?mail\b|\breach\b|\blinkedin\b|\bgithub\b|\bphone\b|\bmessage\b|\btalk to\b|\bget in touch\b|\bsay hi\b/,
    reply: () => ({ beats: [{ text: 'email, linkedin, github. pick one. he actually replies.', expr: 'idle' }], target: 'contact' }),
  },
  {
    topic: 'about',
    re: /\babout\b|\bwho is (he|him|aatheswaran)\b|\bwho s (he|aatheswaran)\b|\baatheswaran\b|\bhim\b|\bhe\b/,
    // site.intro is in his own voice ("I work…"); Vesper talks about him
    reply: () => ({ beats: [{ text: ABOUT, expr: 'smirk' }], facts: aboutFacts() }),
  },
  // greetings and goodbyes last, so "hi, show me projects" still goes to projects
  // (Phase 4's approved lines, moved below the topics in Phase 7)
  {
    topic: 'hello',
    re: /^(hi|hii+|hey|hello|helo|yo|sup|hola|vanakkam|namaste|good (morning|evening|afternoon))\b/,
    reply: (c) => ({ beats: [{ text: c.name ? `hello, ${c.name}.` : 'hello, traveller.', expr: 'smirk' }] }),
  },
  {
    topic: 'thanks',
    re: /^(thanks|thank you|thank u|thx|ty|cheers)\b/,
    reply: () => ({ beats: [{ text: "don't thank me. thank the scythe.", expr: 'smirk' }] }),
  },
  { topic: 'lol', re: /^(lol|lmao|rofl|haha+|hehe+|xd)$/, reply: () => ({ beats: [{ text: 'finally, someone laughs at my jokes.', expr: 'laugh' }] }) },
  { topic: 'bye', re: /^(bye|goodbye|see ya|see you|cya|later|gn|good night)\b/, reply: () => ({ beats: [{ text: "leaving? i'll be here. i'm always here.", expr: 'sus' }] }) },
  {
    topic: 'help',
    re: /^(help|\?|menu|options)$|\bwhat can (you|i)\b/,
    reply: () => ({ beats: [{ text: 'ask about his work, certs, résumé or contact. or ask for a joke. i know 26.', expr: 'smirk' }] }),
  },
];

export function ask(raw: string, ctx: AskContext): Reply {
  const q = normalize(raw);
  if (q) {
    for (const r of RULES) {
      if (r.re.test(q)) return { topic: r.topic, known: true, ...r.reply(ctx) };
    }
  }
  return { topic: 'unknown', known: false, beats: [UNKNOWNS[(ctx.misses ?? 0) % UNKNOWNS.length]!] };
}
