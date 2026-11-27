/**
 * "Did you know?" (Phase 7, docs/PHASE-7.md §9): Vesper's spare-time facts. Shown one at a time in the
 * `$ fortune --cyber` section, and said by Vesper while he lurks once the visitor has read the whole page.
 *
 * Accuracy rule: well-documented events only, no rumours. Each fact carries a source the visitor can check.
 * Owner approves the list. Recent (2025–2026) events: only after checking current sources.
 * Text goes in with textContent.
 */

export interface Fact {
  id: string;
  year: number;
  /** Cyber incidents come first; notable tech moments after. */
  kind: 'incident' | 'tech';
  text: string;
  source: string;
}

const W = 'https://en.wikipedia.org/wiki/';

export const FACTS: readonly Fact[] = [
  { id: 'wannacry', year: 2017, kind: 'incident', text: 'wannacry checked whether one odd web domain existed before it spread. marcus hutchins registered that domain, and that version stopped. a kill switch nobody was meant to find.', source: `${W}WannaCry_ransomware_attack` },
  { id: 'xz', year: 2024, kind: 'incident', text: 'a backdoor was hiding in xz utils (CVE-2024-3094). andres freund caught it because ssh logins got about half a second slower. he was benchmarking something else.', source: `${W}XZ_Utils_backdoor` },
  { id: 'crowdstrike', year: 2024, kind: 'incident', text: 'on 19 july 2024 a faulty crowdstrike update crashed about 8.5 million windows machines. not an attack. one bad file.', source: `${W}2024_CrowdStrike-related_IT_outages` },
  { id: 'log4shell', year: 2021, kind: 'incident', text: 'log4shell (CVE-2021-44228) let attackers run code just by getting a server to log one line of text. CVSS 10.0, the maximum.', source: `${W}Log4Shell` },
  { id: 'equifax', year: 2017, kind: 'incident', text: 'equifax exposed data on about 147 million people in 2017 through an apache struts flaw. the patch had been out for two months.', source: `${W}2017_Equifax_data_breach` },
  { id: 'mirai', year: 2016, kind: 'incident', text: "mirai built a botnet out of cameras and routers still on their default passwords, then knocked dyn's DNS offline in october 2016. twitter, netflix and reddit went down with it for many people.", source: `${W}Mirai_(malware)` },
  { id: 'stuxnet', year: 2010, kind: 'incident', text: 'stuxnet, found in 2010, sabotaged iranian uranium centrifuges by spinning them wrong while showing the operators normal readings.', source: `${W}Stuxnet` },
  { id: 'colonial', year: 2021, kind: 'incident', text: 'ransomware shut down colonial pipeline in may 2021. the us justice department later clawed back about $2.3 million of the bitcoin ransom.', source: `${W}Colonial_Pipeline_ransomware_attack` },
  { id: 'notpetya', year: 2017, kind: 'incident', text: 'notpetya spread through a ukrainian accounting software update in 2017. maersk rebuilt its network from one domain controller in ghana that survived because of a power cut.', source: `${W}2017_cyberattacks_on_Ukraine` },
  { id: 'solarwinds', year: 2020, kind: 'incident', text: 'in 2020 attackers hid a backdoor inside a solarwinds orion update. about 18,000 customers installed it. signed, trusted, poisoned.', source: `${W}2020_United_States_federal_government_data_breach` },
  { id: 'heartbleed', year: 2014, kind: 'incident', text: "heartbleed (2014): a missing length check in openssl let anyone read up to 64 KB of a server's memory per request. passwords included.", source: `${W}Heartbleed` },
  { id: 'target', year: 2013, kind: 'incident', text: 'the 2013 target breach started with network credentials stolen from a heating and air-conditioning contractor. about 40 million cards later…', source: `${W}2013_Target_data_breach` },
  { id: 'moveit', year: 2023, kind: 'incident', text: 'in 2023 the cl0p gang used one zero-day in MOVEit Transfer (CVE-2023-34362) to steal files from thousands of organisations.', source: `${W}2023_MOVEit_data_breach` },
  // 2025, checked against current sources on 2026-11-27 (FBI, AWS, CISA/MITRE, The Hacker News, The Register)
  { id: 'bybit', year: 2025, kind: 'incident', text: 'in february 2025 hackers drained about $1.5 billion in ether from the bybit exchange, the biggest crypto theft on record. the fbi pinned it on north korea.', source: 'https://www.ic3.gov/psa/2025/psa250226' },
  { id: 'npm2025', year: 2025, kind: 'incident', text: 'september 2025: an npm maintainer fell for a phishing email from npmjs.help, a lookalike of npmjs.com. attackers pushed crypto-stealing code into chalk and debug, downloaded billions of times a week. spot the phish, people.', source: 'https://thehackernews.com/2025/09/20-popular-npm-packages-with-2-billion.html' },
  { id: 'cve2025', year: 2025, kind: 'incident', text: "april 2025: the CVE program, the numbering behind every CVE-2025-something, came within hours of losing its funding. CISA extended MITRE's contract at the last minute.", source: 'https://www.theregister.com/2025/04/16/cve_program_funding_save/' },
  { id: 'jlr', year: 2025, kind: 'incident', text: "a cyberattack on 31 august 2025 stopped jaguar land rover's factories for more than five weeks. estimates put the cost around £50 million a week.", source: `${W}Jaguar_Land_Rover_cyberattack` },
  { id: 'iloveyou', year: 2000, kind: 'incident', text: 'ILOVEYOU (2000) arrived as LOVE-LETTER-FOR-YOU.TXT.vbs. windows hid the .vbs, so it looked like a harmless text file.', source: `${W}ILOVEYOU` },
  { id: 'codered', year: 2001, kind: 'incident', text: 'the code red worm (2001) was named after the mountain dew flavour the researchers were drinking while they took it apart.', source: `${W}Code_Red_(computer_worm)` },
  { id: 'morris', year: 1988, kind: 'incident', text: 'the morris worm (1988) was meant to size up the internet. a bug made it copy itself far too often and it jammed thousands of machines. its author was the first person convicted under the us computer fraud and abuse act.', source: `${W}Morris_worm` },
  { id: 'brain', year: 1986, kind: 'incident', text: 'brain (1986), one of the first PC viruses, was written by two brothers in lahore. it carried their names, address and phone number.', source: `${W}Brain_(computer_virus)` },
  { id: 'creeper', year: 1971, kind: 'incident', text: "creeper (1971) hopped between computers printing \"i'm the creeper: catch me if you can.\" the program written to delete it was called reaper. i approve.", source: `${W}Creeper_and_Reaper` },
  { id: 'aws2025', year: 2025, kind: 'tech', text: "20 october 2025: a race condition in aws's own automation left DynamoDB's us-east-1 address with an empty DNS record. a big slice of the internet fell over for hours.", source: 'https://aws.amazon.com/message/101925/' },
  { id: 'win10', year: 2025, kind: 'tech', text: '14 october 2025: microsoft ended support for windows 10. security updates now only come through the extended security updates program.', source: 'https://www.microsoft.com/en-us/windows/end-of-support' },
  { id: 'spam', year: 1978, kind: 'tech', text: 'the first spam email went out on ARPANET in 1978: gary thuerk advertised DEC computers to about 400 people. they complained. it worked anyway.', source: `${W}Gary_Thuerk` },
  { id: 'moth', year: 1947, kind: 'tech', text: "9 september 1947: harvard mark II operators taped a moth into the logbook, 'first actual case of bug being found.' the word was older. the moth made it famous.", source: `${W}Software_bug` },
  { id: 'nvidia', year: 1993, kind: 'tech', text: "nvidia was founded in 1993 by jensen huang, chris malachowsky and curtis priem. they planned it at a denny's.", source: `${W}Nvidia` },
  { id: 'linux', year: 1991, kind: 'tech', text: "25 august 1991, linus torvalds: \"just a hobby, won't be big and professional like gnu.\" it runs most of the internet's servers now.", source: `${W}History_of_Linux` },
  { id: 'coffee', year: 1991, kind: 'tech', text: 'the first webcam (cambridge, 1991) watched a coffee pot, so people upstairs knew if it was empty before walking down.', source: `${W}Trojan_Room_coffee_pot` },
  { id: 'firstsite', year: 1991, kind: 'tech', text: 'the first website (1991, info.cern.ch) explained what the web was. cern put it back online, so you can still read it.', source: `${W}History_of_the_World_Wide_Web` },
];

