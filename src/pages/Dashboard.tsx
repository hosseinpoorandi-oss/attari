import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Health } from '../../shared/types';
import { Logo } from '../components/common';

/** Deliberately takes no role: Admin and Operator see exactly the same dashboard. */
export default function Dashboard({ health }: { health: Health }) {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fa = i18n.language === 'fa';
  const long = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' } as const;
  const jalali = new Intl.DateTimeFormat(`${fa ? 'fa-IR' : 'en-US'}-u-ca-persian`, long).format(now);
  const gregorian = new Intl.DateTimeFormat(`${fa ? 'fa-IR' : 'en-US'}-u-ca-gregory`, long).format(now);
  const clock = now.toLocaleTimeString(fa ? 'fa-IR' : 'en-GB', { hour12: false });

  return (
    <div className="space-y-6">
      <section className="glass flex items-center gap-6 bg-gradient-to-br from-olive-500/25 to-amber-100/50 p-8">
        <Logo size={110} />
        <div>
          <p className="text-sm text-olive-700">{t('dash.welcome')}</p>
          <h1 className="text-3xl font-bold text-olive-800">{t('brand')}</h1>
          <p className="mt-2 text-olive-700">🌿 {t('tagline')}</p>
          <p className="text-sm text-olive-800/70">{t('dash.brandText')}</p>
        </div>
      </section>
      <section className="grid grid-cols-3 gap-4">
        {[['jalali', jalali], ['gregorian', gregorian], ['clock', clock]].map(([key, value]) => (
          <div key={key} className="glass p-5">
            <p className="text-sm text-olive-700">{t(`dash.${key}`)}</p>
            <p className="mt-2 text-lg font-bold tabular-nums">{value}</p>
          </div>
        ))}
      </section>
      <section className="grid grid-cols-2 gap-4">
        {([['internet', health.internet], ['api', health.api]] as const).map(([key, up]) => (
          <div key={key} className="glass flex items-center justify-between p-5">
            <span>{t(`dash.${key}`)}</span>
            <span className="flex items-center gap-2 text-sm">
              <span className={`h-3 w-3 rounded-full ${up ? 'bg-green-600' : 'bg-red-600'}`} />
              {t(up ? 'dash.online' : 'dash.down')}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
