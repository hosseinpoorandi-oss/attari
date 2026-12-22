import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AuthService, type UserDb } from '../electron/core/auth';
import { BasalamClient } from '../electron/core/basalam/client';
import { BasalamService, sanitize } from '../electron/core/basalam/service';
import { Connectivity } from '../electron/core/connectivity';
import { JsonStore } from '../electron/core/store';
import { TokenVault, type VaultDb } from '../electron/core/vault';

const dir = () => mkdtempSync(join(tmpdir(), 'attari-'));
const cipher = {
  available: () => true,
  encrypt: (s: string) => Buffer.from(s).reverse().toString('base64'),
  decrypt: (s: string) => Buffer.from(s, 'base64').reverse().toString(),
};
const users = (d: string) => new JsonStore<UserDb>(join(d, 'u.json'), () => ({ users: [] }));
const vaultIn = (d: string) => new TokenVault(new JsonStore<VaultDb>(join(d, 'v.json'), () => ({ tokens: {} })), cipher);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

test('registration closes after the first admin, and operators are restricted', async () => {
  const d = dir();
  const auth = new AuthService(users(d));
  await auth.createInitialAdmin('admin', 'password123');
  await assert.rejects(auth.createInitialAdmin('other', 'password123'), /REGISTRATION_CLOSED/);
  await auth.create('op1', 'password123', 'operator', ['orders']);
  assert.ok(!readFileSync(join(d, 'u.json'), 'utf8').includes('password123'));
  auth.logout();
  await auth.login('op1', 'password123');
  assert.throws(() => auth.list(), /FORBIDDEN/);
});

test('five wrong passwords lock the login', async () => {
  const auth = new AuthService(users(dir()));
  await auth.createInitialAdmin('admin', 'password123');
  for (let i = 0; i < 5; i++) await assert.rejects(auth.login('admin', 'wrong-pass'), /BAD_LOGIN/);
  await assert.rejects(auth.login('admin', 'password123'), /LOCKED/);
});

test('a damaged user file does not reopen registration', () => {
  const d = dir();
  writeFileSync(join(d, 'u.json'), '{broken');
  assert.throws(() => new AuthService(users(d)).needsSetup(), /STORE_CORRUPT/);
});

test('tokens are not stored or reported in clear text', () => {
  const d = dir();
  const vault = vaultIn(d);
  vault.save('customer.chat.read', { access: 'SECRET-A', refresh: 'SECRET-R', label: 'x' });
  assert.ok(!readFileSync(join(d, 'v.json'), 'utf8').includes('SECRET'));
  assert.ok(!JSON.stringify(vault.info()).includes('SECRET'));
});

test('401 refreshes once, rotates shared tokens, and retries', async () => {
  const vault = vaultIn(dir());
  vault.save('vendor.parcel.read', { access: 'old', refresh: 'r1', label: '' });
  vault.save('vendor.parcel.write', { access: 'old', refresh: 'r1', label: '' });
  const client = new BasalamClient(vault, async (url, init) => {
    if (url.includes('oauth')) return json({ access_token: 'new', refresh_token: 'r2' });
    const sent = (init!.headers as Record<string, string>).Authorization;
    return sent === 'Bearer new' ? json({ ok: 1 }) : json({}, 401);
  }, async () => {}, 0);
  assert.deepEqual(await client.request('vendor.parcel.read', '/x'), { ok: 1 });
  assert.deepEqual(vault.secrets('vendor.parcel.write'), { access: 'new', refresh: 'r2' });
});

test('429 is retried, failed writes are not', async () => {
  const vault = vaultIn(dir());
  vault.save('vendor.parcel.read', { access: 'a', label: '' });
  let calls = 0;
  const client = new BasalamClient(vault, async () => (++calls === 1 ? json({}, 429) : json({ n: calls })), async () => {}, 0);
  assert.deepEqual(await client.request('vendor.parcel.read', '/x'), { n: 2 });
  calls = 0;
  const failing = new BasalamClient(vault, async () => { calls++; return json({}, 500); }, async () => {}, 0);
  await assert.rejects(failing.request('vendor.parcel.read', '/x', { method: 'POST' }), /API_ERROR/);
  assert.equal(calls, 1);
});

test('tabs follow tokens and permissions; rejected tokens hide tabs', async () => {
  const vault = vaultIn(dir());
  vault.save('vendor.parcel.read', { access: 'a', label: '' });
  vault.save('customer.chat.read', { access: 'b', label: '' });
  const service = new BasalamService(new BasalamClient(vault, async () => json({}, 403), async () => {}, 0), vault);
  const operator = { id: '1', username: 'op', role: 'operator' as const, tabs: ['parcels' as const] };
  assert.deepEqual(service.visibleTabs(operator), ['parcels']);
  await assert.rejects(service.load(operator, 'chat'), /FORBIDDEN/);
  await service.test('vendor.parcel.read');
  assert.deepEqual(service.visibleTabs(operator), []);
});

test('credential-like fields are removed from responses', () => {
  assert.deepEqual(sanitize({ a: [{ access_token: 'x', name: 'n' }] }), { a: [{ name: 'n' }] });
});

test('offline is detected and blocks actions', async () => {
  const net = new Connectivity(async () => { throw new Error('down'); });
  await assert.rejects(net.assertOnline(), /OFFLINE/);
});
