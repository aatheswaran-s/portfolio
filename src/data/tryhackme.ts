/**
 * TryHackMe snapshot, read from the owner's saved profile page on 2026-11-27
 * (src/assets/badges/thm/). TryHackMe blocks automated fetches, so this is refreshed by hand:
 * save the profile page again and ask Claude to "refresh THM". Never fetched by visitors' browsers.
 */
export type BadgeRarity = 'common' | 'rare' | 'epic';

export interface ThmBadge {
  name: string;
  description: string;
  category: string;
  rarity: BadgeRarity;
  /** Share of TryHackMe users holding it, e.g. "0.3%". */
  share: string;
  /** File in src/assets/badges/tryhackme/ */
  image: string;
  /** Shown in the main grid; the rest sit under "all 37 badges". Owner can change the picks. */
  featured: boolean;
}

export const tryhackme = {
  username: 'Aatheswaran.S',
  profile: 'https://tryhackme.com/p/Aatheswaran.S',
  snapshot: '2026-11-27',
  memberSince: 'Apr 2024',
  ranking: 'Top 1%',
  league: 'Diamond',
  longestStreak: 295,
  eventsLastYear: 1524,
  badgesEarned: 37,
  capabilityScore: 55,
  paths: ['Pre Security', 'Cyber Security 101', 'Pre Security (Legacy)'],
  topTools: ['Wireshark', 'Burp Suite', 'Nmap', 'John the Ripper', 'Linux', 'Windows', 'Web', 'MacOs'],
  /**
   * 2026 activity, one digit per day from 1 Jan to 31 Dec (0 = none … 4 = most), same order as the
   * profile's calendar. Days after the snapshot date are 0.
   */
  activityYear: 2026,
  activity:
    '044444404404444434444344043444444444444444444404044440444444444044444041444444404444440444444444040044404444344443044044' +
    '444440343433043404044444040444430444144444043040430440434340402000000000000000000000000000000000000000000000000000000000' +
    '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
} as const;

