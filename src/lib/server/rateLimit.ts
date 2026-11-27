/**
 * "One message a minute" for /api/message (Phase 8 part 2), without storing IP addresses.
 *
 * The IP is never kept: it's hashed with a random salt that exists only in this function instance's memory, and
 * the hash is forgotten after the window. Nothing is written to disk or sent anywhere. The catch: each warm
 * Vercel instance has its own memory, so this is a speed bump against a person or a simple bot, not a wall.
 * A per-instance overall cap protects the email quota too.
 */
import { createHash, randomBytes } from 'node:crypto';

export class RateLimiter {
  private until = new Map<string, number>();
  private recent: number[] = [];
  private readonly salt = randomBytes(16).toString('hex');

  constructor(
    readonly windowMs = 60_000,
    /** Messages this instance will deliver per `capWindowMs`, from everyone together. */
    readonly cap = 20,
    readonly capWindowMs = 10 * 60_000,
  ) {}

  private key(ip: string): string {
    return createHash('sha256').update(this.salt).update(ip).digest('hex').slice(0, 32);
  }

  private prune(now: number): void {
    for (const [k, t] of this.until) if (t <= now) this.until.delete(k);
    this.recent = this.recent.filter((t) => now - t < this.capWindowMs);
  }

  /** True (and the slot is taken) if this IP may send now. */
  take(ip: string, now = Date.now()): boolean {
    this.prune(now);
    const k = this.key(ip);
    if ((this.until.get(k) ?? 0) > now) return false;
    if (this.recent.length >= this.cap) return false;
    this.until.set(k, now + this.windowMs);
    this.recent.push(now);
    return true;
  }

  /** Delivery failed: give the slot back so they can retry straight away. */
  release(ip: string): void {
    this.until.delete(this.key(ip));
    this.recent.pop();
  }

  /** For tests: how many hashed IPs are remembered right now. */
  size(now = Date.now()): number {
    this.prune(now);
    return this.until.size;
  }
}
