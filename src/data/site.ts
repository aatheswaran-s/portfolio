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
  // TODO: owner to supply. Kept empty so no fake address ever ships.
  email: '',
  resume: '/resume.pdf',
  status: 'open to work, mid-2027',
  certifications: ['CompTIA Security+', 'Google Cloud ACE'],
  signoff: 'may the skills be with you',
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
  // TODO: owner to confirm the exact Credly profile URL.
  { label: 'Credly', href: 'https://www.credly.com/users/aatheswaran-s', icon: 'simple-icons:credly', handle: 'Aatheswaran S.' },
];

export const experience = [
  {
    role: 'Security Analyst Intern',
    org: 'AGH',
    period: 'Apr – May 2026',
    // TODO: owner to supply one line on what was tested or found.
    summary: 'Web application security testing.',
  },
];
