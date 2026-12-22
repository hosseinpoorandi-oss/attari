import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Tab } from '../../shared/types';
import { ErrorText, useAction } from '../components/common';

type Row = Record<string, unknown>;

/** Column -> response keys to try. Adjust after inspecting real Basalam responses. */
const COLUMNS: [string, string[]][] = [
  ['id', ['id']],
  ['name', ['title', 'name', 'first_name', 'description']],
  ['status', ['status']],
  ['amount', ['primary_price', 'price', 'total_amount', 'amount', 'balance']],
  ['qty', ['inventory', 'stock']],
  ['date', ['created_at', 'updated_at']],
];

function toRows(data: unknown): Row[] {
  if (Array.isArray(data)) return data.filter((x): x is Row => !!x && typeof x === 'object');
  if (data && typeof data === 'object') {
    const o = data as Row;
    for (const key of ['data', 'result', 'items', 'results', 'products', 'chats', 'parcels', 'orders']) {
      if (o[key] && typeof o[key] === 'object') return toRows(o[key]);
    }
    return [o];
  }
  return [];
}

function cell(row: Row, keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    if (v && typeof v === 'object') {
      const o = v as Row;
      const inner = o.name ?? o.title ?? o.value;
      if (inner !== undefined) return String(inner);
    }
  }
  return '—';
}

export default function Operations({ tab }: { tab: Tab }) {
  const { t } = useTranslation();
  const { busy, error, run } = useAction();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [done, setDone] = useState(false);
  const [stock, setStock] = useState<Record<string, string>>({});

  async function load() {
    const data = await run(() => window.attari.data.load(tab));
    setRows(data === undefined ? null : toRows(data));
  }
  useEffect(() => { setRows(null); setDone(false); void load(); }, [tab]);

  async function act(call: () => ReturnType<typeof window.attari.data.load>) {
    setDone(false);
    if ((await run(call)) !== undefined) {
      setDone(true);
      await load();
    }
  }

  const columns = COLUMNS.filter(([, keys]) => rows?.some((r) => cell(r, keys) !== '—'));
  const actions = tab === 'parcels' || tab === 'products';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t(`nav.${tab}`)}</h1>
        <button className="btn" disabled={busy} onClick={() => void load()}>{t('ops.refresh')}</button>
      </div>
      <ErrorText code={error} />
      {done && <p className="text-sm text-green-700">{t('ops.done')}</p>}
      {busy && !rows && <p>{t('loading')}</p>}
      {rows && (rows.length === 0 || columns.length === 0) && <p className="glass p-6">{t('ops.empty')}</p>}
      {rows && rows.length > 0 && columns.length > 0 && (
        <div className="glass overflow-x-auto p-2">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {columns.map(([key]) => <th key={key} className="p-3 text-start text-olive-700">{t(`ops.${key}`)}</th>)}
                {actions && <th />}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const id = cell(row, ['id']);
                return (
                  <tr key={id === '—' ? i : id} className="border-t border-olive-500/15">
                    {columns.map(([key, keys]) => <td key={key} className="p-3" dir="auto">{cell(row, keys)}</td>)}
                    {actions && id !== '—' && (
                      <td className="p-2">
                        {tab === 'parcels' ? (
                          <button className="btn-soft" disabled={busy}
                            onClick={() => { if (confirm(t('ops.confirmAsk', { id }))) void act(() => window.attari.data.confirmParcel(id)); }}>
                            {t('ops.confirm')}
                          </button>
                        ) : (
                          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void act(() => window.attari.data.updateStock(id, Number(stock[id]))); }}>
                            <input className="input w-24" type="number" min={0} required placeholder={t('ops.stock')}
                              value={stock[id] ?? ''} onChange={(e) => setStock({ ...stock, [id]: e.target.value })} />
                            <button className="btn-soft" disabled={busy}>{t('ops.save')}</button>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
