import type { Scope } from '../../../shared/types';
import type { TokenVault } from '../vault';
import { API_BASE, TOKEN_URL } from './endpoints';

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export class ApiError extends Error {
  constructor(code: string, public status = 0) { super(code); }
}

export class BasalamClient {
  private refreshing = new Map<string, Promise<void>>();
  private nextSlot = 0;

  constructor(
    private vault: TokenVault,
    private fetcher: Fetch,
    private sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
    private minGapMs = 250,
  ) {}

  private async throttle(): Promise<void> {
    const now = Date.now();
    const wait = Math.max(0, this.nextSlot - now);
    this.nextSlot = now + wait + this.minGapMs;
    if (wait) await this.sleep(wait);
  }

  async request<T = unknown>(scope: Scope, path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const method = init.method ?? 'GET';
    let refreshed = false;
    for (let attempt = 0; ; attempt++) {
      const secrets = this.vault.secrets(scope);
      if (!secrets) throw new ApiError('NO_TOKEN');
      await this.throttle();

      let res: Response;
      try {
        res = await this.fetcher(API_BASE + path, {
          method,
          headers: {
            Authorization: `Bearer ${secrets.access}`,
            Accept: 'application/json',
            ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: init.body ? JSON.stringify(init.body) : undefined,
          signal: AbortSignal.timeout(20_000),
        });
      } catch {
        // Writes are not retried: the server may already have applied them.
        if (method === 'GET' && attempt < 2) { await this.sleep(500 * 2 ** attempt); continue; }
        throw new ApiError('NETWORK');
      }

      if (res.status === 401 && secrets.refresh && !refreshed) {
        refreshed = true;
        await this.refresh(scope, secrets.refresh);
        continue;
      }
      if (res.status === 429 && attempt < 3) {
        const after = Number(res.headers.get('retry-after'));
        await this.sleep(Math.min(after > 0 ? after * 1000 : 1000 * 2 ** attempt, 30_000));
        continue;
      }
      if (res.status >= 500 && method === 'GET' && attempt < 2) { await this.sleep(500 * 2 ** attempt); continue; }

      if (res.status === 401) throw new ApiError('UNAUTHORIZED', 401);
      if (res.status === 403) throw new ApiError('SCOPE_DENIED', 403);
      if (res.status === 404) throw new ApiError('ENDPOINT_NOT_FOUND', 404);
      if (res.status === 429) throw new ApiError('RATE_LIMITED', 429);
      if (!res.ok) throw new ApiError('API_ERROR', res.status);
      const text = await res.text();
      try {
        return (text ? JSON.parse(text) : null) as T;
      } catch {
        throw new ApiError('API_ERROR', res.status);
      }
    }
  }

  /**
   * Standard OAuth2 refresh grant. Basalam's public pages do not document this request,
   * so confirm it with a real token. Single-flight, because refresh tokens may rotate.
   */
  private refresh(scope: Scope, refreshToken: string): Promise<void> {
    let job = this.refreshing.get(refreshToken);
    if (!job) {
      job = (async () => {
        const client = this.vault.client();
        const res = await this.fetcher(TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
            ...(client ? { client_id: client.id, client_secret: client.secret } : {}),
          }),
          signal: AbortSignal.timeout(20_000),
        }).catch(() => { throw new ApiError('NETWORK'); });
        if (!res.ok) {
          if (res.status < 500 && res.status !== 429) this.vault.setStatus(scope, 'invalid', 'REFRESH_FAILED');
          throw new ApiError('REFRESH_FAILED', res.status);
        }
        const json = (await res.json()) as { access_token?: string; refresh_token?: string };
        if (!json.access_token) throw new ApiError('REFRESH_FAILED', res.status);
        this.vault.rotate(refreshToken, json.access_token, json.refresh_token ?? refreshToken);
      })().finally(() => this.refreshing.delete(refreshToken));
      this.refreshing.set(refreshToken, job);
    }
    return job;
  }
}
