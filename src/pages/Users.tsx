import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { TABS, type PublicUser, type Role, type Tab } from '../../shared/types';
import { ErrorText, useAction } from '../components/common';

function TabPicker({ value, onChange }: { value: Tab[]; onChange: (tabs: Tab[]) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>{t('users.tabs')}:</span>
      {TABS.map((tab) => (
        <label key={tab} className="flex items-center gap-1">
          <input type="checkbox" className="accent-olive-700" checked={value.includes(tab)}
            onChange={(e) => onChange(e.target.checked ? [...value, tab] : value.filter((x) => x !== tab))} />
          {t(`nav.${tab}`)}
        </label>
      ))}
    </div>
  );
}

export default function Users({ me }: { me: string }) {
  const { t } = useTranslation();
  const { busy, error, run } = useAction();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('operator');
  const [tabs, setTabs] = useState<Tab[]>([...TABS]);
  const [passwords, setPasswords] = useState<Record<string, string>>({});

  async function apply(call: () => ReturnType<typeof window.attari.users.list>) {
    const list = await run(call);
    if (list) setUsers(list);
    return !!list;
  }
  useEffect(() => { void apply(window.attari.users.list); }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await apply(() => window.attari.users.create(username.trim(), password, role, tabs))) {
      setUsername('');
      setPassword('');
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('users.title')}</h1>
      <form onSubmit={add} className="glass space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <input className="input max-w-xs" dir="auto" required placeholder={t('auth.username')} value={username} onChange={(e) => setUsername(e.target.value)} />
          <input className="input max-w-xs" dir="ltr" type="password" required minLength={8} placeholder={t('auth.password')} value={password} onChange={(e) => setPassword(e.target.value)} />
          <select className="input max-w-[10rem]" aria-label={t('users.role')} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="operator">{t('role.operator')}</option>
            <option value="admin">{t('role.admin')}</option>
          </select>
          <button className="btn" disabled={busy}>{t('users.add')}</button>
        </div>
        {role === 'operator' && <TabPicker value={tabs} onChange={setTabs} />}
      </form>
      <ErrorText code={error} />
      {users.map((u) => (
        <div key={u.id} className="glass space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <b className="me-auto" dir="auto">{u.username} · {t(`role.${u.role}`)}</b>
            <input className="input max-w-[14rem]" dir="ltr" type="password" placeholder={t('users.newPassword')}
              value={passwords[u.id] ?? ''} onChange={(e) => setPasswords({ ...passwords, [u.id]: e.target.value })} />
            <button className="btn-soft" disabled={busy || !passwords[u.id]}
              onClick={() => void apply(() => window.attari.users.update(u.id, { password: passwords[u.id] }))
                .then((ok) => ok && setPasswords({ ...passwords, [u.id]: '' }))}>
              {t('users.setPassword')}
            </button>
            {u.id !== me && (
              <button className="btn-soft" disabled={busy}
                onClick={() => { if (confirm(t('users.removeAsk', { name: u.username }))) void apply(() => window.attari.users.remove(u.id)); }}>
                {t('users.remove')}
              </button>
            )}
          </div>
          {u.role === 'operator' && <TabPicker value={u.tabs} onChange={(next) => void apply(() => window.attari.users.update(u.id, { tabs: next }))} />}
        </div>
      ))}
    </div>
  );
}
