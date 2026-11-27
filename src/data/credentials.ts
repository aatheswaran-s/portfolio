/**
 * Credly badges, fetched from the public profile (credly.com/users/aatheswaran-sanjayan/badges.json)
 * on 2026-11-26. Images are self-hosted in src/assets/badges/credly/ (strict CSP, no hotlinking).
 * kind: certification = the two that carry weight (Security+, Google Cloud ACE); program = the two multi-course
 * professional certificates (owner, Phase 7: "a big course, not a small one"); skill-badge / course = the rest.
 * Re-fetch: ask Claude to refresh from Credly.
 */
export type CredentialKind = 'certification' | 'program' | 'skill-badge' | 'course';

export interface Credential {
  name: string;
  issuer: string;
  kind: CredentialKind;
  issued: string;
  expires: string | null;
  verify: string;
  /** File name in src/assets/badges/credly/ */
  image: string;
}

export const credentials: Credential[] = [
  {
    name: "Associate Cloud Engineer Certification",
    issuer: "Google Cloud",
    kind: "certification",
    issued: "2026-09-16",
    expires: "2029-09-16",
    verify: "https://www.credly.com/badges/debe46f5-c21f-4a76-be52-07bba8e215d7",
    image: "associate-cloud-engineer.png",
  },
  {
    name: "Build Infrastructure with Terraform on Google Cloud Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-21",
    expires: null,
    verify: "https://www.credly.com/badges/32bf984c-87f0-4fe9-97e0-ec46d5ef0be5",
    image: "build-infrastructure-with-terraform-on-google-cloud.png",
  },
  {
    name: "Build a Secure Google Cloud Network Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-20",
    expires: null,
    verify: "https://www.credly.com/badges/e03a6e14-fa54-4634-99a4-0e7d4312cd6b",
    image: "build-a-secure-google-cloud-network.png",
  },
  {
    name: "Develop Your Google Cloud Network Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-20",
    expires: null,
    verify: "https://www.credly.com/badges/a9326be4-2cf3-4a09-bab1-1cb2e225411f",
    image: "develop-your-google-cloud-network.png",
  },
  {
    name: "Implement Cloud Security Fundamentals on Google Cloud Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-20",
    expires: null,
    verify: "https://www.credly.com/badges/150e7036-ff7d-4e48-85ed-b11a85d8a61b",
    image: "implement-cloud-security-fundamentals-on-google-cloud.png",
  },
  {
    name: "Implement Load Balancing on Compute Engine Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-20",
    expires: null,
    verify: "https://www.credly.com/badges/25fb3298-9418-4df1-9a2e-e5a0276c2f2a",
    image: "implement-load-balancing-on-compute-engine.png",
  },
  {
    name: "Set Up an App Dev Environment on Google Cloud Skill Badge",
    issuer: "Google Cloud",
    kind: "skill-badge",
    issued: "2026-08-20",
    expires: null,
    verify: "https://www.credly.com/badges/02c9a23a-ff4d-4197-8245-03240d7b6528",
    image: "set-up-an-app-dev-environment-on-google-cloud.png",
  },
  {
    name: "Create Your First Gemini Enterprise Application",
    issuer: "Google Cloud",
    kind: "course",
    issued: "2026-08-11",
    expires: null,
    verify: "https://www.credly.com/badges/c9953898-e302-47ca-939d-70e24e9175b0",
    image: "create-your-first-gemini-enterprise-application.png",
  },
  {
    name: "CompTIA Security+ ce Certification",
    issuer: "CompTIA",
    kind: "certification",
    issued: "2026-02-10",
    expires: "2029-02-10",
    verify: "https://www.credly.com/badges/eb445c4a-8c12-429f-9531-7f4c5ab79f41",
    image: "comptia-security-ce.png",
  },
  {
    name: "Google Cloud Cybersecurity Certificate",
    issuer: "Google Cloud",
    kind: "program",
    issued: "2025-07-22",
    expires: null,
    verify: "https://www.credly.com/badges/eb7de345-5d45-461d-97c8-446d8119fc0a",
    image: "google-cloud-cybersecurity.png",
  },
  {
    name: "Google Cybersecurity Professional Certificate V2",
    issuer: "Coursera",
    kind: "program",
    issued: "2024-08-06",
    expires: null,
    verify: "https://www.credly.com/badges/d7961cd9-85a5-43fe-85f5-6a4019f080f7",
    image: "google-cybersecurity-professional-v2.png",
  },
];

/**
 * Courses outside Credly (Phase 7, owner's certificates in E:\aatheswaran\certificates). Certificate images are
 * self-hosted in src/assets/certs/; `verify` is the issuer's own verification link.
 */
export interface Course {
  name: string;
  issuer: string;
  issued: string;
  detail: string;
  verify: string;
  /** File name in src/assets/certs/ */
  image: string;
}

export const courses: Course[] = [
  {
    name: 'Cryptography I',
    issuer: 'Stanford Online · Coursera',
    issued: '2025-03-05',
    detail: 'Dan Boneh, Stanford',
    verify: 'https://coursera.org/verify/PRSXHC48N457',
    image: 'stanford-cryptography-1.jpg',
  },
  {
    name: 'Learn Ethical Hacking From Scratch 2024',
    issuer: 'Udemy',
    issued: '2024-06-28',
    detail: 'Zaid Sabih · 15.5 hours',
    verify: 'https://ude.my/UC-30f94740-bae1-4179-b1e3-cfa330137a11',
    image: 'udemy-ethical-hacking.jpg',
  },
];
