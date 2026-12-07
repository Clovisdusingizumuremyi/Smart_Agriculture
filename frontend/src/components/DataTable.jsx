import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmptyState, tx } from './ui';
import { t } from '../i18n';

/**
 * Reusable table with text search, an optional select filter and client-side pagination.
 * columns: [{ key, header, render?(row), search?: (row)=>string, className? }]
 * filter:  { label, options:[{value,label}], get:(row)=>value }
 */
export default function DataTable({ columns, rows = [], pageSize = 10, filter, searchPlaceholder = 'Search...', empty, actions, onRowClick }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter && f && String(filter.get(r)) !== f) return false;
      if (!term) return true;
      return columns.some((c) => {
        const v = c.search ? c.search(r) : r[c.key];
        return v != null && String(v).toLowerCase().includes(term);
      });
    });
  }, [rows, q, f, columns, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const slice = filtered.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="card overflow-hidden">
      <div className="no-print flex flex-col gap-2 border-b border-slate-200 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder={tx(searchPlaceholder)} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label={t('Search')} />
        </div>
        {filter && (
          <select className="input sm:w-52" value={f} onChange={(e) => { setF(e.target.value); setPage(1); }} aria-label={filter.label}>
            <option value="">{t('All {what}', { what: t(filter.label) })}</option>
            {filter.options.map((o) => <option key={o.value} value={o.value}>{tx(o.label)}</option>)}
          </select>
        )}
        {actions}
      </div>
      {slice.length === 0 ? (
        empty || <EmptyState title={rows.length ? 'No matching records' : 'No records yet'} />
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50"><tr>{columns.map((c) => <th key={c.key} className={`th ${c.className || ''}`}>{tx(c.header)}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {slice.map((r, i) => (
                <tr key={r.id ?? i} className={`hover:bg-slate-50 ${onRowClick ? 'cursor-pointer' : ''}`} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  {columns.map((c) => <td key={c.key} className={`td ${c.className || ''}`}>{c.render ? c.render(r) : (typeof r[c.key] === 'string' ? t(r[c.key]) : r[c.key]) ?? '—'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="no-print flex items-center justify-between border-t border-slate-200 px-4 py-2.5 text-sm text-slate-500">
        <span>{t(filtered.length === 1 ? '{n} record' : '{n} records', { n: filtered.length })}</span>
        <div className="flex items-center gap-2">
          <button className="btn-ghost" disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label={t('Previous page')}><ChevronLeft className="h-4 w-4" /></button>
          <span>{t('Page {current} / {pages}', { current, pages })}</span>
          <button className="btn-ghost" disabled={current >= pages} onClick={() => setPage(current + 1)} aria-label={t('Next page')}><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
