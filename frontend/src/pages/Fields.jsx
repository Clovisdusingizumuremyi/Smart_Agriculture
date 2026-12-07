import { Grid3x3, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { ConfirmDialog, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { num } from '../utils/format';
import { fieldFormFields, fieldInitial } from './fieldForm';
import { t } from '../i18n';

export default function Fields() {
  const { hasRole } = useAuth();
  const { data: fields, loading, error, reload } = useApi('/fields', { initial: [] });
  const { data: farms } = useApi('/farms', { initial: [] });
  const crud = useCrud(reload);
  const canEdit = hasRole('ADMIN', 'FARMER');

  const columns = [
    { key: 'name', header: 'Field', render: (r) => <span className="font-medium text-slate-800">{r.name}</span> },
    { key: 'farm', header: 'Farm', render: (r) => r.farm.name, search: (r) => r.farm.name },
    { key: 'areaHectares', header: 'Area', render: (r) => `${num(r.areaHectares)} ha` },
    { key: 'soilType', header: 'Soil' },
    { key: 'irrigationMethod', header: 'Irrigation' },
    { key: 'moistureThreshold', header: 'Moisture threshold', render: (r) => `${r.moistureThreshold}%` },
    ...(canEdit ? [{ key: 'actions', header: '', render: (r) => (
      <div className="flex justify-end gap-1">
        <button className="btn-ghost" title={t('Edit')} onClick={() => crud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>
        <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/fields/${r.id}`, message: `Delete field "${r.name}"?` })}><Trash2 className="h-4 w-4" /></button>
      </div>) }] : []),
  ];

  return (
    <div>
      <PageHeader icon={Grid3x3} title={t('Fields')} subtitle="Farm divisions with their soil and irrigation characteristics"
        actions={canEdit && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })} disabled={!farms.length}><Plus className="h-4 w-4" />{t('New field')}</button>} />
      <ErrorAlert message={error} onRetry={reload} />
      {loading ? <Loading /> : (
        <DataTable columns={columns} rows={fields} filter={{ label: 'farms', options: farms.map((f) => ({ value: String(f.id), label: f.name })), get: (r) => r.farm.id }} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit field' : 'New field'} fields={fieldFormFields(farms)}
        initial={fieldInitial(crud.form?.row)} url={crud.form?.mode === 'edit' ? `/fields/${crud.form.row.id}` : '/fields'}
        method={crud.form?.mode === 'edit' ? 'put' : 'post'} onClose={() => crud.setForm(null)} onSaved={reload} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
