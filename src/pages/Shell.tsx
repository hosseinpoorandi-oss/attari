import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { AppState, Health, Tab } from '../../shared/types';
import { LanguageSwitch, Logo } from '../components/common';
import About from './About';
import Dashboard from './Dashboard';
import Operations from './Operations';
import Tokens from './Tokens';
import Users from './Users';

type Page = 'dashboard' | Tab | 'tokens' | 'users' | 'about';

export default function Shell({ state, health, onState }: { state: AppState; health: Health; onState: (s: AppState) => void }) {
  const { t } = useTranslation();
  const user = state.user!;
  const admin = user.role === 'admin';
  const pages: Page[] = ['dashboard', ...state.tabs, ...(admin ? (['tokens', 'users'] as const) : []), 'about'];
  const [page, setPage] = useState<Page>('dashboard');
  const active = pages.includes(page) ? page : 'dashboard';

  const reload = async () => {
    const res = await window.attari.state();
    if (res.ok) onState(res.data);
  };

  // Re-read tabs after navigation, so token or permission changes show up.
  useEffect(() => { void reload(); }, [page]);

  async function logout() {
    const res = await window.attari.logout();
    if (res.ok) onState(res.data);
  }

  return (
    <div className="flex h-screen">
      <aside className="flex w-60 shrink-0 flex-col gap-1 overflow-y-auto bg-olive-800 p-4 text-white">
        <div className="mb-4 flex flex-col items-center gap-2 text-center">
          <Logo size={72} />
          <span className="text-sm font-bold leading-6">{t('brand')}</span>
        </div>
        {pages.map((p) => (
          <button key={p} onClick={() => setPage(p)} className="relative rounded-xl px-4 py-2 text-start text-sm hover:bg-white/10">
            {active === p && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-olive-500/60" />}
            <span className="relative">{t(`nav.${p}`)}</span>
          </button>
        ))}
        <div className="mt-auto space-y-2 pt-4 text-center text-sm">
          <div>{user.username} · {t(`role.${user.role}`)}</div>
          <div className="flex justify-center gap-2 rounded-xl bg-white/90 p-2">
            <LanguageSwitch />
            <button className="btn-soft" onClick={() => void logout()}>{t('auth.logout')}</button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        <motion.div key={active} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          {active === 'dashboard' ? <Dashboard health={health} />
            : active === 'tokens' ? <Tokens onChange={() => void reload()} />
            : active === 'users' ? <Users me={user.id} />
            : active === 'about' ? <About />
            : <Operations tab={active} />}
        </motion.div>
      </main>
    </div>
  );
}
