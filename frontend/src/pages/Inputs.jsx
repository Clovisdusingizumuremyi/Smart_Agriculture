import { useState } from 'react';
import { AlertTriangle, History, Package, Pencil, Plus, ShoppingBag, Sprout, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, Modal, PageHeader, StatCard, Tabs } from '../components/ui';
import { date, enumOptions, label, money, num, today } from '../utils/format';
import { t } from '../i18n';

export default function Inputs() {
  const { hasRole } = useAuth();
  const isFarmer = hasRole('FARMER');
  const canManage = hasRole('ADMIN', 'FARMER');
  const [tab, setTab] = useState('stock');
  const inputs = useApi('/inputs', { initial: [] });
  const apps = useApi('/inputs/applications', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const plantings = useApi('/plantings', { initial: [] });
  const farms = useApi('/farms', { initial: [] });
  const crud = useCrud(inputs.reload);
  const [purchase, setPurchase] = useState(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [history, setHistory] = useState(null);
  const low = inputs.data.filter((i) => i.lowStock);
  const reloadAll = () => { inputs.reload(); apps.reload(); };

  return (
    <div>
      <PageHeader icon={Package} title={t('Fertilizers & Pesticides')} subtitle="Stock levels, purchases and field applications"
        actions={<>
          <button className="btn-secondary" onClick={() => setApplyOpen(true)} disabled={!inputs.data.length}><Sprout className="h-4 w-4" />{t('Record application')}</button>
          {isFarmer && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Register input')}</button>}
        </>} />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Fertilizers" value={inputs.data.filter((i) => i.type === 'FERTILIZER').length} icon={Package} />
        <StatCard label="Pesticides" value={inputs.data.filter((i) => i.type === 'PESTICIDE').length} icon={Package} tone="violet" />
        <StatCard label="Low-stock items" value={low.length} icon={AlertTriangle} tone={low.length ? 'red' : 'slate'} />
      </div>
      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'stock', label: 'Stock' }, { key: 'apps', label: 'Application history' }]} />
      <ErrorAlert message={inputs.error || apps.error} />
      {tab === 'stock' ? (inputs.loading ? <Loading /> : (
        <DataTable rows={inputs.data} filter={{ label: 'types', options: enumOptions(['FERTILIZER', 'PESTICIDE']), get: (r) => r.type }}
          columns={[
            { key: 'name', header: 'Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-slate-500">{r.brand}</p></div> },
            { key: 'type', header: 'Type', render: (r) => <Badge value={r.type} /> },
            { key: 'stockQuantity', header: 'In stock', render: (r) => <span className={r.lowStock ? 'font-semibold text-red-600' : ''}>{num(r.stockQuantity)} {t(r.unit)}{r.lowStock && ' (low)'}</span> },
            { key: 'reorderLevel', header: 'Reorder at', render: (r) => `${num(r.reorderLevel)} ${t(r.unit)}` },
            { key: 'unitCost', header: 'Unit cost', render: (r) => money(r.unitCost) },
            { key: 'owner', header: 'Owner', render: (r) => r.owner.fullName },
            { key: 'a', header: '', render: (r) => (
              <div className="flex justify-end gap-1">
                {canManage && <button className="btn-secondary btn-sm" onClick={() => setPurchase(r)}><ShoppingBag className="h-4 w-4" />{t('Purchase')}</button>}
                <button className="btn-ghost" title={t('Stock history')} onClick={() => setHistory(r)}><History className="h-4 w-4" /></button>
                {canManage && <button className="btn-ghost" onClick={() => crud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>}
                {hasRole('ADMIN', 'FARMER') && <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/inputs/${r.id}`, message: `Delete "${r.name}"?` })}><Trash2 className="h-4 w-4" /></button>}
              </div>) },
          ]} />
      )) : (apps.loading ? <Loading /> : (
        <DataTable rows={apps.data}
          columns={[
            { key: 'applicationDate', header: 'Date', render: (r) => date(r.applicationDate) },
            { key: 'input', header: 'Product', render: (r) => <span>{r.input.name} <Badge value={r.input.type} /></span>, search: (r) => r.input.name },
            { key: 'quantity', header: 'Quantity', render: (r) => `${num(r.quantity)} ${r.input.unit}` },
            { key: 'field', header: 'Field', render: (r) => `${r.field.farm.name} / ${r.field.name}`, search: (r) => r.field.name },
            { key: 'planting', header: 'Crop', render: (r) => r.planting?.crop?.name || '—' },
            { key: 'method', header: 'Method' },
            { key: 'appliedBy', header: 'Applied by', render: (r) => r.appliedBy?.fullName || '—' },
          ]} />
      ))}

      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit input' : 'Register fertilizer / pesticide'}
        url={crud.form?.mode === 'edit' ? `/inputs/${crud.form.row.id}` : '/inputs'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row || { type: 'FERTILIZER', unit: 'kg', reorderLevel: 10 }} onClose={() => crud.setForm(null)} onSaved={inputs.reload}
        fields={[
          { name: 'type', label: 'Type', type: 'select', required: true, options: enumOptions(['FERTILIZER', 'PESTICIDE']) },
          { name: 'name', label: 'Product name', required: true },
          { name: 'brand', label: 'Brand / manufacturer' },
          { name: 'unit', label: 'Unit', type: 'select', required: true, options: ['kg', 'litre', 'bag', 'g', 'ml'].map((u) => ({ value: u, label: u })) },
          { name: 'stockQuantity', label: crud.form?.mode === 'edit' ? 'Stock (adjustment)' : 'Opening stock', type: 'number', min: 0 },
          { name: 'reorderLevel', label: 'Reorder level', type: 'number', required: true, min: 0, help: 'A low-stock alert is sent at or below this level' },
          { name: 'unitCost', label: 'Unit cost (RWF)', type: 'number', min: 0 },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]} />
      <FormModal open={!!purchase} title={`Purchase ${purchase?.name || ''}`} url={`/inputs/${purchase?.id}/purchase`} onClose={() => setPurchase(null)} onSaved={reloadAll}
        initial={{ date: today(), unitCost: purchase?.unitCost ?? '', recordExpense: true }}
        fields={[
          { name: 'quantity', label: `Quantity (${t(purchase?.unit)})`, type: 'number', required: true, min: 0.01 },
          { name: 'unitCost', label: 'Unit cost (RWF)', type: 'number', required: true, min: 0 },
          { name: 'date', label: 'Purchase date', type: 'date', required: true, max: today() },
          { name: 'farmId', label: 'Charge to farm', type: 'select', placeholder: 'General', options: farms.data.filter((f) => f.owner.id === purchase?.owner.id).map((f) => ({ value: f.id, label: f.name })) },
          { name: 'notes', label: 'Supplier / notes', full: true },
          { name: 'recordExpense', label: 'Also record as an expense', type: 'checkbox' },
        ]} />
      <FormModal open={applyOpen} title={t('Record fertilizer / pesticide application')} url="/inputs/applications" onClose={() => setApplyOpen(false)} onSaved={reloadAll}
        initial={{ applicationDate: today() }}
        fields={[
          { name: 'inputId', label: 'Product', type: 'select', required: true, options: inputs.data.map((i) => ({ value: i.id, label: `${i.name} (${num(i.stockQuantity)} ${t(i.unit)} left)` })) },
          { name: 'fieldId', label: 'Field', type: 'select', required: true, options: fields.data.map((f) => ({ value: f.id, label: `${f.farm.name} / ${f.name}` })) },
          { name: 'plantingId', label: 'Crop / planting', type: 'select', placeholder: 'Not specific', options: (v) => plantings.data.filter((p) => String(p.field.id) === String(v.fieldId) && p.status === 'ACTIVE').map((p) => ({ value: p.id, label: `${t(p.crop.name)} (${label(p.growthStage)})` })) },
          { name: 'applicationDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'quantity', label: 'Quantity used', type: 'number', required: true, min: 0.01 },
          { name: 'method', label: 'Method', type: 'select', options: ['Broadcast', 'Band', 'Foliar spray', 'Top dressing', 'Drip (fertigation)', 'Manual'].map((v) => ({ value: v, label: v })) },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
      {history && <StockHistory input={history} onClose={() => setHistory(null)} />}
    </div>
  );
}

function StockHistory({ input, onClose }) {
  const h = useApi(`/inputs/${input.id}/history`, { initial: [] });
  return (
    <Modal open title={`Stock movements · ${input.name}`} onClose={onClose}>
      {h.loading ? <Loading /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm"><thead><tr><th className="th">{t('Date')}</th><th className="th">{t('Type')}</th><th className="th">{t('Quantity')}</th><th className="th">{t('Notes')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{h.data.map((r) => (
              <tr key={r.id}><td className="td">{date(r.txnDate)}</td><td className="td"><Badge tone={r.txnType === 'PURCHASE' ? 'green' : r.txnType === 'USAGE' ? 'amber' : 'slate'}>{label(r.txnType)}</Badge></td>
                <td className={`td font-medium ${r.quantity < 0 ? 'text-red-600' : 'text-brand-700'}`}>{r.quantity > 0 ? '+' : ''}{num(r.quantity)} {t(input.unit)}</td><td className="td">{r.notes}</td></tr>
            ))}</tbody></table>
        </div>
      )}
    </Modal>
  );
}
