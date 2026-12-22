import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { TokenInfo } from '../../shared/types';
import { ErrorText, useAction } from '../components/common';

const badge = { ok: 'bg-green-100 text-green-800', invalid: 'bg-red-100 text-red-800', untested: 'bg-amber-100 text-amber-800' };

/** Token inputs are uncontrolled: their values never enter React state and are cleared after saving. */
function ScopeCard({ info, onList }: { info: TokenInfo; onList: (list: TokenInfo[]) => void }) {
  const { t } = useTranslation();
  const { busy, error, run } = useAction();
  const access = useRef<HTMLInputElement>(null);
  const refresh = useRef<HTMLInputElement>(null);
  const label = useRef<HTMLInputElement>(null);

  async function apply(call: () => ReturnType<typeof window.attari.tokens.list>) {
    const list = await run(call);
    if (list) onList(list);
    return !!list;
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = await apply(() => window.attari.tokens.save(info.scope, {
      access: access.current!.value, refresh: refresh.current!.value, label: label.current!.value,
    }));
    if (ok) {
      form.reset();
      label.current!.value = label.current!.defaultValue;
    }
  }

  return (
    <form onSubmit={save} className="glass space-y-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <code dir="ltr" className="text-sm font-bold">{info.scope}</code>
        {info.hasAccess && <span className={`rounded-full px-3 py-1 text-xs ${badge[info.status]}`}>{t(`tok.${info.status}`)}</span>}
      </div>
      <input ref={label} className="input" dir="auto" placeholder={t('tok.label')} defaultValue={info.label} />
      <input ref={access} className="input" dir="ltr" type="password" autoComplete="off"
        placeholder={info.hasAccess ? t('tok.stored') : t('tok.access')} aria-label={t('tok.access')} />
      <input ref={refresh} className="input" dir="ltr" type="password" autoComplete="off"
        placeholder={info.hasRefresh ? t('tok.stored') : t('tok.refresh')} aria-label={t('tok.refresh')} />
      {info.detail && <p className="text-xs text-olive-800/70">{t(`err.${info.detail}`, { defaultValue: info.detail })}</p>}
      <ErrorText code={error} />
      <div className="flex gap-2">
        <button className="btn" disabled={busy}>{t('tok.save')}</button>
        <button type="button" className="btn-soft" disabled={busy || !info.hasAccess}
          onClick={() => void apply(() => window.attari.tokens.test(info.scope))}>{t('tok.test')}</button>
        <button type="button" className="btn-soft" disabled={busy || !info.hasAccess}
          onClick={() => void apply(() => window.attari.tokens.remove(info.scope))}>{t('tok.remove')}</button>
      </div>
    </form>
  );
}

export default function Tokens({ onChange }: { onChange: () => void }) {
  const { t } = useTranslation();
  const { error, run } = useAction();
  const client = useAction();
  const [list, setList] = useState<TokenInfo[]>([]);

  useEffect(() => { void run(window.attari.tokens.list).then((l) => l && setList(l)); }, []);

  async function saveClient(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const ok = await client.run(() => window.attari.tokens.client({ clientId: String(data.get('id')), clientSecret: String(data.get('secret')) }));
    if (ok) form.reset();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('tok.title')}</h1>
      <p className="text-sm text-olive-800/70">{t('tok.hint')}</p>
      <ErrorText code={error} />
      <form onSubmit={saveClient} className="glass flex flex-wrap items-center gap-2 p-4">
        <span className="w-full text-sm">{t('tok.client')}</span>
        <input name="id" className="input max-w-xs" dir="ltr" placeholder={t('tok.clientId')} />
        <input name="secret" className="input max-w-xs" dir="ltr" type="password" placeholder={t('tok.clientSecret')} />
        <button className="btn" disabled={client.busy}>{t('tok.save')}</button>
        <ErrorText code={client.error} />
      </form>
      <div className="grid gap-4 xl:grid-cols-2">
        {list.map((info) => (
          <ScopeCard key={info.scope} info={info} onList={(l) => { setList(l); onChange(); }} />
        ))}
      </div>
    </div>
  );
}
