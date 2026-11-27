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

const s = (name: string, logo?: string, icon?: string): Skill => ({ name, ...(logo ? { logo } : {}), ...(icon ? { icon } : {}) });
const l = (name: string, icon: string): Skill => ({ name, icon });
const m = (name: string, mark: NonNullable<Skill['mark']>): Skill => ({ name, mark });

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
