/**
 * One place for facts about Aatheswaran, links and copy.
 * Components read from here so nothing is duplicated across pages.
 */

export const site = {
  name: 'Aatheswaran S.',
  shortName: 'Aatheswaran',
  title: 'Aatheswaran S. — Blue-team & cloud security',
  description:
    'Final-year CSE student at SRM working on the defensive side of security: detection, cloud, and the tools between them.',
  intro:
    'Final-year CSE at SRM. I work on the defensive side of security: detection, cloud, and the tools between them.',
  jobTitle: 'Security Analyst (blue team, cloud)',
  location: 'Chennai, India',
  university: 'SRM Institute of Science and Technology, Ramapuram',
  email: 'aatheswaransanjayan07@gmail.com',
  resume: '/resume.pdf',
  /** Drop a photo at src/assets/portrait.(jpg|png|webp) and it replaces the monogram automatically. */
  monogram: 'AS',
  status: 'open to work, mid-2027',
  certifications: ['CompTIA Security+', 'Google Cloud ACE'],
  signoff: 'May The Skills Be With You',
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
    org: 'Aptitude Guru Hem',
    period: 'Apr – May 2026',
    summary:
      'Manually assessed a live LMS web app and its APIs: six validated vulnerabilities across access control, API design, data exposure and token handling, each reported with severity, CWE mapping and fixes.',
  },
  {
    role: 'Cybersecurity Member',
    org: 'CodeKrafters, SRM Ramapuram',
    period: 'Jul 2024 – now',
    summary: 'Runs hands-on sessions for club members and mentors juniors on security tooling, CTF workflows and fundamentals.',
  },
];
