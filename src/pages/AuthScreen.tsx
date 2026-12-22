import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { AppState } from '../../shared/types';
import { ErrorText, LanguageSwitch, Logo, useAction } from '../components/common';

export default function AuthScreen({ needsSetup, onState }: { needsSetup: boolean; onState: (s: AppState) => void }) {
  const { t } = useTranslation();
  const { busy, error, run } = useAction();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next = await run(() => (needsSetup ? window.attari.setup : window.attari.login)(username.trim(), password));
    if (next) onState(next);
  }

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="glass w-full max-w-sm space-y-4 p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo size={96} />
          <h1 className="text-lg font-bold text-olive-800">{t('brand')}</h1>
          <h2 className="text-xl font-bold">{t(needsSetup ? 'auth.setupTitle' : 'auth.loginTitle')}</h2>
          {needsSetup && <p className="text-sm text-olive-800/70">{t('auth.setupHint')}</p>}
        </div>
        <label className="block text-sm">{t('auth.username')}
          <input className="input mt-1" dir="auto" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} />
        </label>
        <label className="block text-sm">{t('auth.password')}
          <input className="input mt-1" dir="ltr" type="password" required minLength={needsSetup ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {needsSetup && <p className="text-xs text-olive-800/60">{t('auth.passwordHint')}</p>}
        <ErrorText code={error} />
        <button className="btn w-full" disabled={busy}>{t(needsSetup ? 'auth.setup' : 'auth.login')}</button>
        <div className="text-center"><LanguageSwitch /></div>
      </motion.form>
    </div>
  );
}