/** Incidents first (shuffled), then tech moments (shuffled). */
export function factDeck(random: () => number = Math.random): Fact[] {
  const shuffle = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };
  return [...shuffle(FACTS.filter((f) => f.kind === 'incident')), ...shuffle(FACTS.filter((f) => f.kind === 'tech'))];
}

/** The next fact not yet seen this visit, or null once he's said them all (no repeats in a visit). */
export function nextFact(seen: ReadonlySet<string>, random: () => number = Math.random): Fact | null {
  return factDeck(random).find((f) => !seen.has(f.id)) ?? null;
}

/** Facts shown or said this visit (sessionStorage, ids only: animation state, nothing about the visitor). */
export const FACTS_KEY = 'aat_facts';

export function readSeen(store: Pick<Storage, 'getItem'> | null): Set<string> {
  try {
    const ids = JSON.parse(store?.getItem(FACTS_KEY) ?? '[]') as unknown;
    return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string' && FACTS.some((f) => f.id === x)) : []);
  } catch {
    return new Set();
  }
}

export function markSeen(store: Pick<Storage, 'getItem' | 'setItem'> | null, id: string): void {
  try {
    const s = readSeen(store);
    s.add(id);
    store?.setItem(FACTS_KEY, JSON.stringify([...s]));
  } catch {
    /* fine: he might repeat himself */
  }
}
