import { SCOPES, type Scope, type TokenInfo, type TokenStatus } from '../../shared/types';
import type { JsonStore } from './store';

/** Implemented with Electron safeStorage (Windows DPAPI) in main.ts. */
export interface Cipher {
  available(): boolean;
  encrypt(plain: string): string;
  decrypt(data: string): string;
}

interface TokenRecord {
  label: string;
  access: string;
  refresh?: string;
  status: TokenStatus;
  testedAt?: string;
  detail?: string;
}
export interface VaultDb {
  tokens: Partial<Record<Scope, TokenRecord>>;
  client?: { id: string; secret: string };
}

export class TokenVault {
  constructor(private db: JsonStore<VaultDb>, private cipher: Cipher) {}

  private seal(value: string): string {
    if (!this.cipher.available()) throw new Error('ENCRYPTION_UNAVAILABLE');
    return this.cipher.encrypt(value);
  }

  private assertScope(scope: Scope): void {
    if (!SCOPES.includes(scope)) throw new Error('BAD_INPUT');
  }

  info(): TokenInfo[] {
    const { tokens } = this.db.read();
    return SCOPES.map((scope) => {
      const r = tokens[scope];
      return {
        scope, label: r?.label ?? '', hasAccess: !!r?.access, hasRefresh: !!r?.refresh,
        status: r?.status ?? 'untested', testedAt: r?.testedAt, detail: r?.detail,
      };
    });
  }

  usable(scope: Scope): boolean {
    const r = this.db.read().tokens[scope];
    return !!r?.access && r.status !== 'invalid';
  }

  /** Empty access/refresh keeps the stored value. */
  save(scope: Scope, input: { access?: string; refresh?: string; label: string }): void {
    this.assertScope(scope);
    const db = this.db.read();
    const old = db.tokens[scope];
    const access = input.access?.trim();
    const refresh = input.refresh?.trim();
    if (!access && !old) throw new Error('ACCESS_REQUIRED');
    db.tokens[scope] = {
      label: String(input.label ?? '').slice(0, 60),
      access: access ? this.seal(access) : old!.access,
      refresh: refresh ? this.seal(refresh) : old?.refresh,
      status: access || refresh ? 'untested' : old!.status,
      testedAt: access || refresh ? undefined : old?.testedAt,
    };
    this.db.write(db);
  }

  secrets(scope: Scope): { access: string; refresh?: string } | null {
    const r = this.db.read().tokens[scope];
    if (!r) return null;
    return { access: this.cipher.decrypt(r.access), refresh: r.refresh ? this.cipher.decrypt(r.refresh) : undefined };
  }

  /** Stores rotated tokens on every scope that shared the old refresh token. */
  rotate(oldRefresh: string, access: string, refresh: string): void {
    const db = this.db.read();
    for (const r of Object.values(db.tokens)) {
      if (r?.refresh && this.cipher.decrypt(r.refresh) === oldRefresh) {
        r.access = this.seal(access);
        r.refresh = this.seal(refresh);
      }
    }
    this.db.write(db);
  }

  setStatus(scope: Scope, status: TokenStatus, detail?: string): void {
    const db = this.db.read();
    const r = db.tokens[scope];
    if (!r) return;
    Object.assign(r, { status, detail, testedAt: new Date().toISOString() });
    this.db.write(db);
  }

  remove(scope: Scope): void {
    const db = this.db.read();
    delete db.tokens[scope];
    this.db.write(db);
  }

  setClient(id: string, secret: string): void {
    const db = this.db.read();
    db.client = id && secret ? { id: id.trim(), secret: this.seal(secret.trim()) } : undefined;
    this.db.write(db);
  }

  client(): { id: string; secret: string } | undefined {
    const c = this.db.read().client;
    return c ? { id: c.id, secret: this.cipher.decrypt(c.secret) } : undefined;
  }

  clear(): void { this.db.write({ tokens: {} }); }
}
