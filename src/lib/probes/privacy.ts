import { nav, type NavLike } from './util';

/** Global Privacy Control. Only an explicit `true` counts. */
export function detectGPC(n: NavLike = nav()): boolean {
  try {
    return n.globalPrivacyControl === true;
  } catch {
    return false;
  }
}

/** `navigator.webdriver` is true when the browser is driven by automation. */
export function detectWebdriver(n: NavLike = nav()): boolean {
  try {
    return n.webdriver === true;
  } catch {
    return false;
  }
}
