import { TAB_SCOPES, TABS, type PublicUser, type Scope, type Tab } from '../../../shared/types';
import type { TokenVault } from '../vault';
import { ApiError, BasalamClient } from './client';
import { EP, PROBES } from './endpoints';

/** Removes anything credential-like from API responses before they reach the UI. */
export function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !/token|secret|password|authorization|api_?key/i.test(k))
        .map(([k, v]) => [k, sanitize(v)]),
    );
  }
  return value;
}

const assertId = (id: string) => {
  if (!/^\d{1,20}$/.test(String(id))) throw new Error('BAD_INPUT');
};

export class BasalamService {
  constructor(private client: BasalamClient, private vault: TokenVault) {}

  visibleTabs(user: PublicUser | null): Tab[] {
    if (!user) return [];
    return TABS.filter(
      (t) => (user.role === 'admin' || user.tabs.includes(t)) && TAB_SCOPES[t].some((s) => this.vault.usable(s)),
    );
  }

  private assertTab(user: PublicUser, tab: Tab): void {
    if (!this.visibleTabs(user).includes(tab)) throw new Error('FORBIDDEN');
  }

  private pick(scopes: Scope[]): Scope {
    const scope = scopes.find((s) => this.vault.usable(s));
    if (!scope) throw new ApiError('NO_TOKEN');
    return scope;
  }

  private me(scope: Scope) {
    return this.client.request<{ id?: number; vendor?: { id?: number } }>(scope, EP.me);
  }

  async load(user: PublicUser, tab: Tab): Promise<unknown> {
    this.assertTab(user, tab);
    const scope = this.pick(TAB_SCOPES[tab]);
    let data: unknown;
    if (tab === 'profile') data = await this.me(scope);
    else if (tab === 'parcels') data = await this.client.request(scope, EP.vendorParcels);
    else if (tab === 'orders') {
      data = await this.client.request(scope, scope === 'order-processing' ? EP.vendorParcels : EP.customerOrders);
    } else if (tab === 'chat') data = await this.client.request(scope, EP.chats);
    else if (tab === 'products') {
      const vendorId = (await this.me(scope))?.vendor?.id;
      if (!vendorId) throw new ApiError('NO_VENDOR');
      data = await this.client.request(scope, EP.vendorProducts(String(vendorId)));
    } else {
      const userId = (await this.me(scope))?.id;
      if (!userId) throw new ApiError('API_ERROR');
      data = await this.client.request(scope, EP.walletBalance(String(userId)));
    }
    return sanitize(data);
  }

  async confirmParcel(user: PublicUser, id: string): Promise<unknown> {
    this.assertTab(user, 'parcels');
    assertId(id);
    const scope = this.pick(['vendor.parcel.write']);
    return sanitize(await this.client.request(scope, EP.confirmParcel(id), { method: 'POST' }));
  }

  async updateStock(user: PublicUser, id: string, stock: number): Promise<unknown> {
    this.assertTab(user, 'products');
    assertId(id);
    if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) throw new Error('BAD_INPUT');
    const scope = this.pick(['vendor.product.write']);
    return sanitize(await this.client.request(scope, EP.product(id), { method: 'PATCH', body: { stock } }));
  }

  /** A write scope or a scope without its own probe only proves that Basalam accepts the token. */
  async test(scope: Scope): Promise<void> {
    const probe = PROBES[scope];
    try {
      await this.client.request(scope, probe ?? EP.me);
      this.vault.setStatus(scope, 'ok', probe ? undefined : 'TOKEN_ONLY');
    } catch (e) {
      const code = e instanceof Error ? e.message : 'API_ERROR';
      const rejected = ['UNAUTHORIZED', 'SCOPE_DENIED', 'REFRESH_FAILED'].includes(code);
      this.vault.setStatus(scope, rejected ? 'invalid' : 'untested', code);
    }
  }
}
