/**
 * One place for facts about Aatheswaran, links and copy.
 * Components read from here so nothing is duplicated across pages.
 */

export const site = {
  name: 'Aatheswaran S.',
  shortName: 'Aatheswaran',
  /** Homepage <title> + meta description: what Google shows for "Aatheswaran" (Phase 5 SEO). */
  title: 'Aatheswaran S. — Blue-team & cloud security, SRM CSE',
  description:
    'Aatheswaran S., final-year CSE student at SRM: blue-team detection and cloud security. CompTIA Security+, Google Cloud ACE, TryHackMe top 1%. Open to work.',
  intro:
    'Final-year CSE at SRM. I work on the defensive side of security: detection, cloud, and the tools between them.',
  jobTitle: 'Security Analyst (blue team, cloud)',
  location: 'Chennai, India',
  university: 'SRM Institute of Science and Technology, Ramapuram',
  email: 'aatheswaransanjayan07@gmail.com',
  resume: '/resume.pdf',
  /** Drop a photo at src/assets/portrait.(jpg|png|webp) and it replaces the monogram automatically. */
  monogram: 'AS',
  status: 'open to work',
  certifications: ['CompTIA Security+', 'Google Cloud ACE'],
  signoff: 'May The Skills Be With You',
} as const;

/**
 * Search + security metadata (Phase 5). The domain itself lives in one place: `site` in astro.config.mjs.
 * Everything that needs an absolute URL (canonical, sitemap, robots.txt, OG image, security.txt) derives from it.
 */
export const seo = {
  /** Other ways people search for him (Person JSON-LD `alternateName`). */
  alternateNames: ['Aatheswaran', 'Aatheswaran S', 'Aatheswaran Sanjayan'],
  /** Profiles that go into the Person JSON-LD `sameAs` for search engines only (not shown in the footer). */
  // ORCID (https://orcid.org/0009-0001-3025-2263) is held back until the owner confirms it is theirs (2026-11-28).
  moreProfiles: [] as string[],
  /**
   * Google Search Console "HTML tag" verification: paste only the content="…" value here, e.g. 'AbC123…'.
   * Empty = no tag rendered. (A DNS TXT record on the domain works too and needs no code at all.)
   */
  googleSiteVerification: 'mqCjdnhp51cdbar-v8-93Ae1n6n2BFHoiHg1om8FbAg',
  knowsAbout: [
    'Blue team',
    'Security operations (SOC)',
    'Threat detection',
    'Detection engineering',
    'Incident response',
    'SIEM',
    'Wazuh',
    'Suricata',
    'Sysmon',
    'MITRE ATT&CK',
    'Cloud security',
    'Google Cloud',
    'Identity and access management',
    'Web application security',
    'Linux',
    'Python',
  ],
} as const;

/** /.well-known/security.txt (RFC 9116). Renew `expires` before it passes (the build warns 60 days ahead). */
export const securityTxt = {
  expires: '2027-11-27T00:00:00.000Z',
  preferredLanguages: 'en',
} as const;

/**
 * Feature switches. Writeups are off on purpose (owner, Phase 5): no nav link, no homepage section, no route,
 * no sitemap entry, no Ctrl+K entry, even if a post exists. Set to true once the first writeup is ready;
 * it then auto-enables only when src/content/writeups has a non-draft post (brief §8).
 */
export const features = {
  writeups: false,
} as const;

export type Social = {
  label: string;
  href: string;
  icon: string;
  handle: string;
};

export const socials: Social[] = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aatheswaran', icon: 'linkedin', handle: 'in/aatheswaran' },
  { label: 'GitHub', href: 'https://github.com/aatheswaran-s', icon: 'simple-icons:github', handle: 'aatheswaran-s' },
  { label: 'TryHackMe', href: 'https://tryhackme.com/p/Aatheswaran.S', icon: 'simple-icons:tryhackme', handle: 'Aatheswaran.S' },
  { label: 'Credly', href: 'https://www.credly.com/users/aatheswaran-sanjayan', icon: 'simple-icons:credly', handle: 'aatheswaran-sanjayan' },
];

export const experience = [
  {
    role: 'Security Analyst Intern',
    /** Shown on the git-log graph next to the dot. */
    tag: 'internship',
    org: 'Aptitude Guru Hem',
    period: 'Apr – May 2026',
    summary:
      'Manually assessed a live LMS web app and its APIs: six validated vulnerabilities across access control, API design, data exposure and token handling, each reported with severity, CWE mapping and fixes.',
  },
  {
    role: 'Cybersecurity Member',
    tag: 'club',
    org: 'CodeKrafters, SRM Ramapuram',
    period: 'Jul 2024 – now',
    summary: 'Runs hands-on sessions for club members and mentors juniors on security tooling, CTF workflows and fundamentals.',
  },
];

/** From the résumé (same shape as `experience`, rendered by the same rows). */
export const education = [
  {
    role: 'B.Tech, Computer Science and Engineering',
    tag: 'degree',
    org: 'SRMIST Ramapuram',
    period: '2023 – 2027',
    summary: 'CGPA 9.32 / 10. Final year, graduating mid-2027.',
  },
  {
    // From the owner's LinkedIn (pasted 2026-11-27). 10th left out on purpose.
    role: 'Class 12 (+2), Computer Science',
    tag: 'school',
    org: 'Edustar International School',
    period: 'Feb 2023',
    summary: 'Grade 74%. Cricket, football and guitar on the side.',
  },
];

/** Off the clock. Shown near the bottom of the homepage, after education. */
export const hobbies = [
  { figure: 'Cricket', label: 'Fast bowler', detail: 'divisions cricket' },
  { figure: 'Football', label: 'Defender · #4', detail: 'big CR7 fan. siuuu.' },
  { figure: 'Guitar', label: 'Plays for fun', detail: '' },
];

/** From the résumé. The homepage achievements row (Phase 2) renders these. */
export const achievements = [
  { figure: 'Top 1%', label: 'TryHackMe worldwide', detail: '295-day best streak' },
  { figure: 'IEEE', label: 'Paper accepted at ICRETM', detail: 'To be published Feb 2027' },
  { figure: '9.32', label: 'CGPA', detail: 'B.Tech CSE, SRMIST' },
  { figure: '7th', label: 'ShellSmash CTF', detail: '7th place finish' },
  { figure: 'Most liked', label: 'Defy 2025 hackathon', detail: 'Devfolio community vote' },
];
