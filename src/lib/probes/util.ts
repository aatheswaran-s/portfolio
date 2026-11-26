/** Shared helpers for probes. A probe never throws and never guesses: failure is `null`. */

/** Resolve to the value, or `null` if it rejects or takes longer than `ms`. */
export function settle<T>(work: Promise<T | null> | (() => Promise<T | null>), ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    let p: Promise<T | null>;
    try {
      p = typeof work === 'function' ? work() : work;
    } catch {
      clearTimeout(timer);
      resolve(null);
      return;
    }
    Promise.resolve(p).then(
      (v) => {
        clearTimeout(timer);
        resolve(v ?? null);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

/** Run a synchronous read; any exception means "unknown". */
export function attempt<T>(fn: () => T | null | undefined): T | null {
  try {
    return fn() ?? null;
  } catch {
    return null;
  }
}

/** The bits of `navigator` the probes read. Everything optional so tests can pass a bare object. */
export interface NavLike {
  userAgent?: string;
  maxTouchPoints?: number;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  globalPrivacyControl?: boolean;
  webdriver?: boolean;
  userAgentData?: {
    platform?: string;
    brands?: { brand: string; version: string }[];
    getHighEntropyValues?: (hints: string[]) => Promise<Record<string, unknown>>;
  };
  brave?: { isBrave?: () => Promise<boolean> };
  getBattery?: () => Promise<unknown>;
  gpu?: { requestAdapter?: (opts?: unknown) => Promise<unknown> };
}

export function nav(): NavLike {
  return (typeof navigator !== 'undefined' ? navigator : {}) as NavLike;
}
