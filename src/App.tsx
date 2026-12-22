import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { AppState, Health } from '../shared/types';
import { ErrorText, LanguageSwitch } from './components/common';
import AuthScreen from './pages/AuthScreen';
import Shell from './pages/Shell';

export default function App() {
  const { t } = useTranslation();
  const [health, setHealth] = useState<Health | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const check = useCallback(async (force = false) => {
    setChecking(true);
    const res = await window.attari.health(force);
    setHealth(res.ok ? res.data : { internet: false, api: false, checkedAt: new Date().toISOString() });
    setChecking(false);
  }, []);

  useEffect(() => {
    void check(true);
    const timer = setInterval(() => void check(true), 15_000);
    const now = () => void check(true);
    window.addEventListener('online', now);
    window.addEventListener('offline', now);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', now);
      window.removeEventListener('offline', now);
    };
  }, [check]);

  const online = !!health?.internet;

  useEffect(() => {
    if (!online) return;
    void window.attari.state().then((res) => {
      if (res.ok) { setState(res.data); setError(''); } else setError(res.error);
    });
  }, [online]);

  return (
    <MotionConfig reducedMotion="user">
      {/* inert blocks mouse and keyboard while offline, without losing what was typed */}
      <div {...(health && !online ? { inert: '' } : {})}>
        {state ? (
          state.user
            ? <Shell state={state} health={health!} onState={setState} />
            : <AuthScreen needsSetup={state.needsSetup} onState={setState} />
        ) : (
          <div className="grid h-screen place-items-center">{error ? <ErrorText code={error} /> : t('loading')}</div>
        )}
      </div>

      <AnimatePresence>
        {health && !online && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-[#f6f3ea]/95 p-8 text-center backdrop-blur-lg"
          >
            <div className="glass max-w-md space-y-4 p-10">
              <div className="text-5xl">📡</div>
              <h1 className="text-2xl font-bold">{t('offline.title')}</h1>
              <p>{t('offline.body')}</p>
              <div className="flex justify-center gap-3">
                <button autoFocus className="btn" disabled={checking} onClick={() => void check(true)}>{t('offline.retry')}</button>
                <LanguageSwitch />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
