import { useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Package, ShoppingCart } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ErrorAlert, InfoAlert, Loading, Modal, PageHeader, Spinner, StatCard } from '../components/ui';
import { ORDER_STATUS, dateTime, enumOptions, label, money, num } from '../utils/format';
import { t } from '../i18n';

const PAY_TONE = { PAID: 'green', UNPAID: 'amber', REFUNDED: 'slate' };

/** Orders for every role: buyer = purchase history, farmer = incoming orders, admin = all marketplace orders. */
export default function Orders() {
  const { user } = useAuth();
  const orders = useApi('/orders', { initial: [] });
  const [action, setAction] = useState(null); // { order, status }
  const [pay, setPay] = useState(null);
  const [view, setView] = useState(null);
  const isFarmer = user.role === 'FARMER';
  const isBuyer = user.role === 'BUYER';
  const isAdmin = user.role === 'ADMIN';
  const d = orders.data;

  const buttons = (o) => {
    const b = [];
    if (isFarmer && o.status === 'PENDING') {
      b.push(<button key="a" className="btn-primary btn-sm" onClick={() => setAction({ order: o, status: 'ACCEPTED' })}>{t('Accept')}</button>);
      b.push(<button key="r" className="btn-secondary btn-sm" onClick={() => setAction({ order: o, status: 'REJECTED' })}>{t('Reject')}</button>);
    }
    if (isFarmer && o.status === 'ACCEPTED') {
      const canDeliver = o.paymentStatus === 'PAID' || o.paymentMethod === 'CASH_ON_DELIVERY';
      b.push(<button key="c" className="btn-primary btn-sm" disabled={!canDeliver} title={canDeliver ? '' : 'Waiting for the buyer to pay'} onClick={() => setAction({ order: o, status: 'COMPLETED' })}>{t('Mark delivered')}</button>);
    }
    if (isBuyer && o.status === 'ACCEPTED' && o.paymentStatus === 'UNPAID' && o.paymentMethod !== 'CASH_ON_DELIVERY') {
      b.push(<button key="p" className="btn-primary btn-sm" onClick={() => setPay(o)}><CreditCard className="h-4 w-4" />{t('Pay')}</button>);
    }
    if (isBuyer && ['PENDING', 'ACCEPTED'].includes(o.status)) b.push(<button key="x" className="btn-secondary btn-sm" onClick={() => setAction({ order: o, status: 'CANCELLED' })}>{t('Cancel')}</button>);
    b.push(<button key="v" className="btn-ghost btn-sm" onClick={() => setView(o)}>{t('Details')}</button>);
    return <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>{b}</div>;
  };

  const total = (st) => d.filter((o) => o.status === st).length;
  return (
    <div>
      <PageHeader icon={isBuyer ? Package : ShoppingCart} title={isBuyer ? 'My Orders' : isAdmin ? 'Marketplace Orders' : 'Orders'}
        subtitle={isBuyer ? 'Track your orders and purchase history' : isAdmin ? 'All marketplace orders, payments and commissions' : 'Orders from buyers for your products'} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pending" value={total('PENDING')} tone="amber" />
        <StatCard label="Accepted" value={total('ACCEPTED')} tone="blue" />
        <StatCard label="Completed" value={total('COMPLETED')} tone="green" />
        <StatCard label={isAdmin ? 'Commission earned' : isFarmer ? 'Completed sales' : 'Total purchased'}
          value={money(d.filter((o) => o.status === 'COMPLETED').reduce((s, o) => s + Number(isAdmin ? o.commissionAmount : o.totalAmount), 0))} tone="violet" />
      </div>
      {isBuyer && d.some((o) => o.status === 'ACCEPTED' && o.paymentStatus === 'UNPAID' && o.paymentMethod !== 'CASH_ON_DELIVERY') && (
        <div className="mb-4"><InfoAlert tone="amber">{t('Some accepted orders are waiting for payment. Click')}{' '}<b>{t('Pay')}</b> to complete them.</InfoAlert></div>
      )}
      <ErrorAlert message={orders.error} onRetry={orders.reload} />
      {orders.loading ? <Loading /> : (
        <DataTable rows={d} onRowClick={setView} filter={{ label: 'statuses', options: enumOptions(ORDER_STATUS), get: (o) => o.status }}
          columns={[
            { key: 'id', header: 'Order', render: (o) => <div><p className="font-medium">#{o.id}</p><p className="text-xs text-slate-500">{dateTime(o.createdAt)}</p></div> },
            { key: 'party', header: isBuyer ? 'Farmer' : isFarmer ? 'Buyer' : 'Buyer → Farmer', search: (o) => `${o.buyer.fullName} ${o.farmer.fullName}`,
              render: (o) => isBuyer ? o.farmer.fullName : isFarmer ? o.buyer.fullName : `${o.buyer.fullName} → ${o.farmer.fullName}` },
            { key: 'items', header: 'Items', search: (o) => o.items.map((i) => i.productName).join(' '),
              render: (o) => <div className="max-w-xs whitespace-normal text-xs">{o.items.map((i) => `${num(i.quantity)} ${t(i.unit)} ${i.productName}`).join(', ')}</div> },
            { key: 'totalAmount', header: 'Total', render: (o) => <span className="font-medium">{money(o.totalAmount)}</span> },
            { key: 'pay', header: 'Payment', render: (o) => <div><Badge tone={PAY_TONE[o.paymentStatus]}>{label(o.paymentStatus)}</Badge><p className="mt-0.5 text-[11px] text-slate-500">{label(o.paymentMethod)}</p></div> },
            { key: 'status', header: 'Status', render: (o) => <Badge value={o.status} /> },
            { key: 'a', header: '', render: buttons },
          ]} />
      )}

      <FormModal open={!!action} title={`${{ ACCEPTED: 'Accept', REJECTED: 'Reject', COMPLETED: 'Complete', CANCELLED: 'Cancel' }[action?.status] || ''} order #${action?.order.id}`}
        url={`/orders/${action?.order.id}/status`} method="patch" submitText="Confirm" onClose={() => setAction(null)} onSaved={orders.reload}
        transform={(v) => ({ status: action.status, response: v.response })}
        fields={isFarmer ? [{ name: 'response', label: 'Message to buyer (optional)', type: 'textarea' }] : []}>
        <p className="mb-2 text-sm text-slate-600">
          {action?.status === 'ACCEPTED' && 'Accepting reserves the stock for this buyer. The buyer can then pay online (or pay cash on delivery).'}
          {action?.status === 'COMPLETED' && (action.order.paymentMethod === 'CASH_ON_DELIVERY' && action.order.paymentStatus !== 'PAID'
            ? 'Confirm that the order was delivered and the cash payment received. The sale is recorded automatically.'
            : 'Confirm delivery. The sale (minus the platform commission) is recorded in your finances.')}
          {action?.status === 'REJECTED' && 'The buyer will be notified that the order was rejected.'}
          {action?.status === 'CANCELLED' && 'The farmer will be notified. Reserved stock is released and paid amounts are marked as refunded.'}
        </p>
      </FormModal>
      {pay && <PayModal order={pay} onClose={() => setPay(null)} onPaid={orders.reload} />}
      {view && <OrderDetails order={view} role={user.role} onClose={() => setView(null)} />}
    </div>
  );
}

/** SIMULATED payment dialog - clearly marked as test mode; no real money is moved. */
function PayModal({ order, onClose, onPaid }) {
  const [method, setMethod] = useState('MOBILE_MONEY');
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const toast = useToast();

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post(`/orders/${order.id}/pay`, { method, simulateFailure: fail });
      setResult(data.payment);
      if (data.payment.status === 'SUCCESSFUL') { toast('Payment successful (test mode)'); onPaid(); }
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open title={`Pay order #${order.id}`} onClose={onClose} size="sm">
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        <AlertTriangle className="h-4 w-4 shrink-0" /><span><b>{t('TEST MODE – simulated payment.')}</b> No payment gateway is connected yet, so no real money is charged. The transaction is recorded with provider “SIMULATED”.</span>
      </div>
      {result ? (
        <div className="text-center">
          {result.status === 'SUCCESSFUL' ? <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" /> : <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />}
          <p className="mt-2 font-semibold">{t(result.status === 'SUCCESSFUL' ? 'Payment successful' : 'Payment failed')}</p>
          <p className="text-sm text-slate-500">{money(result.amount)} · {label(result.method)} · ref {result.transactionRef}</p>
          <button className="btn-primary mt-5" onClick={onClose}>{t('Close')}</button>
        </div>
      ) : (
        <>
          <ErrorAlert message={error} />
          <p className="text-sm text-slate-600">{t('Amount to pay')}</p>
          <p className="mb-4 text-2xl font-semibold">{money(order.totalAmount)}</p>
          <label className="label" htmlFor="pm">{t('Payment method')}</label>
          <select id="pm" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="MOBILE_MONEY">{t('Mobile money')}</option><option value="CARD">{t('Card')}</option>
          </select>
          <label className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={fail} onChange={(e) => setFail(e.target.checked)} />Simulate a failed payment (for testing)
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-secondary" onClick={onClose} disabled={busy}>{t('Cancel')}</button>
            <button className="btn-primary" onClick={submit} disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}Pay {money(order.totalAmount)}</button>
          </div>
        </>
      )}
    </Modal>
  );
}

