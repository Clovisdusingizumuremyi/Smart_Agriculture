import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { dateTime, enumOptions, money, num } from '../utils/format';

const STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED'];

export default function Orders() {
  const { user, hasRole } = useAuth();
  const orders = useApi('/orders', { initial: [] });
  const [action, setAction] = useState(null); // { order, status }
  const isFarmer = hasRole('FARMER', 'ADMIN');
  const isBuyer = hasRole('BUYER');

  const actions = (o) => {
    const btns = [];
    if (isFarmer && o.status === 'PENDING') {
      btns.push(<button key="a" className="btn-primary btn-sm" onClick={() => setAction({ order: o, status: 'ACCEPTED' })}>Accept</button>);
      btns.push(<button key="r" className="btn-secondary btn-sm" onClick={() => setAction({ order: o, status: 'REJECTED' })}>Reject</button>);
    }
    if (isFarmer && o.status === 'ACCEPTED') btns.push(<button key="c" className="btn-primary btn-sm" onClick={() => setAction({ order: o, status: 'COMPLETED' })}>Mark delivered</button>);
    if (isBuyer && ['PENDING', 'ACCEPTED'].includes(o.status)) btns.push(<button key="x" className="btn-secondary btn-sm" onClick={() => setAction({ order: o, status: 'CANCELLED' })}>Cancel</button>);
    return <div className="flex justify-end gap-1">{btns}</div>;
  };

  const d = orders.data;
  return (
    <div>
      <PageHeader icon={ShoppingCart} title={isBuyer ? 'My Purchase Requests' : 'Purchase Orders'} subtitle="Track purchase requests from submission to delivery" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pending" value={d.filter((o) => o.status === 'PENDING').length} tone="amber" />
        <StatCard label="Accepted" value={d.filter((o) => o.status === 'ACCEPTED').length} tone="blue" />
        <StatCard label="Completed" value={d.filter((o) => o.status === 'COMPLETED').length} tone="green" />
        <StatCard label="Completed value" value={money(d.filter((o) => o.status === 'COMPLETED').reduce((s, o) => s + Number(o.totalAmount), 0))} tone="violet" />
      </div>
      <ErrorAlert message={orders.error} onRetry={orders.reload} />
      {orders.loading ? <Loading /> : (
        <DataTable rows={d} filter={{ label: 'statuses', options: enumOptions(STATUSES), get: (o) => o.status }}
          columns={[
            { key: 'id', header: '#', render: (o) => `#${o.id}` },
            { key: 'createdAt', header: 'Date', render: (o) => dateTime(o.createdAt) },
            { key: 'product', header: 'Product', render: (o) => <div><p className="font-medium">{o.product.name}</p><p className="text-xs text-slate-500">{user.role === 'BUYER' ? `Farmer: ${o.product.farmer.fullName}` : `Buyer: ${o.buyer.fullName}`}</p></div>, search: (o) => `${o.product.name} ${o.buyer.fullName}` },
            { key: 'quantity', header: 'Quantity', render: (o) => `${num(o.quantity)} ${o.product.unit}` },
            { key: 'totalAmount', header: 'Total', render: (o) => <span className="font-medium">{money(o.totalAmount)}</span> },
            { key: 'msg', header: 'Messages', render: (o) => <div className="max-w-xs whitespace-normal text-xs text-slate-500">{o.buyerMessage && <p>Buyer: {o.buyerMessage}</p>}{o.farmerResponse && <p>Farmer: {o.farmerResponse}</p>}</div> },
            { key: 'status', header: 'Status', render: (o) => <Badge value={o.status} /> },
            { key: 'a', header: '', render: actions },
          ]} />
      )}
      <FormModal open={!!action} title={`${action?.status === 'COMPLETED' ? 'Complete' : action?.status === 'CANCELLED' ? 'Cancel' : action?.status === 'ACCEPTED' ? 'Accept' : 'Reject'} order #${action?.order.id}`}
        url={`/orders/${action?.order.id}/status`} method="patch" submitText="Confirm" onClose={() => setAction(null)} onSaved={orders.reload}
        transform={(v) => ({ status: action.status, response: v.response })}
        fields={isFarmer ? [{ name: 'response', label: 'Message to buyer (optional)', type: 'textarea' }] : []}>
        <p className="mb-2 text-sm text-slate-600">
          {action?.status === 'ACCEPTED' && 'Accepting reserves the stock for this buyer.'}
          {action?.status === 'COMPLETED' && 'Completing records the sale and its revenue automatically.'}
          {action?.status === 'REJECTED' && 'The buyer will be notified that the request was rejected.'}
          {action?.status === 'CANCELLED' && 'The farmer will be notified and any reserved stock released.'}
        </p>
      </FormModal>
    </div>
  );
}
