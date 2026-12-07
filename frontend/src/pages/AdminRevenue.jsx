import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CreditCard, Crown, Percent, TrendingUp } from 'lucide-react';
import { useApi } from '../utils/useApi';
import DataTable from '../components/DataTable';
import { Badge, EmptyState, ErrorAlert, InfoAlert, Loading, PageHeader, StatCard, Tabs } from '../components/ui';
import { date, dateTime, enumOptions, label, money } from '../utils/format';
import { t } from '../i18n';

/** Admin: subscriptions, payments and platform revenue (business model reporting). */
export default function AdminRevenue() {
  const [tab, setTab] = useState('payments');
  const rev = useApi('/admin/revenue');
  const payments = useApi('/admin/payments', { initial: [] });
  const subs = useApi('/admin/subscriptions', { initial: [] });
  const r = rev.data;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <PageHeader icon={CreditCard} title={t('Subscriptions & Payments')} subtitle="Platform revenue from Premium subscriptions and marketplace commissions" />
      <ErrorAlert message={rev.error} onRetry={rev.reload} />
      {rev.loading ? <Loading /> : r && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Platform revenue" value={money(r.platformRevenue)} icon={TrendingUp} />
            <StatCard label="Subscription revenue" value={money(r.subscriptionRevenue)} icon={Crown} tone="amber" />
            <StatCard label="Commission revenue" value={money(r.commissionRevenue)} icon={Percent} tone="blue" />
            <StatCard label="Marketplace sales (GMV)" value={money(r.marketplaceGmv)} icon={CreditCard} tone="violet" hint="completed orders" />
          </div>
          {r.simulatedPayments > 0 && <div className="mb-6"><InfoAlert tone="amber">{t('Online payments are currently')}{' '}<b>{t('simulated (test mode)')}</b>. {t('{n} successful payment(s) are test transactions; connect a payment gateway (e.g. mobile money API) before going live.', { n: r.simulatedPayments })}</InfoAlert></div>}
          <div className="card mb-6 p-5">
            <h3 className="mb-3 font-semibold">{t('Revenue by month')}</h3>
            {r.revenueByMonth.length === 0 ? <EmptyState title={t('No revenue yet')} /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={r.revenueByMonth}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => money(v)} /><Legend />
                  <Bar dataKey="subscriptions" name={t('Subscriptions')} stackId="a" fill="#16a34a" /><Bar dataKey="commissions" name={t('Commissions')} stackId="a" fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'payments', label: 'Payments' }, { key: 'subs', label: 'Subscriptions' }]} />
      {tab === 'payments' ? (payments.loading ? <Loading /> : (
        <DataTable rows={payments.data} filter={{ label: 'types', options: enumOptions(['SUBSCRIPTION', 'ORDER']), get: (p) => p.type }}
          columns={[
            { key: 'createdAt', header: 'Date', render: (p) => dateTime(p.createdAt) },
            { key: 'payer', header: 'Payer', render: (p) => p.payer.fullName, search: (p) => p.payer.fullName },
            { key: 'type', header: 'Type', render: (p) => <Badge tone={p.type === 'SUBSCRIPTION' ? 'amber' : 'blue'}>{label(p.type)}</Badge> },
            { key: 'description', header: 'Description' },
            { key: 'amount', header: 'Amount', render: (p) => <span className="font-medium">{money(p.amount)}</span> },
            { key: 'method', header: 'Method', render: (p) => label(p.method) },
            { key: 'status', header: 'Status', render: (p) => <div className="flex gap-1"><Badge tone={p.status === 'SUCCESSFUL' ? 'green' : 'red'}>{label(p.status)}</Badge>{p.simulated && <Badge tone="amber">{t('Test')}</Badge>}</div> },
            { key: 'transactionRef', header: 'Reference' },
          ]} />
      )) : (subs.loading ? <Loading /> : (
        <DataTable rows={subs.data}
          columns={[
            { key: 'farmer', header: 'Farmer', render: (s) => <div><p className="font-medium">{s.farmer.fullName}</p><p className="text-xs text-slate-500">{s.farmer.email}</p></div>, search: (s) => s.farmer.fullName },
            { key: 'plan', header: 'Plan', render: (s) => <Badge tone="amber">{label(s.plan)}</Badge> },
            { key: 'period', header: 'Period', render: (s) => `${date(s.startDate)} – ${date(s.endDate)}` },
            { key: 'amount', header: 'Amount', render: (s) => money(s.amount) },
            { key: 'status', header: 'Status', render: (s) => {
              const active = s.status === 'ACTIVE' && s.endDate >= today;
              return <Badge tone={active ? 'green' : 'slate'}>{active ? 'Active' : label(s.status === 'ACTIVE' ? 'EXPIRED' : s.status)}</Badge>;
            } },
          ]} />
      ))}
    </div>
  );
}
