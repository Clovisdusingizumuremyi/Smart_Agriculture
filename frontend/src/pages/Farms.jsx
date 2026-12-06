import { Link } from 'react-router-dom';
import { MapPin, Map, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import FormModal from '../components/FormModal';
import { ConfirmDialog, EmptyState, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { num } from '../utils/format';

export function farmFields({ managers = [], farmers = [], isAdmin }) {
  return [
    { name: 'name', label: 'Farm name', required: true },
    ...(isAdmin ? [{ name: 'ownerId', label: 'Owner (farmer)', type: 'select', required: true, options: farmers.map((u) => ({ value: u.id, label: u.fullName })) }] : []),
    { name: 'location', label: 'Location (sector, district)', required: true },
    { name: 'district', label: 'District' },
    { name: 'sizeHectares', label: 'Size (hectares)', type: 'number', required: true, min: 0.01 },
    { name: 'managerId', label: 'Farm manager', type: 'select', placeholder: 'No manager', options: managers.map((u) => ({ value: u.id, label: u.fullName })) },
    { name: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90, help: 'Needed for weather data, e.g. -1.4998' },
    { name: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180, help: 'e.g. 29.6347' },
    { name: 'description', label: 'Description', type: 'textarea' },
  ];
}

export const farmInitial = (f) => f ? { ...f, managerId: f.manager?.id ?? '', ownerId: f.owner?.id ?? '' } : {};

export default function Farms() {
  const { user, hasRole } = useAuth();
  const { data: farms, loading, error, reload } = useApi('/farms', { initial: [] });
  const canEdit = hasRole('ADMIN', 'FARMER');
  const { data: managers } = useApi('/users/directory?role=FARM_MANAGER', { initial: [], skip: !canEdit });
  const { data: farmers } = useApi('/users/directory?role=FARMER', { initial: [], skip: !hasRole('ADMIN') });
  const crud = useCrud(reload);

  const fields = farmFields({ managers, farmers, isAdmin: user.role === 'ADMIN' });

  return (
    <div>
      <PageHeader icon={Map} title="Farms" subtitle="Register and manage farms, their location and size"
        actions={canEdit && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />New farm</button>} />
      <ErrorAlert message={error} onRetry={reload} />
      {loading ? <Loading /> : farms.length === 0 ? (
        <div className="card"><EmptyState title="No farms yet" text="Register your first farm to start managing fields and crops."
          action={canEdit && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />New farm</button>} /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {farms.map((f) => (
            <div key={f.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/farms/${f.id}`} className="text-lg font-semibold text-slate-900 hover:text-brand-700">{f.name}</Link>
                {canEdit && (
                  <div className="flex gap-1">
                    <button className="btn-ghost" title="Edit" onClick={() => crud.setForm({ mode: 'edit', row: f })}><Pencil className="h-4 w-4" /></button>
                    <button className="btn-ghost text-red-600" title="Delete" onClick={() => crud.setConfirm({ url: `/farms/${f.id}`, message: `Delete farm "${f.name}"? This cannot be undone.` })}><Trash2 className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" />{f.location}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-brand-50 p-3"><p className="text-xs text-brand-700">Size</p><p className="font-semibold text-brand-900">{num(f.sizeHectares)} ha</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Owner</p><p className="truncate font-medium text-slate-800">{f.owner.fullName}</p></div>
              </div>
              <p className="mt-3 flex items-center gap-1 text-xs text-slate-500"><Users className="h-3.5 w-3.5" />Manager: {f.manager?.fullName || 'Not assigned'}</p>
              <Link to={`/farms/${f.id}`} className="btn-secondary mt-4">Open farm</Link>
            </div>
          ))}
        </div>
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit farm' : 'Register farm'} fields={fields}
        initial={farmInitial(crud.form?.row)} url={crud.form?.mode === 'edit' ? `/farms/${crud.form.row.id}` : '/farms'}
        method={crud.form?.mode === 'edit' ? 'put' : 'post'} onClose={() => crud.setForm(null)} onSaved={reload} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
