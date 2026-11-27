/**
 * Skills and tools (Phase 6, docs/PHASE-6.md §3). Four domains, three groups each.
 * Sources (2026-11-27): the owner's LinkedIn skills (pasted by the owner), Credly badges, case files, GitHub repos.
 * Projects (Argus, Portscanner…) are not skills: they live in the case files.
 *
 * Icons: `logo` is a Simple Icons slug (real brand logo, in its brand colour from `brands.ts`);
 * `icon` is a Lucide name for skills that are concepts, not products. Neither = the domain's icon.
 * `mark` is an official logo file in src/assets/logos/ for tools Simple Icons lacks (owner, 2026-11-27, an
 * exception like LinkedIn's): Wazuh and Suricata use their official site icons, Nmap the eye from nmap.org's
 * logo, Scapy the S mark from its logo. (Sysmon was dropped as a skill by the owner; it stays in the Vantage case file.)
 * Never hand-drawn lookalikes.
 */

export type DomainKey = 'off' | 'def' | 'cloud' | 'fs';

export interface Skill {
  name: string;
  /** Simple Icons slug: the tool's real logo. */
  logo?: string;
  /** Lucide icon name: for concepts and tools without a Simple Icon. */
  icon?: string;
  /** Official logo file in src/assets/logos/<mark>.png (tools Simple Icons doesn't have). */
  mark?: 'wazuh' | 'suricata' | 'nmap' | 'scapy';
  /**
   * Phase 7: a very basic explanation, for someone who has never heard of it. Shown in the radar caption
   * (`Nmap · network scanner…`) and said by Vesper on a held hover. Owner approves the list (WHAT below).
   */
  what: string;
}

export interface SkillGroup {
  name: string;
  skills: Skill[];
}

export interface SkillDomain {
  key: DomainKey;
  name: string;
  /** Tab + radar corner label. */
  short: string;
  blurb: string;
  /** Lucide icon used for any skill without its own. */
  icon: string;
  groups: [SkillGroup, SkillGroup, SkillGroup];
}

