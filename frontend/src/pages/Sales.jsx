import { Plus, Receipt, Trash2, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { date, money, num, today } from '../utils/format';
import { t } from '../i18n';

export default function Sales() {
  const { hasRole } = useAuth();
  const sales = useApi('/sales', { initial: [] });
  const products = useApi('/products', { initial: [] });
  const plantings = useApi('/plantings', { initial: [] });
  const crud = useCrud(sales.reload);
  const total = sales.data.reduce((s, x) => s + Number(x.totalAmount), 0);
  const thisMonth = sales.data.filter((s) => s.saleDate.slice(0, 7) === today().slice(0, 7)).reduce((s, x) => s + Number(x.totalAmount), 0);

  return (
    <div>
      <PageHeader icon={Receipt} title={t('Sales')} subtitle="All sales transactions, from the marketplace and direct sales"
        actions={hasRole('FARMER') && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Record sale')}</button>} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total revenue" value={money(total)} icon={TrendingUp} />
        <StatCard label="This month" value={money(thisMonth)} icon={TrendingUp} tone="blue" />
        <StatCard label="Transactions" value={sales.data.length} icon={Receipt} tone="slate" />
      </div>
      <ErrorAlert message={sales.error} onRetry={sales.reload} />
      {sales.loading ? <Loading /> : (
        <DataTable rows={sales.data}
          columns={[
            { key: 'saleDate', header: 'Date', render: (s) => date(s.saleDate) },
            { key: 'productName', header: 'Product' },
            { key: 'buyerName', header: 'Buyer' },
            { key: 'quantity', header: 'Quantity', render: (s) => `${num(s.quantity)} ${s.product?.unit || 'kg'}` },
            { key: 'unitPrice', header: 'Unit price', render: (s) => money(s.unitPrice) },
            { key: 'totalAmount', header: 'Total', render: (s) => <span className="font-semibold">{money(s.totalAmount)}</span> },
            { key: 'src', header: 'Source', render: (s) => <Badge tone={s.orderId ? 'blue' : 'slate'}>{s.orderId ? `Order #${s.orderId}` : 'Direct'}</Badge> },
            { key: 'a', header: '', render: (s) => !s.orderId && <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/sales/${s.id}`, message: 'Delete this sale? Linked product stock will be restored.' })}><Trash2 className="h-4 w-4" /></button> },
          ]} />
      )}
      <FormModal open={!!crud.form} title={t('Record direct sale')} url="/sales" onClose={() => crud.setForm(null)} onSaved={() => { sales.reload(); products.reload(); }}
        initial={{ saleDate: today() }}
        fields={[
          { name: 'productId', label: 'Product (from your listings)', type: 'select', placeholder: 'Other / not listed', full: true,
            options: products.data.map((p) => ({ value: p.id, label: `${p.name} (${num(p.quantityAvailable)} ${t(p.unit)} left)` })),
            onChange: (v, set) => { const p = products.data.find((x) => String(x.id) === v); if (p) set('unitPrice', p.pricePerUnit); } },
          { name: 'plantingId', label: 'Crop (planting) this sale comes from', type: 'select', placeholder: 'Not for a specific crop', full: true,
            options: plantings.data.map((p) => ({ value: p.id, label: `${t(p.crop.name)} · ${p.field.farm.name} / ${p.field.name}${p.season ? ` · ${p.season}` : ''}` })) },
          { name: 'productName', label: 'Product name', show: (v) => !v.productId, help: 'Required when no listed product is selected' },
          { name: 'buyerName', label: 'Buyer', required: true },
          { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
          { name: 'unitPrice', label: 'Unit price (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'saleDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
