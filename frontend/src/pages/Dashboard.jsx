import { Link } from 'react-router-dom';
import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart,
} from 'recharts';
import {
  AlertTriangle, Bug, Crown, Droplets, Gauge, LayoutDashboard, Map, Package, ShoppingCart, Sprout, TrendingUp, Wallet, Wheat,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { usePath } from '../utils/paths';
import { Badge, EmptyState, ErrorAlert, Loading, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { CHART_COLORS, date, dateTime, label, money, num } from '../utils/format';
import { t } from '../i18n';

const toSeries = (obj = {}) => Object.entries(obj).map(([name, value]) => ({ name: label(name), value }));

export function ChartCard({ title, children, action }) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-2"><h3 className="font-semibold text-slate-800">{t(title)}</h3>{action}</div>
      {children}
    </div>
  );
}

export const greeting = () => t(new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening');

/** Farmer dashboard (/farmer/dashboard). */
export default function Dashboard() {
  const { user } = useAuth();
  const p = usePath();
  const { data: d, loading, error, reload } = useApi('/dashboard');

  if (loading) return <Loading />;
  if (error) return <ErrorAlert message={error} onRetry={reload} />;
  const fin = d.finance;
  const more = (to, text = 'View →') => <Link to={p(to)} className="text-sm font-medium text-brand-700">{t(text)}</Link>;

  return (
    <div>
      <PageHeader icon={LayoutDashboard} title={`${greeting()}, ${user.fullName.split(' ')[0]}`} subtitle={`${t('Farmer dashboard')} · ${date(new Date())}`}
        actions={<Link to={p('/subscription')} className={`btn ${d.plan === 'PREMIUM' ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'btn-secondary'}`}>
          <Crown className="h-4 w-4" />{t(d.plan === 'PREMIUM' ? 'Premium plan' : 'Free plan · Upgrade')}</Link>} />

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Farms" value={d.totalFarms} icon={Map} hint={`${d.totalFields} fields · ${num(d.cultivatedHectares)} ha`} />
          <StatCard label="Active plantings" value={d.activePlantings} icon={Sprout} tone="blue" />
          <StatCard label="Total harvest" value={`${num(d.totalHarvestKg, 0)} kg`} icon={Wheat} tone="amber" />
          <StatCard label="New orders" value={d.pendingOrders} icon={ShoppingCart} tone={d.pendingOrders ? 'violet' : 'slate'} hint="waiting for your answer" />
          <StatCard label="Revenue (12 mo)" value={money(fin.totalRevenue)} icon={TrendingUp} />
          <StatCard label="Expenses (12 mo)" value={money(fin.totalExpenses)} icon={Wallet} tone="amber" />
          <StatCard label={fin.profit < 0 ? "Estimated loss" : "Estimated profit"} value={money(Math.abs(Number(fin.profit)))} icon={TrendingUp} tone={fin.profit >= 0 ? 'green' : 'red'} hint="Revenue − Expenses" />
          <StatCard label="Open disease reports" value={d.openDiseaseReports} icon={Bug} tone={d.openDiseaseReports ? 'red' : 'slate'} />
        </div>

        {d.buyersWithCarts > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900">
            <span className="flex items-center gap-2"><ShoppingCart className="h-5 w-5 shrink-0" />
              {t('{buyers} buyer cart(s) contain {products} of your products, worth {value}.', { buyers: d.buyersWithCarts, products: d.productsInCarts, value: money(d.cartPotentialValue) })}</span>
            <Link to={p('/marketplace')} className="btn-primary btn-sm">{t('See buyers')}</Link>
          </div>
        )}

        {d.lowStockInputs?.length > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div><span className="font-medium">{t('Low stock:')}</span> {d.lowStockInputs.map((i) => `${i.name} (${num(i.stockQuantity)} ${t(i.unit)})`).join(', ')}. <Link to={p('/inputs')} className="font-medium underline">{t('Restock')}</Link></div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <ChartCard title={t('Revenue vs expenses (monthly)')} action={more('/finance', 'Details →')}>
              {fin.series.length === 0 ? <EmptyState title={t('No financial records yet')} /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={fin.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} />
                    <Tooltip formatter={(v) => money(v)} /><Legend />
                    <Area type="monotone" dataKey="revenue" name={t('Revenue')} stroke="#16a34a" fill="#16a34a" fillOpacity={0.15} />
                    <Area type="monotone" dataKey="expenses" name={t('Expenses')} stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>
          <ChartCard title={t('Active crops by growth stage')}>
            {Object.keys(d.plantingsByStage).length === 0 ? <EmptyState title={t('No active plantings')} /> : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={toSeries(d.plantingsByStage)} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                    {toSeries(d.plantingsByStage).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title={t('Soil moisture (latest)')} action={more('/soil', 'Monitor →')}>
            {d.sensors.length === 0 ? <EmptyState title={t('No sensors registered')} /> : (
              <div className="space-y-4">
                {d.sensors.map((s) => (
                  <div key={s.id}>
                    <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-slate-700"><Gauge className="mr-1 inline h-4 w-4" />{s.field}</span>
                      <span className={s.moisture != null && s.moisture < s.threshold ? 'font-semibold text-red-600' : 'text-slate-600'}>{s.moisture != null ? `${num(s.moisture)}%` : 'No data'}</span></div>
                    <ProgressBar value={s.moisture ?? 0} />
                    <p className="mt-1 text-xs text-slate-400">{t('Threshold')}{' '}{s.threshold}% · {dateTime(s.lastReadingAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>
          <ChartCard title={t('Upcoming harvests (30 days)')} action={more('/crops')}>
            {d.upcomingHarvests.length === 0 ? <EmptyState title={t('Nothing due soon')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.upcomingHarvests.map((x) => (
                  <li key={x.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div><p className="font-medium text-slate-800">{t(x.crop.name)} {x.variety ? `(${x.variety.name})` : ''}</p><p className="text-xs text-slate-500">{x.field.farm.name} / {x.field.name}</p></div>
                    <span className="text-slate-600">{date(x.expectedHarvestDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title={t('Recent pest & disease reports')} action={more('/diseases')}>
            {d.recentDiseaseReports.length === 0 ? <EmptyState title={t('No reports')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.recentDiseaseReports.map((r) => (
                  <li key={r.id} className="py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2"><p className="truncate font-medium text-slate-800"><Bug className="mr-1 inline h-4 w-4 text-slate-400" />{r.title}</p><Badge value={r.status} /></div>
                    <p className="text-xs text-slate-500">{r.field.farm.name} / {r.field.name} · <Badge value={r.severity} /></p>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
          <ChartCard title={t('Fertilizer & pesticide stock')} action={more('/inputs', 'Store →')}>
            {d.inputStock.length === 0 ? <EmptyState title={t('No inputs registered')} /> : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={d.inputStock} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip /><Legend />
                  <Bar dataKey="stock" name={t('In stock')} fill="#16a34a" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="reorderLevel" name={t('Reorder level')} fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
        <p className="text-center text-xs text-slate-400"><Droplets className="mr-1 inline h-3.5 w-3.5" />{t('{n} m³ of irrigation water recorded', { n: num(d.irrigation.totalWaterLiters / 1000) })} · <Package className="mx-1 inline h-3.5 w-3.5" />{t('{n} inputs in store', { n: d.inputStock.length })}</p>
      </div>
    </div>
  );
}
