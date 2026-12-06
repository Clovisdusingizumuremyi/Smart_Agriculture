import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Pencil, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { CHART_COLORS, EXPENSE_CATEGORIES, date, enumOptions, label, money, today } from '../utils/format';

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
  const crud = useCrud(() => { expenses.reload(); summary.reload(); });
  const s = summary.data;

  return (
    <div>
      <PageHeader icon={Wallet} title="Financial Management" subtitle="Expenses, revenue and estimated profit (Profit = Total Revenue − Total Expenses)"
        actions={hasRole('FARMER') && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />Record expense</button>} />
      <div className="card no-print mb-6 grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
        <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        <div><label className="label" htmlFor="farm">Farm (expenses)</label><select id="farm" className="input" value={farmId} onChange={(e) => setFarmId(e.target.value)}><option value="">All farms</option>{farms.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>
        <div><label className="label" htmlFor="grp">Report period</label><select id="grp" className="input" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}><option value="day">Daily</option><option value="month">Monthly</option><option value="season">Seasonal (A/B/C)</option></select></div>
      </div>
      <ErrorAlert message={summary.error} onRetry={summary.reload} />
      {summary.loading ? <Loading /> : s && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Total revenue" value={money(s.totalRevenue)} icon={TrendingUp} />
            <StatCard label="Total expenses" value={money(s.totalExpenses)} icon={TrendingDown} tone="amber" />
            <StatCard label="Estimated profit" value={money(s.profit)} icon={Wallet} tone={s.profit >= 0 ? 'green' : 'red'} hint={s.totalRevenue > 0 ? `Margin ${Math.round((s.profit / s.totalRevenue) * 100)}%` : undefined} />
          </div>
          <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="card p-5 xl:col-span-2">
              <h3 className="mb-3 font-semibold">Revenue, expenses & profit ({groupBy === 'season' ? 'by season' : groupBy === 'day' ? 'daily' : 'monthly'})</h3>
              {s.series.length === 0 ? <EmptyState title="No transactions in this period" /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={s.series}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="period" tick={{ fontSize: 11 }} /><YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} /><Tooltip formatter={(v) => money(v)} /><Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="#16a34a" radius={[4, 4, 0, 0]} /><Bar dataKey="expenses" name="Expenses" fill="#f59e0b" radius={[4, 4, 0, 0]} /><Bar dataKey="profit" name="Profit" fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card p-5">
              <h3 className="mb-3 font-semibold">Expenses by category</h3>
              {s.expensesByCategory.length === 0 ? <EmptyState title="No expenses" /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart><Pie data={s.expensesByCategory.map((e) => ({ ...e, name: label(e.category) }))} dataKey="amount" nameKey="name" outerRadius={100} innerRadius={50}>
                    {s.expensesByCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip formatter={(v) => money(v)} /><Legend /></PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
      <h3 className="mb-3 font-semibold">Expense records</h3>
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
        initial={crud.form?.row ? { ...crud.form.row, farmId: crud.form.row.farm?.id ?? '' } : { expenseDate: today(), category: 'SEEDS' }}
        onClose={() => crud.setForm(null)} onSaved={() => { expenses.reload(); summary.reload(); }}
        fields={[
          { name: 'category', label: 'Category', type: 'select', required: true, options: enumOptions(EXPENSE_CATEGORIES) },
          { name: 'amount', label: 'Amount (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'expenseDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'farmId', label: 'Farm', type: 'select', placeholder: 'General', options: farms.data.map((f) => ({ value: f.id, label: f.name })) },
          { name: 'season', label: 'Season', placeholder: 'e.g. 2026A' },
          { name: 'description', label: 'Description', full: true },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
