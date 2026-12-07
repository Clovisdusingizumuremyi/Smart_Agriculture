import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { CHART_COLORS, dateTime, label, money, num } from '../utils/format';
import { t } from '../i18n';

function Section({ title, children }) {
  return <div className="card p-5"><h3 className="mb-4 font-semibold text-slate-800">{t(title)}</h3>{children}</div>;
}

const toSeries = (obj = {}) => Object.entries(obj).map(([name, value]) => ({ name: label(name), value }));

export default function Reports() {
  const { user, hasRole } = useAuth();
  const dash = useApi('/dashboard');
  const harvest = useApi('/harvests/report');
  const finance = useApi('/finance/summary?groupBy=month', { skip: !hasRole('ADMIN', 'FARMER') });
  if (dash.loading || harvest.loading) return <Loading />;
  const d = dash.data;
  const h = harvest.data;
  const f = finance.data;

  return (
    <div>
      <PageHeader icon={BarChart3} title={t('Reports & Analytics')} subtitle={t('Farm performance summary · generated {when} for {name}', { when: dateTime(new Date()), name: user.fullName })}
        actions={<button className="btn-secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />{t('Print / Save as PDF')}</button>} />
      <ErrorAlert message={dash.error || harvest.error} />
      {d && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Farms" value={d.totalFarms} hint={`${num(d.cultivatedHectares)} ha`} />
          <StatCard label="Active plantings" value={d.activePlantings} tone="blue" />
          <StatCard label="Total harvest" value={`${num(h?.totalHarvestKg, 0)} kg`} tone="amber" />
          <StatCard label="Open disease reports" value={d.openDiseaseReports} tone="red" />
        </div>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title={t('Crop production by crop (kg)')}>
          {!h?.byCrop.length ? <EmptyState title={t('No harvest data')} /> : (
            <ResponsiveContainer width="100%" height={260}><BarChart data={h.byCrop}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="crop" /><YAxis /><Tooltip formatter={(v) => `${num(v)} kg`} /><Bar dataKey="kg" fill="#16a34a" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
          )}
        </Section>
        <Section title={t('Seasonal production history (kg)')}>
          {!h?.bySeason.length ? <EmptyState title={t('No harvest data')} /> : (
            <ResponsiveContainer width="100%" height={260}><LineChart data={h.bySeason}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="season" /><YAxis /><Tooltip formatter={(v) => `${num(v)} kg`} /><Line type="monotone" dataKey="kg" stroke="#16a34a" strokeWidth={2} /></LineChart></ResponsiveContainer>
          )}
        </Section>
        <Section title={t('Expected vs actual yield')}>
          {!h?.expectedVsActual.length ? <EmptyState title={t('No completed harvests')} /> : (
            <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead><tr><th className="th">{t('Planting')}</th><th className="th">{t('Expected')}</th><th className="th">{t('Actual')}</th><th className="th">{t('Achieved')}</th><th className="th">{t('kg/ha')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{h.expectedVsActual.map((r) => (
                <tr key={r.plantingId}><td className="td">{r.label}</td><td className="td">{num(r.expectedKg)}</td><td className="td">{num(r.actualKg)}</td>
                  <td className={`td font-medium ${r.achievementPercent >= 100 ? 'text-brand-700' : 'text-amber-700'}`}>{r.achievementPercent != null ? `${r.achievementPercent}%` : '—'}</td><td className="td">{num(r.yieldPerHectare, 0)}</td></tr>
              ))}</tbody></table></div>
          )}
        </Section>
        <Section title={t('Plantings by crop')}>
          {!d || !Object.keys(d.plantingsByCrop).length ? <EmptyState title={t('No plantings')} /> : (
            <ResponsiveContainer width="100%" height={260}><PieChart><Pie data={toSeries(d.plantingsByCrop)} dataKey="value" nameKey="name" outerRadius={95}>{toSeries(d.plantingsByCrop).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>
          )}
        </Section>
        <Section title={t('Irrigation water use by field (litres)')}>
          {!d?.irrigation.byField.length ? <EmptyState title={t('No irrigation records')} /> : (
            <ResponsiveContainer width="100%" height={260}><BarChart data={d.irrigation.byField} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis type="number" /><YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => `${num(v)} L`} /><Bar dataKey="liters" fill="#0ea5e9" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>
          )}
        </Section>
        <Section title={t('Disease reports by status')}>
          {!d || !Object.keys(d.diseasesByStatus).length ? <EmptyState title={t('No reports')} /> : (
            <ResponsiveContainer width="100%" height={260}><BarChart data={toSeries(d.diseasesByStatus)}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="#ef4444" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
          )}
        </Section>
        {f && (
          <div className="lg:col-span-2">
            <Section title={`Financial performance (${f.from} to ${f.to})`}>
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard label="Revenue" value={money(f.totalRevenue)} /><StatCard label="Expenses" value={money(f.totalExpenses)} tone="amber" /><StatCard label="Profit" value={money(f.profit)} tone={f.profit >= 0 ? 'green' : 'red'} />
              </div>
              <ResponsiveContainer width="100%" height={260}><LineChart data={f.series}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="period" /><YAxis tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} /><Tooltip formatter={(v) => money(v)} /><Legend />
                <Line dataKey="revenue" name={t('Revenue')} stroke="#16a34a" strokeWidth={2} /><Line dataKey="expenses" name={t('Expenses')} stroke="#f59e0b" strokeWidth={2} /><Line dataKey="profit" name={t('Profit')} stroke="#0ea5e9" strokeWidth={2} /></LineChart></ResponsiveContainer>
            </Section>
          </div>
        )}
      </div>
    </div>
  );
}
