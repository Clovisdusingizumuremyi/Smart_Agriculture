import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Map, MapPin, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard, Tabs } from '../components/ui';
import { date, money, num } from '../utils/format';
import { fieldFormFields, fieldInitial } from './fieldForm';
import { usePath } from '../utils/paths';

export default function FarmDetail() {
  const { id } = useParams();
  const { user, hasRole } = useAuth();
  const [tab, setTab] = useState('fields');
  const farm = useApi(`/farms/${id}`);
  const fields = useApi(`/fields?farmId=${id}`, { initial: [] });
  const workers = useApi(`/farms/${id}/workers`, { initial: [] });
  const plantings = useApi('/plantings', { initial: [] });
  const canManage = hasRole('ADMIN') || (farm.data && farm.data.owner.id === user.id);
  const p = usePath();
  const fieldCrud = useCrud(fields.reload);
  const workerCrud = useCrud(workers.reload);

  if (farm.loading) return <Loading />;
  if (farm.error) return <ErrorAlert message={farm.error} />;
  const f = farm.data;
  const farmPlantings = plantings.data.filter((p) => p.field.farm.id === f.id);
  const usedArea = fields.data.reduce((s, x) => s + Number(x.areaHectares), 0);

  return (
    <div>
      <Link to={p('/farms')} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"><ArrowLeft className="h-4 w-4" />All farms</Link>
      <PageHeader icon={Map} title={f.name} subtitle={<span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{f.location}</span>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Size" value={`${num(f.sizeHectares)} ha`} hint={`${num(usedArea)} ha allocated to fields`} />
        <StatCard label="Fields" value={fields.data.length} tone="blue" />
        <StatCard label="Plantings (all seasons)" value={farmPlantings.length} tone="amber" />
        <StatCard label="Workers" value={workers.data.length} tone="violet" hint={`Manager: ${f.managerName || '—'}`} />
      </div>
      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'fields', label: 'Fields' }, { key: 'workers', label: 'Farm staff' }, { key: 'history', label: 'Farm history' }]} />

      {tab === 'fields' && (
        <DataTable rows={fields.data}
          actions={canManage && <button className="btn-primary" onClick={() => fieldCrud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />Add field</button>}
          columns={[
            { key: 'name', header: 'Field', render: (r) => <span className="font-medium">{r.name}</span> },
            { key: 'areaHectares', header: 'Area', render: (r) => `${num(r.areaHectares)} ha` },
            { key: 'soilType', header: 'Soil' },
            { key: 'irrigationMethod', header: 'Irrigation' },
            { key: 'moistureThreshold', header: 'Threshold', render: (r) => `${r.moistureThreshold}%` },
            ...(canManage ? [{ key: 'a', header: '', render: (r) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" onClick={() => fieldCrud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" onClick={() => fieldCrud.setConfirm({ url: `/fields/${r.id}`, message: `Delete field "${r.name}"?` })}><Trash2 className="h-4 w-4" /></button>
              </div>) }] : []),
          ]} />
      )}

      {tab === 'workers' && (
        <DataTable rows={workers.data}
          actions={canManage && <button className="btn-primary" onClick={() => workerCrud.setForm({ mode: 'create' })}><UserPlus className="h-4 w-4" />Add worker</button>}
          columns={[
            { key: 'fullName', header: 'Worker', render: (r) => <span className="font-medium">{r.fullName}</span> },
            { key: 'phone', header: 'Phone', render: (r) => r.phone || '—' },
            { key: 'position', header: 'Position' },
            { key: 'dailyWage', header: 'Daily wage', render: (r) => money(r.dailyWage) },
            { key: 'startDate', header: 'Since', render: (r) => date(r.startDate) },
            { key: 'active', header: 'Status', render: (r) => <Badge tone={r.active ? 'green' : 'slate'}>{r.active ? 'Active' : 'Inactive'}</Badge> },
            ...(canManage ? [{ key: 'a', header: '', render: (r) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" title="Edit" onClick={() => workerCrud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" title="Remove" onClick={() => workerCrud.setConfirm({ url: `/farms/${f.id}/workers/${r.id}`, message: `Remove ${r.fullName} from the staff list?` })}><Trash2 className="h-4 w-4" /></button>
              </div>) }] : []),
          ]} />
      )}

      {tab === 'history' && (
        <DataTable rows={farmPlantings}
          columns={[
            { key: 'season', header: 'Season' },
            { key: 'crop', header: 'Crop', render: (r) => `${r.crop.name}${r.variety ? ` (${r.variety.name})` : ''}`, search: (r) => r.crop.name },
            { key: 'field', header: 'Field', render: (r) => r.field.name },
            { key: 'plantingDate', header: 'Planted', render: (r) => date(r.plantingDate) },
            { key: 'expectedHarvestDate', header: 'Expected harvest', render: (r) => date(r.expectedHarvestDate) },
            { key: 'status', header: 'Status', render: (r) => <Badge value={r.status} /> },
          ]} />
      )}

      <FormModal open={!!fieldCrud.form} title={fieldCrud.form?.mode === 'edit' ? 'Edit field' : 'Add field'} fields={fieldFormFields([f])}
        initial={fieldInitial(fieldCrud.form?.row, f.id)} url={fieldCrud.form?.mode === 'edit' ? `/fields/${fieldCrud.form.row.id}` : '/fields'}
        method={fieldCrud.form?.mode === 'edit' ? 'put' : 'post'} onClose={() => fieldCrud.setForm(null)} onSaved={fields.reload} />
      <FormModal open={!!workerCrud.form} title={workerCrud.form?.mode === 'edit' ? 'Edit worker' : 'Add farm worker'}
        url={workerCrud.form?.mode === 'edit' ? `/farms/${f.id}/workers/${workerCrud.form.row.id}` : `/farms/${f.id}/workers`} method={workerCrud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={workerCrud.form?.row || { active: true }} onClose={() => workerCrud.setForm(null)} onSaved={workers.reload}
        fields={[
          { name: 'fullName', label: 'Full name', required: true },
          { name: 'phone', label: 'Phone', placeholder: '07XXXXXXXX' },
          { name: 'position', label: 'Position', placeholder: 'e.g. Field hand' },
          { name: 'dailyWage', label: 'Daily wage (RWF)', type: 'number', min: 0 },
          { name: 'startDate', label: 'Start date', type: 'date' },
          { name: 'active', label: 'Currently working on this farm', type: 'checkbox' },
        ]}>
        <p className="mb-4 text-sm text-slate-500">Workers do not need a platform account. You assign them tasks from the Tasks page.</p>
      </FormModal>
      <ConfirmDialog open={!!fieldCrud.confirm} message={fieldCrud.confirm?.message} busy={fieldCrud.busy} onConfirm={fieldCrud.remove} onClose={() => fieldCrud.setConfirm(null)} />
      <ConfirmDialog open={!!workerCrud.confirm} message={workerCrud.confirm?.message} confirmText="Remove" busy={workerCrud.busy} onConfirm={workerCrud.remove} onClose={() => workerCrud.setConfirm(null)} />
    </div>
  );
}
