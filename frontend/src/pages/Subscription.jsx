import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Crown } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import { Badge, ConfirmDialog, ErrorAlert, Loading, Modal, PageHeader, ProgressBar, Spinner } from '../components/ui';
import { date, dateTime, label, money } from '../utils/format';
import { t } from '../i18n';

/** Farmer subscription page: Free vs Premium (freemium business model). */
export default function Subscription() {
  const sub = useApi('/subscriptions/me');
  const [upgrade, setUpgrade] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  if (sub.loading) return <Loading />;
  if (sub.error) return <ErrorAlert message={sub.error} onRetry={sub.reload} />;
  const s = sub.data;
  const premium = s.plan === 'PREMIUM';

  const usage = [
    ['Farms', s.usage.farms, s.limits.maxFarms],
    ['Active marketplace listings', s.usage.activeListings, s.limits.maxActiveListings],
    ['AI disease scans this month', s.usage.aiScansThisMonth, s.limits.aiScansPerMonth],
    ['IoT soil sensors', s.usage.sensors, s.limits.maxSensors],
  ];

  const doCancel = async () => {
    setBusy(true);
    try { await api.post('/subscriptions/cancel'); toast('Premium cancelled'); setCancel(false); sub.reload(); }
    catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader icon={Crown} title={t('Subscription')} subtitle={t('Start free, upgrade when your farm grows')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <PlanCard name="Free" price="RWF 0" current={!premium} features={[
          t('Up to {n} farms', { n: s.limits.maxFarms }), t('{n} active marketplace listings', { n: s.limits.maxActiveListings }), t('{n} AI disease scans per month', { n: s.limits.aiScansPerMonth }),
          t('{n} IoT sensor(s)', { n: s.limits.maxSensors }), 'Crop, irrigation, harvest & finance records', 'Weather information & advisory'] } />
        <PlanCard name="Premium" price={`${money(s.premiumMonthlyPrice)} / ${t('month')}`} current={premium} highlight features={[
          'Unlimited farms', 'Unlimited marketplace listings', 'Unlimited AI disease scans', 'Unlimited IoT sensors', 'Everything in Free', 'Priority advisory support']}
          action={premium
            ? <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => setUpgrade(true)}>{t('Extend Premium')}</button><button className="btn-secondary" onClick={() => setCancel(true)}>{t('Cancel')}</button></div>
            : <button className="btn-primary w-full" onClick={() => setUpgrade(true)}><Crown className="h-4 w-4" />{t('Upgrade to Premium')}</button>} />
      </div>
      {premium && s.active && <p className="mt-4 text-sm text-slate-600">{t('Premium is active until')}{' '}<b>{date(s.active.endDate)}</b>.</p>}

      <div className="card mt-6 p-5">
        <h3 className="mb-4 font-semibold">{t('Your usage')}{' '}{premium && <span className="text-sm font-normal text-slate-500">{t('(Premium: no limits)')}</span>}</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          {usage.map(([n, used, limit]) => (
            <div key={n}>
              <div className="mb-1 flex justify-between text-sm"><span>{t(n)}</span><span className="font-medium">{used}{!premium && ` / ${limit}`}</span></div>
              <ProgressBar value={premium ? 0 : Math.min(used, limit)} max={premium ? 1 : Math.max(limit, 1)} tone={!premium && used >= limit ? 'bg-red-500' : 'bg-brand-500'} />
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-6 p-5">
        <h3 className="mb-3 font-semibold">{t('Payment history')}</h3>
        {s.payments.length === 0 ? <p className="text-sm text-slate-500">{t('No payments yet.')}</p> : (
          <div className="overflow-x-auto"><table className="min-w-full text-sm">
            <thead><tr><th className="th">{t('Date')}</th><th className="th">{t('Description')}</th><th className="th">{t('Amount')}</th><th className="th">{t('Method')}</th><th className="th">{t('Status')}</th><th className="th">{t('Reference')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{s.payments.map((p) => (
              <tr key={p.id}><td className="td">{dateTime(p.createdAt)}</td><td className="td">{p.description}</td><td className="td">{money(p.amount)}</td><td className="td">{label(p.method)}</td>
                <td className="td"><Badge tone={p.status === 'SUCCESSFUL' ? 'green' : 'red'}>{label(p.status)}</Badge> {p.simulated && <Badge tone="amber">{t('Test')}</Badge>}</td><td className="td text-xs">{p.transactionRef}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {upgrade && <UpgradeModal price={Number(s.premiumMonthlyPrice)} onClose={() => setUpgrade(false)} onDone={sub.reload} />}
      <ConfirmDialog open={cancel} title={t('Cancel Premium?')} message="Your account returns to the Free plan immediately. Existing data is kept, but Free plan limits apply to new records." confirmText="Cancel Premium" busy={busy} onConfirm={doCancel} onClose={() => setCancel(false)} />
    </div>
  );
}

function PlanCard({ name, price, features, current, highlight, action }) {
  return (
    <div className={`card flex flex-col p-6 ${highlight ? 'border-amber-300 ring-1 ring-amber-200' : ''}`}>
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold">{highlight && <Crown className="h-5 w-5 text-amber-500" />}{t(name)}</h3>
        {current && <Badge tone="green">{t('Current plan')}</Badge>}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{price}</p>
      <ul className="mt-4 flex-1 space-y-2">{features.map((f) => <li key={f} className="flex items-center gap-2 text-sm text-slate-700"><Check className="h-4 w-4 text-brand-600" />{t(f)}</li>)}</ul>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function UpgradeModal({ price, onClose, onDone }) {
  const [months, setMonths] = useState(1);
  const [method, setMethod] = useState('MOBILE_MONEY');
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const submit = async () => {
    setBusy(true); setError('');
    try { const { data } = await api.post('/subscriptions/upgrade', { months, method, simulateFailure: fail }); setDone(data); onDone(); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open title={t('Upgrade to Premium')} onClose={onClose} size="sm">
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0" /><span><b>{t('TEST MODE – simulated payment.')}</b> No payment gateway is connected, so no real money is charged.</span>
      </div>
      {done ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" />
          <p className="mt-2 font-semibold">{t('Premium active until')}{' '}{date(done.endDate)}</p>
          <button className="btn-primary mt-5" onClick={onClose}>{t('Close')}</button>
        </div>
      ) : (
        <>
          <ErrorAlert message={error} />
          <label className="label" htmlFor="months">{t('Duration')}</label>
          <select id="months" className="input" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{m} month{m > 1 ? 's' : ''} – {money(price * m)}</option>)}
          </select>
          <label className="label mt-4" htmlFor="method">{t('Payment method')}</label>
          <select id="method" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="MOBILE_MONEY">{t('Mobile money')}</option><option value="CARD">{t('Card')}</option>
          </select>
          <label className="mt-4 flex items-center gap-2 text-xs text-slate-500"><input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={fail} onChange={(e) => setFail(e.target.checked)} />{t('Simulate a failed payment (for testing)')}</label>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-secondary" onClick={onClose} disabled={busy}>{t('Cancel')}</button>
            <button className="btn-primary" onClick={submit} disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}Pay {money(price * months)}</button>
          </div>
        </>
      )}
    </Modal>
  );
}