function OrderDetails({ order: o, role, onClose }) {
  const payments = useApi(`/orders/${o.id}/payments`, { initial: [] });
  return (
    <Modal open title={`Order #${o.id}`} onClose={onClose}>
      <div className="mb-4 flex flex-wrap gap-2"><Badge value={o.status} /><Badge tone={PAY_TONE[o.paymentStatus]}>{label(o.paymentStatus)}</Badge><Badge tone="slate">{label(o.paymentMethod)}</Badge></div>
      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-semibold uppercase text-slate-500">{t('Buyer')}</p><p className="font-medium">{o.buyer.fullName}</p><p className="text-slate-600">{o.buyerPhone || o.buyer.phone}</p><p className="text-slate-600">{o.deliveryAddress}</p></div>
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-semibold uppercase text-slate-500">{t('Farmer')}</p><p className="font-medium">{o.farmer.fullName}</p><p className="text-slate-600">{o.farmer.phone}</p><p className="text-slate-600">{o.farmer.location}</p></div>
      </div>
      <table className="mt-4 min-w-full text-sm">
        <thead><tr><th className="th">{t('Product')}</th><th className="th">{t('Qty')}</th><th className="th">{t('Price')}</th><th className="th text-right">{t('Subtotal')}</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{o.items.map((i) => (
          <tr key={i.id}><td className="td">{i.productName}</td><td className="td">{num(i.quantity)} {t(i.unit)}</td><td className="td">{money(i.unitPrice)}</td><td className="td text-right">{money(i.subtotal)}</td></tr>
        ))}</tbody>
        <tfoot>
          <tr><td className="td font-semibold" colSpan={3}>{t('Total')}</td><td className="td text-right font-semibold">{money(o.totalAmount)}</td></tr>
          {role !== 'BUYER' && <>
            <tr><td className="td text-slate-500" colSpan={3}>{t('Platform commission (')}{num(o.commissionRate)}%)</td><td className="td text-right text-slate-500">− {money(o.commissionAmount)}</td></tr>
            <tr><td className="td text-slate-500" colSpan={3}>{t('Farmer payout')}</td><td className="td text-right text-slate-500">{money(o.farmerPayout)}</td></tr>
          </>}
        </tfoot>
      </table>
      {(o.buyerMessage || o.farmerResponse) && (
        <div className="mt-4 space-y-1 text-sm">{o.buyerMessage && <p><span className="text-slate-500">{t('Buyer:')}</span> {o.buyerMessage}</p>}{o.farmerResponse && <p><span className="text-slate-500">{t('Farmer:')}</span> {o.farmerResponse}</p>}</div>
      )}
      {payments.data.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-semibold uppercase text-slate-500">{t('Payments')}</p>
          {payments.data.map((p) => <p key={p.id} className="text-sm">{dateTime(p.createdAt)} · {money(p.amount)} · {label(p.method)} · <Badge tone={p.status === 'SUCCESSFUL' ? 'green' : 'red'}>{label(p.status)}</Badge> {p.simulated && <Badge tone="amber">{t('Test payment')}</Badge>} <span className="text-xs text-slate-400">{p.transactionRef}</span></p>)}
        </div>
      )}
    </Modal>
  );
}
