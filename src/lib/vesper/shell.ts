/**
 * The live terminal after the reveal (DECISIONS §5, §9). Pure: takes a command line, returns what to print,
 * what Vesper says and what the UI should do. The UI renders every string with textContent.
 * Anything that isn't a command falls through to "ask Vesper" (answers.ts), then to `command not found`.
 */
import { site } from '../../data/site';
import { ask, type Target } from './answers';
import { JOKES, type JokeDeck } from './jokes';
import type { Beat } from './lines';

export type OutClass = 'muted' | 'err' | 'ok' | 'alert';
export interface OutLine {
  text: string;
  cls?: OutClass;
}

export type ShellAction = 'clear' | 'exit' | 'vim-on' | 'vim-off' | 'hire' | 'how';

export interface ShellResult {
  out: OutLine[];
  say?: Beat[];
  action?: ShellAction;
  target?: Target;
  /** A secret this unlocked (secrets.ts ids). */
  secret?: string;
  /** A joke was told (five = a secret). */
  joke?: boolean;
}

export interface ShellEnv {
  /** Prompt user: the cleaned first name or `visitor`. */
  user: string;
  /** Commands typed so far this session (oldest first), not including this one. */
  history: readonly string[];
  deck: JokeDeck;
  vim: boolean;
  now?: () => Date;
}

const HELP: OutLine[] = [
  { text: 'commands:' },
  // two short columns, so the list never wraps raggedly on a phone
  { text: '  ls [-la]      cat <file>' },
  { text: '  whoami        history' },
  { text: '  nmap          ping keeper' },
  { text: '  date          uptime' },
  { text: '  fortune       coffee' },
  { text: '  sudo hire-me  clear' },
  { text: '  man how-did-i-know' },
  { text: '  exit' },
  { text: '  (and a few i won\'t tell you about)', cls: 'muted' },
  { text: 'or just ask: "projects", "certs", "tell me a joke", "who are you"', cls: 'muted' },
];

const LS = 'about.txt  case-files/  resume.pdf';
const LS_LA = [
  'total 6',
  'drwxr-xr-x  4 vesper vesper 4096 nov 27 03:33 .',
  '-rw-------  1 vesper vesper    0 nov 27 03:33 .secrets',
  '-rw-r--r--  1 vesper vesper  666 nov 27 03:33 .keeper',
  '-rw-r--r--  1 vesper vesper  220 nov 27 03:33 about.txt',
  'drwxr-xr-x  5 vesper vesper 4096 nov 27 03:33 case-files',
  '-rw-r--r--  1 vesper vesper  96K nov 27 03:33 resume.pdf',
];

const lines = (...t: string[]): OutLine[] => t.map((text) => ({ text }));
const say = (text: string, expr: Beat['expr'], extra: Partial<Beat> = {}): Beat[] => [{ text, expr, ...extra }];

function stamp(d: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p = (n: number) => String(n).padStart(2, '0');
  return `${days[d.getDay()]} ${months[d.getMonth()]} ${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}`;
}

function vim(line: string): ShellResult {
  if (/^:(q!?|wq!?|x|qa!?)$/.test(line)) return { out: [], say: say("you escaped vim. most don't.", 'surprised'), action: 'vim-off', secret: 'vim' };
  return { out: [], say: line === ':help' ? say('there is no help. only :q.', 'laugh') : undefined };
}

