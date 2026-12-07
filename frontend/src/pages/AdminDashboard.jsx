import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Bug, Crown, LayoutDashboard, Map, ShieldAlert, ShoppingBasket, ShoppingCart, Sprout, Store, TrendingUp, Users, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { Badge, EmptyState, ErrorAlert, InfoAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { CHART_COLORS, dateTime, label, money, num } from '../utils/format';
import { ChartCard, greeting } from './Dashboard';
import { t } from '../i18n';

/** Administrator dashboard (/admin/dashboard): platform-wide statistics, revenue and recent activity. */
export default function AdminDashboard() {
  const { user } = useAuth();
  const { data: d, loading, error, reload } = useApi('/dashboard');
  if (loading) return <Loading />;
  if (error) return <ErrorAlert message={error} onRetry={reload} />;
  const orderSeries = Object.entries(d.ordersByStatus).map(([name, value]) => ({ name: label(name), value }));
  const userSeries = [{ name: t('Farmers'), value: d.totalFarmers }, { name: t('Buyers'), value: d.totalBuyers }, { name: t('Admins'), value: d.totalAdmins }];

  return (
    <div>
      <PageHeader icon={LayoutDashboard} title={`${greeting()}, ${user.fullName.split(' ')[0]}`} subtitle={`Administrator dashboard · ${new Date().toDateString()}`} />
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total users" value={d.totalUsers} icon={Users} tone="violet" hint={t('{n} administrator(s)', { n: d.totalAdmins })} />
          <StatCard label="Farmers" value={d.totalFarmers} icon={Sprout} hint={t('{n} on Premium', { n: d.premiumFarmers })} />
          <StatCard label="Buyers" value={d.totalBuyers} icon={ShoppingBasket} tone="blue" />
          <StatCard label="Registered farms" value={d.totalFarms} icon={Map} tone="green" hint={`${num(d.cultivatedHectares)} ha · ${d.activePlantings} active plantings`} />
          <StatCard label="Products listed" value={d.activeListings} icon={Store} tone="amber" hint={t('{n} in total', { n: d.totalProducts })} />
          <StatCard label="Marketplace orders" value={d.totalOrders} icon={ShoppingCart} tone="blue" hint={`GMV ${money(d.marketplaceGmv)}`} />
          <StatCard label="Platform revenue" value={money(d.platformRevenue)} icon={TrendingUp} tone="green" hint="subscriptions + commissions" />
          <StatCard label="Premium subscriptions" value={d.premiumFarmers} icon={Crown} tone="amber" hint={money(d.subscriptionRevenue)} />
        </div>

        {d.simulatedPayments > 0 && <InfoAlert tone="amber">{t('{n} payment(s) were made in test mode (simulated) - no real money was transferred. Revenue figures include them for demonstration.', { n: d.simulatedPayments })}</InfoAlert>}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <ChartCard title={t('Revenue by month (RWF)')} action={<Link to="/admin/revenue" className="text-sm font-medium text-brand-700">{t('Details →')}</Link>}>
              {d.revenueByMonth.length === 0 ? <EmptyState title={t('No revenue yet')} /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={d.revenueByMonth}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => money(v)} /><Legend />
                    <Bar dataKey="subscriptions" name={t('Subscriptions')} stackId="r" fill="#16a34a" /><Bar dataKey="commissions" name={t('Commissions')} stackId="r" fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>
          <ChartCard title={t('Users by role')}>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart><Pie data={userSeries} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>{userSeries.map((_, i) => <Cell key={i} fill={CHART_COLORS[i]} />)}</Pie><Tooltip /><Legend /></PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ChartCard title={t('Orders by status')} action={<Link to="/admin/orders" className="text-sm font-medium text-brand-700">{t('Orders →')}</Link>}>
            {orderSeries.length === 0 ? <EmptyState title={t('No orders yet')} /> : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={orderSeries}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" name={t('Orders')} fill="#8b5cf6" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
          <ChartCard title={t('Platform monitoring')}>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between"><span className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-slate-400" />{t('Failed logins (24 h)')}</span><Badge tone={d.failedLogins24h > 5 ? 'red' : 'slate'}>{d.failedLogins24h}</Badge></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2"><Bug className="h-4 w-4 text-slate-400" />{t('Open disease reports')}</span><Badge tone={d.openDiseaseReports ? 'amber' : 'slate'}>{d.openDiseaseReports}</Badge></li>
              <li className="flex items-center justify-between"><span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-slate-400" />{t('Commission revenue')}</span><span className="font-medium">{money(d.commissionRevenue)}</span></li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/admin/users" className="btn-secondary btn-sm">{t('Manage users')}</Link>
              <Link to="/admin/diseases" className="btn-secondary btn-sm">{t('Review reports')}</Link>
              <Link to="/admin/settings" className="btn-secondary btn-sm">{t('Settings')}</Link>
            </div>
          </ChartCard>
          <ChartCard title={t('Recent system activity')} action={<Link to="/admin/audit-logs" className="text-sm font-medium text-brand-700">{t('All →')}</Link>}>
            {d.recentActivities.length === 0 ? <EmptyState title={t('No activity')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.recentActivities.map((a) => (
                  <li key={a.id} className="py-2 text-sm">
                    <p className="font-medium text-slate-700">{label(a.action)}</p>
                    <p className="truncate text-xs text-slate-500">{a.userEmail} · {dateTime(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
