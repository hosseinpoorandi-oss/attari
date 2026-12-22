import { app, BrowserWindow, ipcMain, Menu, net, safeStorage, shell } from 'electron';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppState, Result, Role, Scope, Tab } from '../shared/types';
import { AuthService, type UserDb } from './core/auth';
import { BasalamClient } from './core/basalam/client';
import { BasalamService } from './core/basalam/service';
import { Connectivity } from './core/connectivity';
import { JsonStore } from './core/store';
import { TokenVault, type Cipher, type VaultDb } from './core/vault';

const devUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;

function createWindow(): void {
  const indexFile = join(__dirname, '../dist/index.html');
  const home = devUrl ?? pathToFileURL(indexFile).toString();
  const win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 1024, minHeight: 680,
    backgroundColor: '#f6f3ea',
    title: 'Haj Khalil Dastaviz & Sons',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false,
      devTools: !app.isPackaged,
    },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(home)) e.preventDefault(); });
  if (devUrl) void win.loadURL(devUrl);
  else void win.loadFile(indexFile);
}

function registerIpc(): void {
  const dir = app.getPath('userData');
  const cipher: Cipher = {
    available: () => safeStorage.isEncryptionAvailable(),
    encrypt: (plain) => safeStorage.encryptString(plain).toString('base64'),
    decrypt: (data) => safeStorage.decryptString(Buffer.from(data, 'base64')),
  };
  const auth = new AuthService(new JsonStore<UserDb>(join(dir, 'users.json'), () => ({ users: [] })));
  const vault = new TokenVault(new JsonStore<VaultDb>(join(dir, 'vault.json'), () => ({ tokens: {} })), cipher);
  const fetcher = (url: string, init?: RequestInit) => net.fetch(url, init);
  const connectivity = new Connectivity(fetcher);
  const api = new BasalamService(new BasalamClient(vault, fetcher), vault);

  const state = (): AppState => {
    const user = auth.current();
    return { needsSetup: auth.needsSetup(), user, tabs: api.visibleTabs(user) };
  };

  /** Every channel returns a Result. Errors cross the bridge as short codes, never as raw messages. */
  const handle = (channel: string, fn: (...args: any[]) => unknown, online = true) => {
    ipcMain.handle(channel, async (_e, ...args): Promise<Result<unknown>> => {
      try {
        if (online) await connectivity.assertOnline();
        return { ok: true, data: await fn(...args) };
      } catch (e) {
        const message = e instanceof Error ? e.message : '';
        return { ok: false, error: /^[A-Z_]+$/.test(message) ? message : 'UNKNOWN' };
      }
    });
  };

  handle('health', (force?: boolean) => connectivity.check(!!force), false);
  handle('state', state);
  handle('setup', async (u: string, p: string) => {
    // Tokens left over from a deleted user file are wiped, so a new "first admin" cannot use them.
    await auth.createInitialAdmin(u, p, () => vault.clear());
    return state();
  });
  handle('login', async (u: string, p: string) => { await auth.login(u, p); return state(); });
  handle('logout', () => { auth.logout(); return state(); }, false);

  handle('users:list', () => auth.list());
  handle('users:create', (u: string, p: string, r: Role, t: Tab[]) => auth.create(u, p, r, t));
  handle('users:update', (id: string, patch: { password?: string; tabs?: Tab[] }) => auth.update(id, patch ?? {}));
  handle('users:remove', (id: string) => auth.remove(id));

  const admin = <T>(fn: () => T): T => { auth.requireAdmin(); return fn(); };
  handle('tokens:list', () => admin(() => vault.info()));
  handle('tokens:save', (scope: Scope, input) => admin(() => { vault.save(scope, input); return vault.info(); }));
  handle('tokens:remove', (scope: Scope) => admin(() => { vault.remove(scope); return vault.info(); }));
  handle('tokens:test', (scope: Scope) => admin(async () => { await api.test(scope); return vault.info(); }));
  handle('tokens:client', (c: { clientId: string; clientSecret: string }) =>
    admin(() => { vault.setClient(c.clientId, c.clientSecret); return true; }));

  handle('data:load', (tab: Tab) => api.load(auth.requireUser(), tab));
  handle('data:confirmParcel', (id: string) => api.confirmParcel(auth.requireUser(), id));
  handle('data:updateStock', (id: string, stock: number) => api.updateStock(auth.requireUser(), id, stock));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  void app.whenReady().then(() => {
    app.setAppUserModelId('ir.dastaviz.attari');
    if (app.isPackaged) Menu.setApplicationMenu(null);
    registerIpc();
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
