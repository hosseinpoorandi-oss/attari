import type { Health } from '../../shared/types';

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** Hosts reachable from Iran. Any HTTPS response proves a real route; TLS rejects captive portals. */
const INTERNET_PROBES = ['https://basalam.com/', 'https://www.cloudflare.com/cdn-cgi/trace'];
const API_PROBE = 'https://openapi.basalam.com/';

export class Connectivity {
  private last: Health | null = null;
  private lastAt = 0;
  private pending: Promise<Health> | null = null;

  constructor(private fetcher: Fetch, private ttl = 10_000) {}

  private async reach(url: string): Promise<boolean> {
    try {
      await this.fetcher(url, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) });
      return true;
    } catch {
      return false;
    }
  }

  check(force = false): Promise<Health> {
    if (!force && this.last?.internet && Date.now() - this.lastAt < this.ttl) return Promise.resolve(this.last);
    this.pending ??= (async () => {
      const [api, ...others] = await Promise.all([API_PROBE, ...INTERNET_PROBES].map((u) => this.reach(u)));
      this.last = { internet: api || others.some(Boolean), api, checkedAt: new Date().toISOString() };
      this.lastAt = Date.now();
      return this.last;
    })().finally(() => { this.pending = null; });
    return this.pending;
  }

  async assertOnline(): Promise<void> {
    if (!(await this.check()).internet) throw new Error('OFFLINE');
  }
}