/** Lowercase, in Vesper's voice, one short line each (Phase 7, docs/PHASE-7.md §7). */
export const WHAT: Record<string, string> = {
  // offensive
  'Burp Suite': 'a proxy between your browser and a site. you get to poke at every request.',
  'OWASP Top 10': 'the ten most common ways web apps get broken.',
  'SQL injection': 'sneaking database commands in through a form field.',
  'Access control flaws': "seeing or doing things your account shouldn't be allowed to.",
  'API and token handling': 'how apps pass login tokens around, and how those tokens leak.',
  'CWE reporting': 'naming a bug by its standard weakness number, so devs know what to fix.',
  Nmap: 'network scanner. finds hosts and open ports.',
  Metasploit: "a toolkit of ready-made exploits, to test what's really exploitable.",
  Scapy: 'a python tool for building and sending hand-made network packets.',
  'Port and service enumeration': "listing what's listening on a machine, and which versions.",
  'Vulnerability scanning': 'automated checks for known weaknesses.',
  'Kali Linux': 'a linux made for security testing. the tools come preinstalled.',
  'Ethical hacking': 'breaking in with permission, then writing down how to stop it.',
  'CTF workflows': 'capture the flag: security puzzles, solved against the clock.',
  // defensive
  Wazuh: 'open-source SIEM. collects logs, raises alerts.',
  Suricata: 'watches network traffic and flags known attack patterns.',
  SIEM: "one place that gathers every log and shouts when something's off.",
  'Log analysis': 'reading logs to work out what actually happened.',
  'Intrusion detection': "spotting an attack while it's happening.",
  'Threat hunting': 'looking for attackers before any alert goes off.',
  'Incident response': 'the plan for when it already happened: contain, clean up, learn.',
  'Malware analysis': 'taking a bad program apart to see what it does.',
  Wireshark: 'records network traffic so you can read it packet by packet.',
  'VirusTotal API': 'checks a file or link against dozens of antivirus engines at once.',
  'MITRE ATT&CK': 'a big public map of how real attackers operate.',
  'Threat intel': "what's known about attackers: their tools, targets and habits.",
  'Network security': 'keeping the paths between machines locked down.',
  'Access control': 'who gets in, and what they can touch once inside.',
  Firewalls: 'rules that decide which traffic gets through.',
  'Cryptography and PKI': "encryption, plus the certificates that prove who's who.",
  'Risk assessment': 'what could go wrong, how likely it is, and how bad.',
  'Vulnerability management': 'finding weaknesses, ranking them, fixing them. on repeat.',
  // cloud
  'Compute Engine': 'virtual machines on google cloud.',
  GKE: "google's managed kubernetes. runs containers at scale.",
  'App Engine': 'upload your code and google runs it. no servers to manage.',
  'Cloud Storage': "google's file storage, for anything of any size.",
  Firestore: 'a cloud database that syncs to apps in real time.',
  'Cloud Functions': 'small bits of code that run when something happens.',
  'Pub/Sub': 'a message queue: one service shouts, the others listen.',
  'Cloud SQL': 'managed mysql and postgres on google cloud.',
  'Load balancing': 'spreading traffic over many servers so none falls over.',
  IAM: 'who can do what, on which cloud resource.',
  'Service accounts': 'identities for programs, not people.',
  'Cloud KMS': "google's vault for encryption keys.",
  'VPC networks and peering': 'private networks in the cloud, and joining them together.',
  'Secure network design': "laying out a network so one breach doesn't open everything.",
  Terraform: 'infrastructure as code. cloud setup in text files.',
  'Kubernetes and kubectl': 'runs containers across many machines. kubectl is how you talk to it.',
  'Cloud Monitoring': "graphs and alerts for what's running in google cloud.",
  'Cloud-native architecture': 'apps built from small services that scale on their own.',
  // full-stack
  React: 'a javascript library for building interfaces out of components.',
  'Next.js': 'a react framework: routing, server rendering, the lot.',
  TypeScript: 'javascript with types. catches mistakes before they run.',
  JavaScript: 'the language every browser speaks.',
  'Tailwind CSS': 'styling with small utility classes, right in the markup.',
  'shadcn/ui': 'ready-made react components you copy in and own.',
  'React Flow': 'a library for drawing node-and-arrow diagrams in react.',
  Recharts: 'charts for react.',
  'Node.js': 'javascript on the server.',
  Python: 'the language for scripts, tools and data. readable on purpose.',
  FastAPI: 'a quick python framework for building APIs.',
  'REST APIs': 'the standard way apps ask each other for data over http.',
  SSE: 'server-sent events: the server pushes live updates to the page.',
  PostgreSQL: 'a powerful open-source SQL database.',
  Supabase: 'postgres with logins, storage and APIs built in.',
  SQLite: 'a whole database in a single file.',
  'Row-level security': 'the database itself decides which rows each user can see.',
  Docker: 'packs an app and everything it needs into one container.',
  Jenkins: 'an automation server: builds, tests and ships code on every change.',
  Git: 'version control. every change tracked, every mistake undoable.',
  GitHub: 'where git repos live, plus code review and automation.',
  Linux: "the open-source OS that runs most of the internet's servers.",
  Bash: 'the linux shell, and the scripts you write in it.',
  pnpm: 'a fast, disk-saving javascript package manager.',
};

const what = (name: string): string => WHAT[name] ?? '';
const s = (name: string, logo?: string, icon?: string): Skill => ({ name, what: what(name), ...(logo ? { logo } : {}), ...(icon ? { icon } : {}) });
const l = (name: string, icon: string): Skill => ({ name, what: what(name), icon });
const m = (name: string, mark: NonNullable<Skill['mark']>): Skill => ({ name, what: what(name), mark });

