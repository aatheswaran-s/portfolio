/**
 * Vesper explains what you hover, beyond the skills (Phase 7 §7 "later": certifications + TryHackMe badges).
 * Held hover (~700ms) while he lurks: he flies over and says the line, once per item per visit.
 * Elements opt in with `data-explain` (the line) + `data-explain-id` + `data-explain-name`. Owner approves.
 */

/** Credly credentials, keyed by their exact name in credentials.ts. */
export const CRED_WHAT: Record<string, string> = {
  'CompTIA Security+ ce Certification':
    'the vendor-neutral security baseline: threats, secure design, incident response. half the SOC job posts ask for it.',
  'Associate Cloud Engineer Certification': 'google cloud associate cloud engineer. he can deploy and run things on gcp without setting it on fire.',
  'Build Infrastructure with Terraform on Google Cloud Skill Badge': 'a hands-on google lab badge: building gcp infrastructure as code with terraform.',
  'Build a Secure Google Cloud Network Skill Badge': 'a hands-on lab badge: locking down a gcp network with firewall rules and controlled access.',
  'Develop Your Google Cloud Network Skill Badge': 'a hands-on lab badge: building gcp networks, VMs and access from scratch.',
  'Implement Cloud Security Fundamentals on Google Cloud Skill Badge': 'a hands-on lab badge: IAM roles, service accounts and private networking on gcp.',
  'Implement Load Balancing on Compute Engine Skill Badge': 'a hands-on lab badge: spreading traffic across compute engine VMs with google’s load balancers.',
  'Set Up an App Dev Environment on Google Cloud Skill Badge': 'a hands-on lab badge: storage, compute and pub/sub wired up for an app on gcp.',
  'Create Your First Gemini Enterprise Application': 'a google course on building a first app with gemini enterprise. AI, but for work.',
  'Google Cloud Cybersecurity Certificate': "a full google cloud program, not a weekend course: cloud risk, identity and access, threat detection and response.",
  'Google Cybersecurity Professional Certificate V2': "google's multi-course professional certificate: frameworks, linux, SQL, networks, SIEM tools, python, incident response.",
};

/** Courses outside Credly (credentials.ts `courses`). */
export const COURSE_WHAT: Record<string, string> = {
  'Cryptography I': "stanford's cryptography course, taught by dan boneh. the maths behind every padlock icon.",
  'Learn Ethical Hacking From Scratch 2024': 'fifteen and a half hours of hacking from zero: networks, websites, systems. his first step in.',
};

/** Featured TryHackMe badges, keyed by badge name (tryhackme.ts featuredOrder). */
export const THM_WHY: Record<string, string> = {
  'Diamond League': "diamond league: he won a week in tryhackme's top league. almost nobody has this.",
  '180 Day Streak': "180 days in a row. six months without missing one. i can't keep a candle lit that long.",
  'Mac Sleuth': 'macos forensics: digging through a compromised mac for what happened.',
  'Linux Sleuth': 'linux forensics: reading a compromised box like a crime scene.',
  'Intruder Alert': 'writing sigma detection rules. blue-team bread and butter.',
  Diplodocker: 'finding the holes in a container setup. and the art is great.',
  'Sapphire League': 'another league win, one tier under diamond.',
  'Advent of Cyber 2023': "all 24 days of tryhackme's december event. every single one.",
  'Pentester Tools': 'a whole series on pentesting tools, not just one room.',
  'Advent of Cyber 2024': 'all 24 days again, a year later. consistent.',
  Blue: 'eternalblue: the exploit wannacry used. a classic room.',
  Metasploitable: 'metasploit against a deliberately broken machine.',
};
