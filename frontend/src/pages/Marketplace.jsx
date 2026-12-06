import { Pencil, Plus, Store, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { date, money, num } from '../utils/format';

/** Farmer: list harvested products for sale, update prices and quantities (/farmer/marketplace). */
export default function Marketplace() {
  const { user } = useAuth();
  const mine = useApi('/products', { initial: [] });
  const harvests = useApi('/harvests', { initial: [] });
  const crud = useCrud(mine.reload);
  const active = mine.data.filter((p) => p.active);

  return (
    <div>
      <PageHeader icon={Store} title="My Products" subtitle="List your harvest on the marketplace, set prices and keep quantities up to date"
        actions={<button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />List product</button>} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Listed products" value={active.length} icon={Store} />
        <StatCard label="Hidden / sold out" value={mine.data.filter((p) => !p.active || Number(p.quantityAvailable) === 0).length} tone="slate" />
        <StatCard label="Stock value" value={money(active.reduce((s, p) => s + Number(p.quantityAvailable) * Number(p.pricePerUnit), 0))} tone="amber" />
      </div>
      <ErrorAlert message={mine.error} onRetry={mine.reload} />
      {mine.loading ? <Loading /> : (
        <DataTable rows={mine.data}
          columns={[
            { key: 'name', header: 'Product', render: (p) => <div><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.category || '—'} · {p.location || '—'}</p></div> },
            { key: 'quantityAvailable', header: 'Available', render: (p) => `${num(p.quantityAvailable)} ${p.unit}` },
            { key: 'pricePerUnit', header: 'Price', render: (p) => `${money(p.pricePerUnit)} / ${p.unit}` },
            { key: 'harvest', header: 'From harvest', render: (p) => (p.harvest ? date(p.harvest.harvestDate) : '—') },
            { key: 'active', header: 'Status', render: (p) => <Badge tone={p.active ? (Number(p.quantityAvailable) > 0 ? 'green' : 'amber') : 'slate'}>{p.active ? (Number(p.quantityAvailable) > 0 ? 'Listed' : 'Sold out') : 'Hidden'}</Badge> },
            { key: 'a', header: '', render: (p) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" title="Edit price / quantity" onClick={() => crud.setForm({ mode: 'edit', row: p })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" title="Delete" onClick={() => crud.setConfirm({ url: `/products/${p.id}`, message: `Delete "${p.name}"? Products with orders can only be hidden.` })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit product' : 'List a product'}
        url={crud.form?.mode === 'edit' ? `/products/${crud.form.row.id}` : '/products'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, harvestId: crud.form.row.harvest?.id ?? '' } : { unit: 'kg', active: true, location: user.location }}
        onClose={() => crud.setForm(null)} onSaved={mine.reload}
        fields={[
          { name: 'name', label: 'Product name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Cereal', 'Legume', 'Tuber', 'Vegetable', 'Fruit', 'Other'].map((v) => ({ value: v, label: v })) },
          { name: 'harvestId', label: 'From harvest (optional)', type: 'select', placeholder: 'Not linked', full: true,
            options: harvests.data.map((h) => ({ value: h.id, label: `${h.planting.crop.name} · ${date(h.harvestDate)} · ${num(h.quantityKg)} kg` })) },
          { name: 'quantityAvailable', label: 'Quantity available', type: 'number', required: true, min: 0 },
          { name: 'unit', label: 'Unit', type: 'select', required: true, options: ['kg', 'tonne', 'bag', 'crate', 'bunch'].map((u) => ({ value: u, label: u })) },
          { name: 'pricePerUnit', label: 'Price per unit (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'location', label: 'Pickup location' },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'active', label: 'Visible on the marketplace', type: 'checkbox' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