/** All 37 earned badges, in TryHackMe's own order (category, then rarity). */
export const thmBadges: ThmBadge[] = [
  {name: "30 Day Streak",  description: "Hacking for 30 days solid",  category: "Milestones",  rarity: "common",  share: "10.4%",  image: "30-day-streak.png",  featured: false},
  {name: "7 Day Streak",  description: "Achieving a 7 day hacking streak",  category: "Milestones",  rarity: "common",  share: "20.9%",  image: "7-day-streak.png",  featured: false},
  {name: "3 Day Streak",  description: "Achieving a 3 day hacking streak",  category: "Milestones",  rarity: "common",  share: "33.9%",  image: "3-day-streak.png",  featured: false},
  {name: "Sapphire League",  description: "Sapphire League 1st place",  category: "Milestones",  rarity: "rare",  share: "1%",  image: "sapphire-league.png",  featured: true},
  {name: "Gold League",  description: "Gold League 1st place",  category: "Milestones",  rarity: "rare",  share: "2%",  image: "gold-league.png",  featured: false},
  {name: "180 Day Streak",  description: "Hacking for 180 days in a row",  category: "Milestones",  rarity: "rare",  share: "3.2%",  image: "180-day-streak.png",  featured: true},
  {name: "90 Day Streak",  description: "Hacking for 90 days in a row",  category: "Milestones",  rarity: "rare",  share: "5.4%",  image: "90-day-streak.png",  featured: false},
  {name: "Diamond League",  description: "Diamond League 1st place",  category: "Milestones",  rarity: "epic",  share: "0.3%",  image: "diamond-league.png",  featured: true},
  {name: "Terminated!",  description: "Intro to IaC cleared! The resistance is saved!",  category: "Blue team",  rarity: "rare",  share: "1%",  image: "terminated.png",  featured: false},
  {name: "Network and System Security",  description: "Finished the Auditing and Monitoring room!",  category: "Blue team",  rarity: "rare",  share: "1.3%",  image: "network-and-system-security.png",  featured: false},
  {name: "Skilled Navigator",  description: "Finishing the Eviction challenge!",  category: "Blue team",  rarity: "rare",  share: "4.7%",  image: "skilled-navigator.png",  featured: false},
  {name: "Shield Apprentice",  description: "Completing the FlareVM room",  category: "Blue team",  rarity: "rare",  share: "4.9%",  image: "shield-apprentice.png",  featured: false},
  {name: "Mac Sleuth",  description: "Showcased Mac sleuthing ability",  category: "Blue team",  rarity: "epic",  share: "0.2%",  image: "mac-sleuth.png",  featured: true},
  {name: "Linux Sleuth",  description: "Showcased Linux sleuthing ability",  category: "Blue team",  rarity: "epic",  share: "0.4%",  image: "linux-sleuth.png",  featured: true},
  {name: "Intruder Alert",  description: "Completed the Sighunt challenge!",  category: "Blue team",  rarity: "epic",  share: "0.6%",  image: "intruder-alert.png",  featured: true},
  {name: "Diplodocker",  description: "Finishing the Container Vulnerability Room!",  category: "Blue team",  rarity: "epic",  share: "0.7%",  image: "diplodocker.png",  featured: true},
  {name: "Pentester Tools",  description: "Completing the Pentesting Tools series",  category: "Red team",  rarity: "rare",  share: "1%",  image: "pentester-tools.png",  featured: true},
  {name: "Burp'ed",  description: "Completing the Burp Suite module",  category: "Red team",  rarity: "rare",  share: "4.4%",  image: "burp-ed.png",  featured: false},
  {name: "Intro to Web Hacking",  description: "Completing the 'Introduction to Web Hacking' module",  category: "Red team",  rarity: "rare",  share: "4.5%",  image: "intro-to-web-hacking.png",  featured: false},
  {name: "Pentesting Principles",  description: "Completing the 'Introduction to Pentesting' module",  category: "Red team",  rarity: "rare",  share: "6.4%",  image: "pentesting-principles.png",  featured: false},
  {name: "OWASP Top 10",  description: "Understanding every OWASP vulnerability",  category: "Red team",  rarity: "rare",  share: "8%",  image: "owasp-top-10.png",  featured: false},
  {name: "Metasploitable",  description: "Contains the knowledge to use Metasploit",  category: "Red team",  rarity: "rare",  share: "8%",  image: "metasploitable.png",  featured: true},
  {name: "Blue",  description: "Hacking into Windows via EternalBlue",  category: "Red team",  rarity: "rare",  share: "9.6%",  image: "blue.png",  featured: true},
  {name: "Networking Nerd",  description: "Completing the 'Network Fundamentals' module",  category: "Foundations",  rarity: "common",  share: "14.4%",  image: "networking-nerd.png",  featured: false},
  {name: "World Wide Web",  description: "Completing the 'How The Web Works' module",  category: "Foundations",  rarity: "common",  share: "15.4%",  image: "world-wide-web.png",  featured: false},
  {name: "Webbed",  description: "Understands how the world wide web works",  category: "Foundations",  rarity: "common",  share: "19.2%",  image: "webbed.png",  featured: false},
  {name: "cat linux.txt",  description: "Being competent in Linux",  category: "Foundations",  rarity: "common",  share: "20.1%",  image: "cat-linux-txt.png",  featured: false},
  {name: "Security Awareness",  description: "Completing the cyber security awareness module",  category: "Foundations",  rarity: "rare",  share: "3.3%",  image: "security-awareness.png",  featured: false},
  {name: "Sword Apprentice",  description: "Completing the SQLMap room",  category: "Foundations",  rarity: "rare",  share: "5.8%",  image: "sword-apprentice.png",  featured: false},
  {name: "Cyber Ready",  description: "Understanding impact of training on teams",  category: "Foundations",  rarity: "rare",  share: "6.8%",  image: "cyber-ready.png",  featured: false},
  {name: "Advent of Cyber 2024",  description: "Completing Advent of Cyber 2024!",  category: "Events and more",  rarity: "rare",  share: "1.2%",  image: "advent-of-cyber-2024.png",  featured: true},
  {name: "Calculated Risk",  description: "Completed the Risk Management room! ",  category: "Events and more",  rarity: "rare",  share: "1.8%",  image: "calculated-risk.png",  featured: false},
  {name: "Advent of Cyber 2025",  description: "Completing Advent of Cyber 2025!",  category: "Events and more",  rarity: "rare",  share: "2.6%",  image: "advent-of-cyber-2025.png",  featured: false},
  {name: "Raffle Royalty",  description: "Participating in Hack2Win 2025!",  category: "Events and more",  rarity: "rare",  share: "3.1%",  image: "raffle-royalty.png",  featured: false},
  {name: "OhSINT",  description: "Completing the OhSINT room",  category: "Events and more",  rarity: "rare",  share: "4.7%",  image: "ohsint.png",  featured: false},
  {name: "Introduction to Security Engineering",  description: "Completed the Security Engineer Intro room!",  category: "Events and more",  rarity: "rare",  share: "4.8%",  image: "introduction-to-security-engineering.svg",  featured: false},
  {name: "Advent of Cyber 2023",  description: "Completed the Advent of Cyber 2023! ",  category: "Events and more",  rarity: "epic",  share: "0.9%",  image: "advent-of-cyber-2023.png",  featured: true},
];

/**
 * Featured badges, in display order (owner, Phase 4): hardest to earn first, or kept for how good the
 * art looks. Easy single-room badges (Terminated!, Shield Apprentice, OWASP Top 10…) stay in "all badges".
 */
export const featuredOrder: string[] = [
  'Diamond League', // won a week in the top league; 0.3% of users
  '180 Day Streak', // six months without missing a day
  'Mac Sleuth', // macOS forensics challenge; 0.2% of users
  'Linux Sleuth', // Linux forensics challenge; 0.4%
  'Intruder Alert', // Sighunt: writing Sigma detections (blue team core); 0.6%
  'Diplodocker', // container vulnerability room; 0.7%, and the art is great
  'Sapphire League', // another league win, one tier below Diamond; 1%
  'Advent of Cyber 2023', // all 24 days of the event; 0.9%
  'Pentester Tools', // a whole series, not one room; 1%
  'Advent of Cyber 2024', // all 24 days again; 1.2%, best-looking event badge
  'Blue', // EternalBlue, the classic; here for the art
  'Metasploitable', // Metasploit module; here for the art
];

/**
 * Advent of Cyber (Phase 7, owner): all 24 challenges, three years running. From the TryHackMe certificates
 * (E:\aatheswaran\certificates). Images in src/assets/certs/ (all three; 2023 added by the owner as a JPG).
 * If an image is ever missing, that card shows the details as text instead.
 */
export interface AdventYear {
  year: number;
  issued: string;
  id: string;
  image: string;
}

export const adventOfCyber: AdventYear[] = [
  { year: 2023, issued: '2026-01-09', id: 'THM-TACWIK5BRE', image: 'aoc-2023.jpg' },
  { year: 2024, issued: '2024-12-28', id: 'THM-RN5Y6P69NU', image: 'aoc-2024.jpg' },
  { year: 2025, issued: '2025-12-31', id: 'THM-GYKOO8OG3R', image: 'aoc-2025.jpg' },
];