export function run(raw: string, env: ShellEnv): ShellResult {
  const line = raw.replace(/\s+/g, ' ').trim().slice(0, 200);
  if (env.vim) return vim(line);
  if (!line) return { out: [] };

  const lc = line.toLowerCase();
  const [cmd = '', ...args] = lc.split(' ');
  const arg = args.join(' ');

  switch (cmd) {
    case 'help':
      return { out: HELP };
    case 'man':
      if (/how-?did-?i-?know|privacy|tracking/.test(arg))
        return {
          out: [{ text: 'opening /how-did-i-know: every line, the API behind it, how to block it.', cls: 'ok' }],
          say: say('the receipts. read them.', 'smirk'),
          action: 'how',
        };
      return { out: arg ? [{ text: `No manual entry for ${args[0]}. try: man how-did-i-know`, cls: 'err' }] : HELP };
    case 'ls':
      if (arg === 'case-files' || arg === 'case-files/') return { out: lines('argus/  trustvox/  vantage/') };
      if (/^-[a-z]*a/.test(arg)) return { out: lines(...LS_LA) };
      if (arg === '' || arg === '.' || arg === '~') return { out: lines(LS) };
      return { out: [{ text: `ls: cannot access '${args[0]}': No such file or directory`, cls: 'err' }] };
    case 'cat':
      switch (arg) {
        case 'about.txt':
          return { out: lines(site.intro, `status: ${site.status}`, `certs: ${site.certifications.join(', ')}`) };
        case 'resume.pdf':
          return { out: [{ text: 'cat: resume.pdf: binary file. try `sudo hire-me`', cls: 'muted' }] };
        case '.secrets':
          return { out: lines('there are no secrets. only logs.'), say: say('there are no secrets. only logs.', 'laugh'), secret: 'secrets' };
        case '.keeper':
          return { out: lines('vesper. bound to this box since the first commit. do not feed after midnight.'), say: say('reading my diary? bold.', 'sus') };
        case '':
          return { out: [{ text: 'cat: missing operand. like your patience.', cls: 'err' }] };
        default:
          return { out: [{ text: `cat: ${args[0]}: No such file or directory`, cls: 'err' }] };
      }
    case 'cd':
      return { out: [{ text: 'bash: cd: you go where i say.', cls: 'err' }] };
    case 'pwd':
      return { out: lines(`/home/${env.user}`) };
    case 'whoami':
      return { out: lines(env.user), say: say('you forgot already?', 'sus') };
    case 'history':
      return {
        out: env.history.length
          ? env.history.map((h, i) => ({ text: `${String(i + 1).padStart(5)}  ${h}` }))
          : [{ text: '(empty. like my chest cavity.)', cls: 'muted' }],
      };
    case 'nmap':
      return {
        out: lines(
          `Starting Nmap 7.95 ( https://nmap.org ) at ${stamp(env.now?.() ?? new Date())}`,
          'Nmap scan report for aatheswaran (127.0.0.1)',
          'PORT     STATE    SERVICE',
          '22/tcp   filtered ssh',
          '443/tcp  open     https',
          '1337/tcp closed   elite (you wish)',
          'Nmap done: 1 IP address (1 host up) scanned in 0.66 seconds',
        ),
        say: say('scanning me? on my own box? cute.', 'sus'),
      };
    case 'echo':
      return { out: lines(line.slice(5)) };
    case 'ping':
      if (/^(keeper|vesper|v3sper)$/.test(arg))
        return {
          out: lines(
            `PING ${arg} (6.6.6.6) 56(84) bytes of data.`,
            `64 bytes from ${arg}: icmp_seq=1 ttl=666 time=0.001 ms`,
            `64 bytes from ${arg}: icmp_seq=2 ttl=666 time=0.001 ms`,
            `64 bytes from ${arg}: icmp_seq=3 ttl=666 time=0.001 ms`,
          ),
          say: say('always here.', 'smirk'),
        };
      return { out: [{ text: `ping: ${args[0] ?? ''}: try 'ping keeper'`, cls: 'err' }] };
    case 'coffee':
      return { out: [{ text: "HTTP/1.1 418 I'm a teapot", cls: 'alert' }] };
    case 'matrix':
      return { out: [], say: say('wrong portfolio. this one has standards.', 'sus') };
    case 'hack':
      return { out: [], say: say('no.', 'sus') };
    case 'thanos':
      return { out: [], say: say("i've been expecting you.", 'angry', { eyes: 'flash' }), secret: 'thanos' };
    case 'fortune': {
      const j = env.deck.next() ?? JOKES[0]!;
      return { out: lines(j.setup, `  ${j.punch}`), joke: true };
    }
    case 'date':
      return { out: lines(stamp(env.now?.() ?? new Date())) };
    case 'uptime':
      return { out: lines(' up 600 years, 3 days,  1 user,  load average: 0.13, 0.13, 0.13') };
    case 'clear':
      return { out: [], action: 'clear' };
    case 'exit':
    case 'logout':
    case 'quit':
      return { out: [{ text: 'logout', cls: 'muted' }], action: 'exit' };
    case 'vim':
    case 'vi':
    case 'nano':
      return {
        out: [{ text: '~' }, { text: '~' }, { text: '~' }, { text: `"${args[0] ?? 'untitled'}" [New File]`, cls: 'muted' }],
        say: cmd === 'nano' ? say("nano? no. you get vim. that's the rules.", 'laugh') : say('oh no.', 'laugh'),
        action: 'vim-on',
      };
    case 'rm':
      if (/-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r/.test(arg) && /(^|\s)(\/|\/\*|~|\*)(\s|$)/.test(arg))
        return {
          out: [{ text: "rm: it is dangerous to operate recursively on '/'", cls: 'err' }],
          say: say('on MY box? logged. twice.', 'angry', { eyes: 'flash' }),
          secret: 'rm',
        };
      return { out: [{ text: 'rm: permission denied. nothing gets deleted here.', cls: 'err' }] };
    case 'sudo': {
      if (arg === 'hire-me' || arg === 'hire me' || arg === 'hire-him')
        return {
          out: [
            { text: '[sudo] password for vesper: ********', cls: 'muted' },
            { text: `opening mail to ${site.email}`, cls: 'ok' },
            { text: 'subject: "we\'d like to hire you"', cls: 'muted' },
          ],
          say: say('finally. a person of taste.', 'laugh'),
          action: 'hire',
        };
      if (arg === 'su' || arg === '-i' || arg === '-s' || arg === 'bash' || arg === 'su -')
        return {
          out: [{ text: `${env.user} is not in the sudoers file. this incident will be reported.`, cls: 'err' }],
          say: say('reported. to me.', 'angry'),
          secret: 'sudo',
        };
      if (/^rm /.test(arg)) return run(arg, env);
      return { out: [{ text: `sudo: ${args[0] ?? ''}: nice try.`, cls: 'err' }] };
    }
    case 'su':
      return run('sudo su', env);
    case 'v3sper':
    case 'vesper':
      return { out: [], say: say('you rang?', 'smirk'), secret: 'v3sper' };
  }

  // Not a command: maybe it's a question for Vesper.
  const reply = ask(line, { name: env.user === 'visitor' ? null : env.user, deck: env.deck });
  if (reply.known) {
    const out: OutLine[] = (reply.facts ?? []).map((f) => ({ text: `· ${f}`, cls: 'muted' }));
    return { out, say: reply.beats, target: reply.target, secret: reply.secret, joke: reply.topic === 'joke' };
  }
  return { out: [{ text: `bash: ${line.split(' ')[0]}: command not found`, cls: 'err' }] };
}
