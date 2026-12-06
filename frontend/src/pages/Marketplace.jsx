import { useState } from 'react';
import { MapPin, Pencil, Plus, ShoppingCart, Store, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, Loading, PageHeader, Tabs } from '../components/ui';
import { date, money, num } from '../utils/format';

export default function Marketplace() {
  const { user, hasRole } = useAuth();
  const isFarmer = hasRole('FARMER');
  const [tab, setTab] = useState('market');
  const market = useApi('/products/market', { initial: [] });
  const mine = useApi('/products', { initial: [], skip: !hasRole('FARMER', 'ADMIN') });
  const harvests = useApi('/harvests', { initial: [], skip: !isFarmer });
  const crud = useCrud(() => { mine.reload(); market.reload(); });
  const [order, setOrder] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');

  const cats = [...new Set(market.data.map((p) => p.category).filter(Boolean))];
  const list = market.data.filter((p) => (!cat || p.category === cat) && (!q || `${p.name} ${p.location} ${p.farmer.fullName}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <PageHeader icon={Store} title="Marketplace" subtitle={isFarmer ? 'List your produce and reach buyers' : 'Fresh produce directly from farmers'}
        actions={isFarmer && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />List product</button>} />
      {hasRole('FARMER', 'ADMIN') && <Tabs active={tab} onChange={setTab} tabs={[{ key: 'market', label: 'All listings' }, { key: 'mine', label: user.role === 'ADMIN' ? 'All products (admin)' : 'My products' }]} />}
      <ErrorAlert message={market.error} onRetry={market.reload} />
      {tab === 'market' ? (market.loading ? <Loading /> : (
        <>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <input className="input" placeholder="Search products, locations, farmers..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
            <select className="input sm:w-56" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          {list.length === 0 ? <div className="card"><EmptyState title="No products available" /></div> : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => (
                <div key={p.id} className="card flex flex-col overflow-hidden">
                  <div className="flex h-28 items-center justify-center bg-gradient-to-br from-brand-100 to-emerald-50"><Store className="h-10 w-10 text-brand-600/60" /></div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2"><h3 className="font-semibold text-slate-900">{p.name}</h3>{p.category && <Badge tone="green">{p.category}</Badge>}</div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><User className="h-3.5 w-3.5" />{p.farmer.fullName}<MapPin className="ml-2 h-3.5 w-3.5" />{p.location || '—'}</p>
                    {p.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>}
                    <div className="mt-auto flex items-end justify-between pt-4">
                      <div><p className="text-lg font-semibold text-brand-700">{money(p.pricePerUnit)}<span className="text-sm font-normal text-slate-500"> / {p.unit}</span></p><p className="text-xs text-slate-500">{num(p.quantityAvailable)} {p.unit} available</p></div>
                      {hasRole('BUYER') && <button className="btn-primary btn-sm" onClick={() => setOrder(p)}><ShoppingCart className="h-4 w-4" />Request</button>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )) : (
        <DataTable rows={mine.data}
          columns={[
            { key: 'name', header: 'Product', render: (p) => <span className="font-medium">{p.name}</span> },
            { key: 'farmer', header: 'Farmer', render: (p) => p.farmer.fullName },
            { key: 'quantityAvailable', header: 'Available', render: (p) => `${num(p.quantityAvailable)} ${p.unit}` },
            { key: 'pricePerUnit', header: 'Price', render: (p) => `${money(p.pricePerUnit)} / ${p.unit}` },
            { key: 'harvest', header: 'From harvest', render: (p) => (p.harvest ? date(p.harvest.harvestDate) : '—') },
            { key: 'active', header: 'Status', render: (p) => <Badge tone={p.active ? 'green' : 'slate'}>{p.active ? 'Listed' : 'Hidden'}</Badge> },
            { key: 'a', header: '', render: (p) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" onClick={() => crud.setForm({ mode: 'edit', row: p })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/products/${p.id}`, message: `Delete "${p.name}"?` })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit product' : 'List a product'}
        url={crud.form?.mode === 'edit' ? `/products/${crud.form.row.id}` : '/products'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, harvestId: crud.form.row.harvest?.id ?? '' } : { unit: 'kg', active: true, location: user.location }}
        onClose={() => crud.setForm(null)} onSaved={() => { mine.reload(); market.reload(); }}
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
      <FormModal open={!!order} title={`Purchase request · ${order?.name || ''}`} url="/orders" onClose={() => setOrder(null)} onSaved={market.reload}
        submitText="Send request" transform={(v) => ({ ...v, productId: order.id })} initial={{ deliveryAddress: user.location || '' }}
        fields={[
          { name: 'quantity', label: `Quantity (${order?.unit}) · max ${num(order?.quantityAvailable)}`, type: 'number', required: true, min: 0.01, max: Number(order?.quantityAvailable) },
          { name: 'deliveryAddress', label: 'Delivery address' },
          { name: 'message', label: 'Message to farmer', type: 'textarea' },
        ]}>
        {order && <p className="mb-4 text-sm text-slate-600">Price: <b>{money(order.pricePerUnit)}</b> per {order.unit}. The farmer will accept or reject your request.</p>}
      </FormModal>
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
