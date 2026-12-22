export const SCOPES = [
  'order-processing',
  'vendor.profile.read', 'vendor.profile.write',
  'customer.profile.read', 'customer.profile.write',
  'vendor.product.read', 'vendor.product.write',
  'customer.order.read', 'customer.order.write',
  'vendor.parcel.read', 'vendor.parcel.write',
  'customer.wallet.read', 'customer.wallet.write',
  'customer.chat.read', 'customer.chat.write',
] as const;
export type Scope = (typeof SCOPES)[number];

export const TABS = ['orders', 'products', 'parcels', 'profile', 'wallet', 'chat'] as const;
export type Tab = (typeof TABS)[number];

/** A tab appears when at least one of these scopes has a usable token. */
export const TAB_SCOPES: Record<Tab, Scope[]> = {
  orders: ['order-processing', 'customer.order.read'],
  products: ['vendor.product.read'],
  parcels: ['vendor.parcel.read'],
  profile: ['vendor.profile.read', 'customer.profile.read'],
  wallet: ['customer.wallet.read'],
  chat: ['customer.chat.read'],
};

export type Role = 'admin' | 'operator';
export interface PublicUser { id: string; username: string; role: Role; tabs: Tab[] }

export type TokenStatus = 'untested' | 'ok' | 'invalid';
/** What the renderer may know about a token. It never contains the token itself. */
export interface TokenInfo {
  scope: Scope;
  label: string;
  hasAccess: boolean;
  hasRefresh: boolean;
  status: TokenStatus;
  testedAt?: string;
  detail?: string;
}

export interface Health { internet: boolean; api: boolean; checkedAt: string }
export interface AppState { needsSetup: boolean; user: PublicUser | null; tabs: Tab[] }
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export interface Bridge {
  health(force?: boolean): Promise<Result<Health>>;
  state(): Promise<Result<AppState>>;
  setup(username: string, password: string): Promise<Result<AppState>>;
  login(username: string, password: string): Promise<Result<AppState>>;
  logout(): Promise<Result<AppState>>;
  users: {
    list(): Promise<Result<PublicUser[]>>;
    create(username: string, password: string, role: Role, tabs: Tab[]): Promise<Result<PublicUser[]>>;
    update(id: string, patch: { password?: string; tabs?: Tab[] }): Promise<Result<PublicUser[]>>;
    remove(id: string): Promise<Result<PublicUser[]>>;
  };
  tokens: {
    list(): Promise<Result<TokenInfo[]>>;
    save(scope: Scope, input: { access?: string; refresh?: string; label: string }): Promise<Result<TokenInfo[]>>;
    remove(scope: Scope): Promise<Result<TokenInfo[]>>;
    test(scope: Scope): Promise<Result<TokenInfo[]>>;
    client(input: { clientId: string; clientSecret: string }): Promise<Result<true>>;
  };
  data: {
    load(tab: Tab): Promise<Result<unknown>>;
    confirmParcel(id: string): Promise<Result<unknown>>;
    updateStock(productId: string, stock: number): Promise<Result<unknown>>;
  };
}
