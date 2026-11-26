/**
 * Vesper's jokes (DECISIONS §10, owner approved 2026-11-27). Setup and punchline are split so he can pause
 * between them: setup `sus` → beat `surprised` → punchline `laugh` (or `smirk` for the dry security ones).
 */
import type { Expr } from '../roasts';

export interface Joke {
  setup: string;
  punch: string;
  /** Dry delivery: smirk instead of laugh. */
  dry?: boolean;
  /** Expression on the punchline when it isn't the default. */
  punchExpr?: Expr;
}

export const JOKES: readonly Joke[] = [
  // skeleton / ghost
  { setup: "why don't skeletons fight each other?", punch: "they don't have the guts." },
  { setup: "why can't skeletons play church music?", punch: 'no organs.' },
  { setup: 'how does a ghost lock his house?', punch: 'dead bolts.' },
  { setup: 'why are skeletons so calm?', punch: 'nothing gets under their skin.' },
  { setup: 'why do skeletons hate winter?', punch: 'the wind goes right through them.' },
  { setup: "what's a skeleton's least favourite room?", punch: 'the living room.' },
  { setup: "i've been dead 600 years", punch: "and i still haven't finished reading the terms and conditions." },
  { setup: 'i tried haunting a server room once.', punch: 'too cold. even for me.' },
  // security
  { setup: 'the s in iot', punch: 'stands for security.', dry: true },
  {
    setup: 'the best way to secure a computer: unplug it, bury it, put a tombstone on it.',
    punch: 'ask me how i know.',
    dry: true,
  },
  { setup: 'a pentester walks into a bar.', punch: "then into the kitchen, the back office and the manager's email.", dry: true },
  { setup: "i'd tell you a 2fa joke,", punch: "but you'd have to confirm it on another device.", dry: true },
  { setup: "it's not dns. there's no way it's dns.", punch: '…it was dns.', dry: true },
  {
    setup: "the most haunted place on the internet isn't the dark web.",
    punch: "it's a forgotten s3 bucket set to public.",
    dry: true,
  },
  { setup: 'i told a chmod 777 joke.', punch: 'everyone got it.', dry: true },
  { setup: 'i asked the security team for a joke.', punch: "they said it's need-to-know.", dry: true },
  {
    setup: "phishing doesn't work on me. i have no fingers to click with.",
    punch: '…wait. i do. forget i said that.',
    punchExpr: 'surprised',
  },
  {
    setup: 'my favourite security framework is the one where nobody reuses passwords.',
    punch: "it's fiction.",
    dry: true,
  },
  // dev / networking
  { setup: "i'd tell you a udp joke,", punch: "but i don't care if you get it." },
  { setup: "i'd tell you a tcp joke,", punch: "but i'd keep repeating it until you acknowledged it." },
  { setup: 'i had an ipv4 joke,', punch: "but they're all taken." },
  { setup: 'a sql query walks into a bar, goes up to two tables and asks,', punch: '"mind if i join you?"' },
  { setup: 'why do programmers prefer dark mode?', punch: 'light attracts bugs.' },
  { setup: 'why did the developer go broke?', punch: 'he used up all his cache.' },
  { setup: 'there are 10 kinds of people:', punch: "those who understand binary and those who don't." },
  { setup: 'how many programmers does it take to change a light bulb?', punch: "none. that's a hardware problem." },
];

export const OUT_OF_JOKES = "i'm out. even the dead have limits.";

/** Hands out every joke once in a random order, then says so and reshuffles. */
export class JokeDeck {
  private order: number[] = [];
  private i = 0;

  constructor(
    private jokes: readonly Joke[] = JOKES,
    private random: () => number = Math.random,
  ) {
    this.shuffle();
  }

  private shuffle(): void {
    this.order = this.jokes.map((_, i) => i);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j]!, this.order[i]!];
    }
    this.i = 0;
  }

  /** The next joke, or `null` once the deck is used up (the next call starts a fresh deck). */
  next(): Joke | null {
    if (this.i >= this.order.length) {
      this.shuffle();
      return null;
    }
    return this.jokes[this.order[this.i++]!]!;
  }
}