export const skillDomains: SkillDomain[] = [
  {
    key: 'off',
    name: 'Offensive security',
    short: 'offensive',
    blurb: 'Breaking in, so I know what to watch for.',
    icon: 'bug',
    groups: [
      {
        name: 'Web and API testing',
        skills: [
          s('Burp Suite', 'burpsuite'),
          s('OWASP Top 10', 'owasp'),
          l('SQL injection', 'database-zap'),
          l('Access control flaws', 'lock-open'),
          l('API and token handling', 'key-round'),
          l('CWE reporting', 'file-warning'),
        ],
      },
      {
        name: 'Recon and exploitation',
        skills: [
          m('Nmap', 'nmap'),
          s('Metasploit', 'metasploit'),
          m('Scapy', 'scapy'),
          l('Port and service enumeration', 'plug'),
          l('Vulnerability scanning', 'scan-line'),
        ],
      },
      {
        name: 'Labs and CTF',
        skills: [s('Kali Linux', 'kalilinux'), l('Ethical hacking', 'terminal'), l('CTF workflows', 'flag')],
      },
    ],
  },
  {
    key: 'def',
    name: 'Defensive security',
    short: 'defensive',
    blurb: 'Detection, triage and response.',
    icon: 'shield-check',
    groups: [
      {
        name: 'SOC and detection',
        skills: [
          m('Wazuh', 'wazuh'),
          m('Suricata', 'suricata'),
          l('SIEM', 'monitor-dot'),
          l('Log analysis', 'logs'),
          l('Intrusion detection', 'shield-alert'),
          l('Threat hunting', 'crosshair'),
        ],
      },
      {
        name: 'Response and analysis',
        skills: [
          l('Incident response', 'siren'),
          l('Malware analysis', 'bug'),
          s('Wireshark', 'wireshark'),
          s('VirusTotal API', 'virustotal'),
          l('MITRE ATT&CK', 'grid-3x3'),
          l('Threat intel', 'telescope'),
        ],
      },
      {
        name: 'Security foundations',
        skills: [
          l('Network security', 'network'),
          l('Access control', 'lock'),
          l('Firewalls', 'brick-wall'),
          l('Cryptography and PKI', 'key-square'),
          l('Risk assessment', 'gauge'),
          l('Vulnerability management', 'list-checks'),
        ],
      },
    ],
  },
  {
    key: 'cloud',
    name: 'Cloud (GCP)',
    short: 'gcp cloud',
    blurb: "Securing what runs on someone else's computer.",
    icon: 'cloud',
    groups: [
      {
        name: 'Services',
        skills: [
          s('Compute Engine', 'googlecloud'),
          s('GKE', 'kubernetes'),
          s('App Engine', 'googlecloud'),
          s('Cloud Storage', 'googlecloudstorage'),
          s('Firestore', 'firebase'),
          s('Cloud Functions', 'googlecloud'),
          s('Pub/Sub', 'googlepubsub'),
          s('Cloud SQL', 'googlecloud'),
          l('Load balancing', 'split'),
        ],
      },
      {
        name: 'Security and identity',
        skills: [
          l('IAM', 'user-check'),
          l('Service accounts', 'bot'),
          l('Cloud KMS', 'key-round'),
          l('VPC networks and peering', 'waypoints'),
          l('Secure network design', 'route'),
        ],
      },
      {
        name: 'Infrastructure as code and ops',
        skills: [
          s('Terraform', 'terraform'),
          s('Kubernetes and kubectl', 'kubernetes'),
          s('Cloud Monitoring', 'googlecloud'),
          l('Cloud-native architecture', 'boxes'),
        ],
      },
    ],
  },
  {
    key: 'fs',
    name: 'Full-stack',
    short: 'full-stack',
    blurb: 'Building the tools, not just using them.',
    icon: 'code',
    groups: [
      {
        name: 'Frontend',
        skills: [
          s('React', 'react'),
          s('Next.js', 'nextdotjs'),
          s('TypeScript', 'typescript'),
          s('JavaScript', 'javascript'),
          s('Tailwind CSS', 'tailwindcss'),
          s('shadcn/ui', 'shadcnui'),
          l('React Flow', 'workflow'),
          l('Recharts', 'chart-line'),
        ],
      },
      {
        name: 'Backend and data',
        skills: [
          s('Node.js', 'nodedotjs'),
          s('Python', 'python'),
          s('FastAPI', 'fastapi'),
          l('REST APIs', 'webhook'),
          l('SSE', 'radio'),
          s('PostgreSQL', 'postgresql'),
          s('Supabase', 'supabase'),
          s('SQLite', 'sqlite'),
          l('Row-level security', 'rows-3'),
        ],
      },
      {
        name: 'DevOps and tools',
        skills: [
          s('Docker', 'docker'),
          s('Jenkins', 'jenkins'),
          s('Git', 'git'),
          s('GitHub', 'github'),
          s('Linux', 'linux'),
          s('Bash', 'gnubash'),
          s('pnpm', 'pnpm'),
        ],
      },
    ],
  },
];
