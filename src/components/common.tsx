import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const logos = import.meta.glob('../assets/logo-attari.png', { eager: true, query: '?url', import: 'default' });
const logo = Object.values(logos)[0] as string | undefined;

export function Logo({ size = 64 }: { size?: number }) {
  return logo ? (
    <img src={logo} width={size} height={size} alt="logo" className="object-contain" />
  ) : (
    <div style={{ width: size, height: size, fontSize: size / 2 }} className="grid place-items-center rounded-full bg-olive-700/15">🌿</div>
  );
}

export function LanguageSwitch() {
  const { i18n } = useTranslation();
  const next = i18n.language === 'fa' ? 'en' : 'fa';
  return (
    <button type="button" className="btn-soft" onClick={() => void i18n.changeLanguage(next)}>
      {next === 'fa' ? 'فارسی' : 'English'}
    </button>
  );
}

export function ErrorText({ code }: { code: string }) {
  const { t } = useTranslation();
  if (!code) return null;
  return <p role="alert" className="text-sm text-red-700">{t(`err.${code}`, { defaultValue: t('err.UNKNOWN') })}</p>;
}

/** Runs a bridge call, tracking busy and error state. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run<T>(call: () => Promise<{ ok: true; data: T } | { ok: false; error: string }>): Promise<T | undefined> {
    setBusy(true);
    setError('');
    try {
      const res = await call();
      if (res.ok) return res.data;
      setError(res.error);
    } catch {
      setError('UNKNOWN');
    } finally {
      setBusy(false);
    }
    return undefined;
  }
  return { busy, error, run };
}
