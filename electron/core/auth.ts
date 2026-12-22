import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { TABS, type PublicUser, type Role, type Tab } from '../../shared/types';
import type { JsonStore } from './store';

const derive = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export interface UserRecord extends PublicUser { salt: string; hash: string }
export interface UserDb { users: UserRecord[] }

const toPublic = ({ id, username, role, tabs }: UserRecord): PublicUser => ({ id, username, role, tabs });
const cleanTabs = (tabs: unknown): Tab[] =>
  Array.isArray(tabs) ? TABS.filter((t) => tabs.includes(t)) : [];

function validate(username: unknown, password: unknown): void {
  if (typeof username !== 'string' || !/^[\p{L}\p{N}._-]{3,32}$/u.test(username)) throw new Error('BAD_USERNAME');
  validatePassword(password);
}
function validatePassword(password: unknown): void {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new Error('BAD_PASSWORD');
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return { salt: salt.toString('hex'), hash: (await derive(password, salt, 64)).toString('hex') };
}

export class AuthService {
  private sessionId: string | null = null;
  private failures = 0;
  private lockedUntil = 0;
  private creatingAdmin = false;

  constructor(private db: JsonStore<UserDb>, private now: () => number = Date.now) {}

  needsSetup(): boolean { return this.db.read().users.length === 0; }

  current(): PublicUser | null {
    const user = this.db.read().users.find((u) => u.id === this.sessionId);
    return user ? toPublic(user) : null;
  }

  requireUser(): PublicUser {
    const user = this.current();
    if (!user) throw new Error('UNAUTHENTICATED');
    return user;
  }

  requireAdmin(): PublicUser {
    const user = this.requireUser();
    if (user.role !== 'admin') throw new Error('FORBIDDEN');
    return user;
  }

  /** Works only while no user exists. */
  async createInitialAdmin(username: string, password: string, beforeCreate?: () => void): Promise<PublicUser> {
    if (this.creatingAdmin || !this.needsSetup()) throw new Error('REGISTRATION_CLOSED');
    validate(username, password);
    this.creatingAdmin = true;
    try {
      beforeCreate?.();
      const record: UserRecord = { id: randomUUID(), username, role: 'admin', tabs: [...TABS], ...(await hashPassword(password)) };
      this.db.write({ users: [record] });
      this.sessionId = record.id;
      return toPublic(record);
    } finally {
      this.creatingAdmin = false;
    }
  }

  async login(username: string, password: string): Promise<PublicUser> {
    if (this.now() < this.lockedUntil) throw new Error('LOCKED');
    if (typeof username !== 'string' || typeof password !== 'string') throw new Error('BAD_LOGIN');
    const user = this.db.read().users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    const salt = user ? Buffer.from(user.salt, 'hex') : randomBytes(16);
    const actual = await derive(password.slice(0, 128), salt, 64);
    if (!user || !timingSafeEqual(actual, Buffer.from(user.hash, 'hex'))) {
      if (++this.failures >= 5) {
        this.failures = 0;
        this.lockedUntil = this.now() + 60_000;
      }
      throw new Error('BAD_LOGIN');
    }
    this.failures = 0;
    this.sessionId = user.id;
    return toPublic(user);
  }

  logout(): void { this.sessionId = null; }

  list(): PublicUser[] {
    this.requireAdmin();
    return this.db.read().users.map(toPublic);
  }

  async create(username: string, password: string, role: Role, tabs: Tab[]): Promise<PublicUser[]> {
    this.requireAdmin();
    validate(username, password);
    if (role !== 'admin' && role !== 'operator') throw new Error('BAD_INPUT');
    const secret = await hashPassword(password);
    const { users } = this.db.read();
    if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) throw new Error('USERNAME_TAKEN');
    users.push({ id: randomUUID(), username, role, tabs: role === 'admin' ? [...TABS] : cleanTabs(tabs), ...secret });
    this.db.write({ users });
    return this.list();
  }

  async update(id: string, patch: { password?: string; tabs?: Tab[] }): Promise<PublicUser[]> {
    this.requireAdmin();
    let secret = {};
    if (patch.password !== undefined) {
      validatePassword(patch.password);
      secret = await hashPassword(patch.password);
    }
    const { users } = this.db.read();
    const user = users.find((u) => u.id === id);
    if (!user) throw new Error('NOT_FOUND');
    Object.assign(user, secret);
    if (patch.tabs && user.role === 'operator') user.tabs = cleanTabs(patch.tabs);
    this.db.write({ users });
    return this.list();
  }

  remove(id: string): PublicUser[] {
    const me = this.requireAdmin();
    if (me.id === id) throw new Error('CANNOT_REMOVE_SELF');
    this.db.write({ users: this.db.read().users.filter((u) => u.id !== id) });
    return this.list();
  }
}
