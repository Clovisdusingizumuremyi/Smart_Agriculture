import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Pencil, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { CHART_COLORS, EXPENSE_CATEGORIES, date, enumOptions, label, money, num, today } from '../utils/format';
import { t } from '../i18n';

const yearAgo = () => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return d.toISOString().slice(0, 10); };

export default function Finance() {
  const { hasRole } = useAuth();
  const [from, setFrom] = useState(yearAgo());
  const [to, setTo] = useState(today());
  const [farmId, setFarmId] = useState('');
  const [groupBy, setGroupBy] = useState('month');
  const summary = useApi(`/finance/summary?from=${from}&to=${to}&groupBy=${groupBy}${farmId ? `&farmId=${farmId}` : ''}`);
  const expenses = useApi('/expenses', { initial: [] });
  const farms = useApi('/farms', { initial: [] });
  const crops = useApi('/finance/crops', { initial: [] });
  const plantings = useApi('/plantings', { initial: [] });
  const crud = useCrud(() => { expenses.reload(); summary.reload(); });
  const s = summary.data;

  return (
    <div>
      <PageHeader icon={Wallet} title={t('Financial Management')} subtitle="Expenses, revenue and estimated profit (Profit = Total Revenue − Total Expenses)"
        actions={hasRole('FARMER') && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Record expense')}</button>} />
      <div className="card no-print mb-6 grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
        <div><label className="label" htmlFor="from">{t('From')}</label><input id="from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="to">{t('To')}</label><input id="to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        <div><label className="label" htmlFor="farm">{t('Farm (expenses)')}</label><select id="farm" className="input" value={farmId} onChange={(e) => setFarmId(e.target.value)}><option value="">{t('All farms')}</option>{farms.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
        <div><label className="label" htmlFor="grp">{t('Report period')}</label><select id="grp" className="input" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}><option value="day">{t('Daily')}</option><option value="month">{t('Monthly')}</option><option value="season">{t('Seasonal (A/B/C)')}</option></select></div>
      </div>
      <ErrorAlert message={summary.error} onRetry={summary.reload} />
      {summary.loading ? <Loading /> : s && (
        <>
          <ProfitLossCard s={s} />
          <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="card p-5 xl:col-span-2">
              <h3 className="mb-3 font-semibold">{t('Revenue, expenses & profit')} ({t(groupBy === 'season' ? 'by season' : groupBy === 'day' ? 'daily' : 'monthly')})</h3>
              {s.series.length === 0 ? <EmptyState title={t('No transactions in this period')} /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={s.series}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="period" tick={{ fontSize: 11 }} /><YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} /><Tooltip formatter={(v) => money(v)} /><Legend />
                    <Bar dataKey="revenue" name={t('Revenue')} fill="#16a34a" radius={[4, 4, 0, 0]} /><Bar dataKey="expenses" name={t('Expenses')} fill="#f59e0b" radius={[4, 4, 0, 0]} /><Bar dataKey="profit" name={t('Profit')} fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card p-5">
              <h3 className="mb-3 font-semibold">{t('Expenses by category')}</h3>
              {s.expensesByCategory.length === 0 ? <EmptyState title={t('No expenses')} /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart><Pie data={s.expensesByCategory.map((e) => ({ ...e, name: label(e.category) }))} dataKey="amount" nameKey="name" outerRadius={100} innerRadius={50}>
                    {s.expensesByCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip formatter={(v) => money(v)} /><Legend /></PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
      <CropTable rows={crops.data} loading={crops.loading} />
      <h3 className="mb-3 font-semibold">{t('Expense records')}</h3>
      {expenses.loading ? <Loading /> : (
        <DataTable rows={expenses.data} filter={{ label: 'categories', options: enumOptions(EXPENSE_CATEGORIES), get: (e) => e.category }}
          columns={[
            { key: 'expenseDate', header: 'Date', render: (e) => date(e.expenseDate) },
            { key: 'category', header: 'Category', render: (e) => <Badge tone="amber">{label(e.category)}</Badge> },
            { key: 'description', header: 'Description' },
            { key: 'farm', header: 'Farm', render: (e) => e.farm?.name || 'General', search: (e) => e.farm?.name },
            { key: 'season', header: 'Season' },
            { key: 'amount', header: 'Amount', render: (e) => <span className="font-medium">{money(e.amount)}</span> },
            { key: 'a', header: '', render: (e) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" onClick={() => crud.setForm({ mode: 'edit', row: e })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/expenses/${e.id}`, message: 'Delete this expense?' })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit expense' : 'Record expense'}
        url={crud.form?.mode === 'edit' ? `/expenses/${crud.form.row.id}` : '/expenses'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, farmId: crud.form.row.farm?.id ?? '', plantingId: crud.form.row.planting?.id ?? '' } : { expenseDate: today(), category: 'SEEDS' }}
        onClose={() => crud.setForm(null)} onSaved={() => { expenses.reload(); summary.reload(); }}
        fields={[
          { name: 'category', label: 'Category', type: 'select', required: true, options: enumOptions(EXPENSE_CATEGORIES) },
          { name: 'amount', label: 'Amount (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'expenseDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'plantingId', label: 'Crop (planting)', type: 'select', placeholder: 'Not for a specific crop', full: true,
            help: 'Link crop costs (seeds, labour...) to the crop so you can see its profit or loss',
            options: plantings.data.map((p) => ({ value: p.id, label: `${t(p.crop.name)} · ${p.field.farm.name} / ${p.field.name}${p.season ? ` · ${p.season}` : ''}` })) },
          { name: 'farmId', label: 'Farm', type: 'select', placeholder: 'General', show: (v) => !v.plantingId, options: farms.data.map((f) => ({ value: f.id, label: f.name })) },
          { name: 'season', label: 'Season', placeholder: 'e.g. 2026A' },
          { name: 'description', label: 'Description', full: true },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}

/**
 * Profit or loss for the selected period, with the calculation shown step by step:
 *   Revenue  = marketplace sales + direct sales
 *   Expenses = recorded expenses + marketplace commission
 *   Result   = Revenue − Expenses  (positive = PROFIT, negative = LOSS)
 */
function ProfitLossCard({ s }) {
  const loss = s.result === 'LOSS';
  const even = s.result === 'BREAK_EVEN';
  const tone = loss ? 'border-red-200 bg-red-50' : even ? 'border-slate-200 bg-slate-50' : 'border-brand-200 bg-brand-50';
  const color = loss ? 'text-red-700' : even ? 'text-slate-700' : 'text-brand-700';
  const Row = ({ label, value, sign, bold, hint }) => (
    <div className={`flex items-baseline justify-between gap-3 py-1.5 ${bold ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
      <span>{sign && <span className="mr-1 inline-block w-3 text-slate-400">{sign}</span>}{t(label)}{hint && <span className="ml-1 text-xs font-normal text-slate-400">({t(hint)})</span>}</span>
      <span className="tabular-nums">{money(value)}</span>
    </div>
  );
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-5">
      <div className={`card flex flex-col justify-center border-2 p-6 lg:col-span-2 ${tone}`}>
        <p className={`text-sm font-semibold uppercase tracking-wide ${color}`}>{t(loss ? 'Loss' : even ? 'Break-even' : 'Profit')}</p>
        <p className={`mt-1 text-4xl font-bold tabular-nums ${color}`}>{money(Math.abs(Number(s.profit)))}</p>
        <p className="mt-2 text-sm text-slate-600">
          {loss ? t('Your expenses were higher than your revenue in this period.') : even ? t('Your revenue exactly covered your expenses.') : t('Your revenue was higher than your expenses in this period.')}
        </p>
        {s.marginPercent != null && <p className="mt-1 text-sm text-slate-500">{t('Profit margin')}: <b className={color}>{num(s.marginPercent)}%</b></p>}
        <p className="mt-3 text-xs text-slate-500">{t('{sales} sales and {expenses} expense records in this period.', { sales: s.salesCount, expenses: s.expenseCount })}</p>
      </div>
      <div className="card p-6 lg:col-span-3">
        <h3 className="mb-2 font-semibold text-slate-900">{t('How it is calculated')}</h3>
        <div className="divide-y divide-slate-100 text-sm">
          <div className="pb-2">
            <Row label="Marketplace sales" value={s.marketplaceRevenue} sign="+" hint="completed orders" />
            <Row label="Direct sales" value={s.directRevenue} sign="+" hint="recorded on the Sales page" />
            <Row label="Total revenue" value={s.totalRevenue} bold />
          </div>
          <div className="py-2">
            <Row label="Farm expenses" value={s.recordedExpenses} sign="−" hint="seeds, fertilizer, labour, irrigation..." />
            <Row label="Marketplace commission" value={s.marketplaceCommissions} sign="−" />
            <Row label="Total expenses" value={s.totalExpenses} bold />
          </div>
          <div className="pt-2">
            <div className={`flex items-baseline justify-between gap-3 py-1.5 text-base font-bold ${color}`}>
              <span>{t(loss ? 'Loss' : 'Profit')} = {t('Total revenue')} − {t('Total expenses')}</span>
              <span className="tabular-nums">{loss ? '−' : ''}{money(Math.abs(Number(s.profit)))}</span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{t('Tip: record every cost (seeds, inputs, labour, transport) and every sale so the result is accurate. Fertilizer purchases and irrigation costs are added automatically.')}</p>
      </div>
    </div>
  );
}

/** Profit or loss of every crop planting, from planting to harvest. */
function CropTable({ rows, loading }) {
  if (loading) return <Loading />;
  return (
    <div className="card mb-6 overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-4">
        <h3 className="font-semibold">{t('Profit or loss by crop')}</h3>
        <p className="text-sm text-slate-500">{t('Each crop from planting to harvest: all its costs and all its sales. Open a crop to see the details.')}</p>
      </div>
      {rows.length === 0 ? <EmptyState title={t('No plantings')} /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50"><tr>
              <th className="th">{t('Crop')}</th><th className="th">{t('Season')}</th><th className="th">{t('Status')}</th><th className="th text-right">{t('Total costs')}</th>
              <th className="th text-right">{t('Revenue')}</th><th className="th text-right">{t('Result')}</th><th className="th text-right">{t('Cost per kg')}</th><th className="th" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const loss = r.result === 'LOSS';
                return (
                  <tr key={r.plantingId} className="hover:bg-slate-50">
                    <td className="td"><p className="font-medium">{t(r.crop)}{r.variety ? ` (${r.variety})` : ''}</p><p className="text-xs text-slate-500">{r.farm} / {r.field}</p></td>
                    <td className="td">{r.season || '—'}</td>
                    <td className="td"><Badge value={r.status} /></td>
                    <td className="td text-right tabular-nums">{money(r.totalCost)}</td>
                    <td className="td text-right tabular-nums">{money(r.revenue)}</td>
                    <td className={`td text-right font-semibold tabular-nums ${loss ? 'text-red-600' : 'text-brand-700'}`}>
                      {t(loss ? 'Loss' : r.result === 'BREAK_EVEN' ? 'Break-even' : 'Profit')} {money(Math.abs(Number(r.profit)))}
                    </td>
                    <td className="td text-right">{r.costPerKg != null ? money(r.costPerKg) : '—'}</td>
                    <td className="td"><Link to={`/farmer/crops/${r.plantingId}/finance`} className="btn-secondary btn-sm">{t('Details')}</Link></td>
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

