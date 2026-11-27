/**
 * /how-did-i-know: every line the intro can say about a visitor, the browser API behind it, where it works,
 * and how to stop a site reading it. Kept next to the probes it describes (src/lib/probes/). If a probe
 * changes, change its row here too.
 */

export interface Disclosure {
  /** The row label, as in the subject file. */
  signal: string;
  /** What the intro showed (example). */
  example: string;
  /** The API, as code. */
  api: string;
  /** Plain-English: what it is and where it works. */
  how: string;
  /** How to stop a site reading it. */
  block: string;
}

export const machine: Disclosure[] = [
  {
    signal: 'System',
    example: 'Windows 11',
    api: 'navigator.userAgent · navigator.userAgentData.getHighEntropyValues(["platformVersion"])',
    how: 'The user-agent string names the OS. Chromium browsers also answer a "client hint" with the exact platform version, which is the only way to tell Windows 11 from 10. Firefox and Safari don’t, so there it just says Windows.',
    block: 'Firefox, Safari and Tor Browser don’t expose high-entropy client hints. Brave reduces them.',
  },
  {
    signal: 'Phone',
    example: 'Galaxy S23 Ultra (SM-S918B)',
    api: 'navigator.userAgentData.getHighEntropyValues(["model"])',
    how: 'Chrome on Android answers a client hint with the model code. It’s shown only when the code is one we know for sure, or the phone reports a plain name (Pixel 8, OnePlus 12). Unknown codes are skipped. iPhones never say which model, so nothing is shown there.',
    block: 'Firefox doesn’t send client hints. On iPhone there’s nothing to block.',
  },
  {
    signal: 'Graphics',
    example: 'NVIDIA GeForce RTX 4060',
    api: 'WebGL: getParameter(UNMASKED_RENDERER_WEBGL) · WebGPU: requestAdapter().info',
    how: 'WebGL reports the graphics card’s name so games can work around driver bugs. WebGPU (where available) adds the vendor and architecture, which is how a hybrid laptop’s second GPU shows up.',
    block: 'Safari reports a generic "Apple GPU". Firefox’s resistFingerprinting and Tor Browser hide it. Turning off hardware acceleration also hides the real card (then it says software rendering).',
  },
  {
    signal: 'Battery',
    example: '68% · charging · full in 40m',
    api: 'navigator.getBattery()',
    how: 'The Battery Status API: level, charging, and time to full or empty. Chromium only.',
    block: 'Firefox removed it from web pages years ago and Safari never shipped it. In Chromium there’s no switch.',
  },
  {
    signal: 'CPU threads',
    example: '16',
    api: 'navigator.hardwareConcurrency',
    how: 'How many tasks the CPU can run at once, so sites can size their worker pools. Every browser has it; Safari caps the number, so the intro skips it there.',
    block: 'Firefox’s resistFingerprinting and Tor Browser report a fixed value.',
  },
  {
    signal: 'Memory',
    example: 'at least 8 GB',
    api: 'navigator.deviceMemory',
    how: 'Rough RAM, rounded down and capped at 8 GB on purpose, which is why the intro says "at least". Chromium only.',
    block: 'Not exposed by Firefox or Safari.',
  },
  {
    signal: 'Browser',
    example: 'Brave',
    api: 'navigator.userAgent · navigator.userAgentData.brands · navigator.brave',
    how: 'The user-agent string plus Chromium’s brand list. Many Chromium browsers send an identical user agent, so the intro only says Chrome when the brand list says "Google Chrome".',
    block: 'Can’t really be hidden: every request carries a user agent. Extensions can spoof it.',
  },
  {
    signal: 'Local time',
    example: '1:20 am, Friday · Asia/Kolkata',
    api: 'new Date() · Intl.DateTimeFormat().resolvedOptions().timeZone',
    how: 'Your device’s clock and time zone. That’s all the "where" the site knows: no IP lookup, no location.',
    block: 'Tor Browser and Firefox’s resistFingerprinting report UTC.',
  },
];

export const behaviour: Disclosure[] = [
  {
    signal: 'Came from',
    example: 'linkedin.com',
    api: 'document.referrer',
    how: 'The page that linked here. Browsers send only the site, not the full address, unless that site allows more.',
    block: 'Open the link in a new private window, or set network.http.referer.XOriginPolicy in Firefox. Many sites strip it already.',
  },
  {
    signal: 'Hesitated',
    example: 'hovered over "recruiter" for 2.1s',
    api: 'pointerenter / pointerleave + performance.now()',
    how: 'Ordinary mouse events, timed. Any page can see where the pointer goes while it’s over the page.',
    block: 'Nothing to switch off. Keyboard users never trigger it.',
  },
  {
    signal: 'Name typed',
    example: 'pasted · 3 backspaces',
    api: 'input events (inputType: insertFromPaste, deleteContentBackward) · :autofill',
    how: 'The input event says whether text was typed, pasted, deleted or filled by the browser.',
    block: 'Nothing to switch off. Skip the name: the intro carries on as "visitor".',
  },
  {
    signal: 'Left the tab',
    example: 'tabbed away once',
    api: 'document.visibilityState · visibilitychange',
    how: 'The Page Visibility API tells a page when it’s hidden, so it can pause video and save battery.',
    block: 'Can’t be blocked; every browser has it.',
  },
  {
    signal: 'Visit',
    example: 'back again · last here Tuesday, 11:40 pm',
    api: 'localStorage',
    how: 'Stored in your own browser by this site: a visit count, the last visit time and your first name. It never leaves your browser.',
    block: 'Clear this site’s data, or use a private window.',
  },
  {
    signal: 'Privacy signal',
    example: 'global privacy control: on',
    api: 'navigator.globalPrivacyControl',
    how: 'Global Privacy Control, a "do not sell or share" flag. On by default in Brave and DuckDuckGo; a setting in Firefox.',
    block: 'It’s a signal you send on purpose. Turning it on is the point.',
  },
  {
    signal: 'Automation',
    example: 'a bot',
    api: 'navigator.webdriver',
    how: 'True when a browser is driven by automation (Selenium, Puppeteer, Playwright).',
    block: 'Only true for automated browsers.',
  },
  {
    signal: 'Phish test',
    example: 'spotted it',
    api: 'a click (or the keys 1, 2, 3)',
    how: 'Not detection at all: three login links, one fake, and which one you picked. Optional; only if you took the dare.',
    block: 'Say no to the dare.',
  },
];

export const never: string[] = [
  'No IP address lookups, no geolocation. "Where" is only your own time zone.',
  'No fingerprint is built, stored or sent. Every line is computed in your browser and dies with the page.',
  'No analytics, no third-party scripts, no cookies.',
  'The one thing that can leave this page: a message you write in the footer’s "leave a message" box, and only when you press send. Just what you typed; name and email are optional. To stop spam, the server keeps a scrambled form of your IP address in memory for one minute. It’s never saved, logged or sent with the message.',
  'The only things kept (in your own browser): whether you saw the intro, your first name, visit count and last-visit time, the secrets you’ve found, light or dark mode, which fake link the phish dare last showed you, and whether you played the intro to the end. Clear site data and they’re gone.',
  'Ask Vesper and the terminal are scripted: nothing you type leaves the page.',
];
