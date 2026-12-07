import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Activity, Pencil, Plus, Sprout, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, Loading, Modal, PageHeader, Tabs } from '../components/ui';
import { CONDITIONS, GROWTH_STAGES, PLANTING_STATUS, date, enumOptions, label, num, today } from '../utils/format';
import { t } from '../i18n';

export default function Crops() {
  const { hasRole } = useAuth();
  const [tab, setTab] = useState('plantings');
  return (
    <div>
      <PageHeader icon={Sprout} title={t('Crops & Plantings')} subtitle="Register crops, record plantings and monitor growth across fields" />
      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'plantings', label: 'Plantings' }, { key: 'catalogue', label: 'Crop catalogue' }]} />
      {tab === 'plantings' ? <Plantings canEdit={hasRole('ADMIN', 'FARMER')} canGrow={hasRole('ADMIN', 'FARMER')} />
        : <Catalogue canAdd={hasRole('ADMIN', 'FARMER')} canEdit={hasRole('ADMIN')} />}
    </div>
  );
}

function Plantings({ canEdit, canGrow }) {
  const plantings = useApi('/plantings', { initial: [] });
  const fieldsApi = useApi('/fields', { initial: [] });
  const crops = useApi('/crops', { initial: [] });
  const [cropId, setCropId] = useState('');
  const varieties = useApi(cropId ? `/crops/${cropId}/varieties` : null, { initial: [] });
  const crud = useCrud(plantings.reload);
  const [growthFor, setGrowthFor] = useState(null);

  const formFields = [
    { name: 'fieldId', label: 'Field', type: 'select', required: true, options: fieldsApi.data.map((f) => ({ value: f.id, label: `${f.farm.name} / ${f.name}` })) },
    { name: 'cropId', label: 'Crop', type: 'select', required: true, options: crops.data.map((c) => ({ value: c.id, label: c.name })), onChange: (v, set) => { setCropId(v); set('varietyId', ''); } },
    { name: 'varietyId', label: 'Variety', type: 'select', placeholder: 'Not specified', options: varieties.data.map((v) => ({ value: v.id, label: `${v.name}${v.maturityDays ? ` (${v.maturityDays} days)` : ''}` })) },
    { name: 'season', label: 'Season', placeholder: 'e.g. 2026A' },
    { name: 'plantingDate', label: 'Planting date', type: 'date', required: true, max: today() },
    { name: 'expectedHarvestDate', label: 'Expected harvest date', type: 'date', help: 'Leave empty to calculate from the variety maturity days' },
    { name: 'areaHectares', label: 'Planted area (ha)', type: 'number', min: 0, help: 'Defaults to the field area' },
    { name: 'seedQuantityKg', label: 'Seed quantity (kg)', type: 'number', min: 0 },
    { name: 'expectedYieldKg', label: 'Expected yield (kg)', type: 'number', min: 0 },
    { name: 'growthStage', label: 'Growth stage', type: 'select', options: enumOptions(GROWTH_STAGES) },
    { name: 'condition', label: 'Crop condition', type: 'select', options: enumOptions(CONDITIONS) },
    { name: 'status', label: 'Status', type: 'select', options: enumOptions(PLANTING_STATUS) },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ];

  const openForm = (mode, row) => {
    setCropId(row ? String(row.crop.id) : '');
    crud.setForm({ mode, row });
  };

  const columns = [
    { key: 'crop', header: 'Crop', search: (r) => `${t(r.crop.name)} ${r.variety?.name || ''}`,
      render: (r) => <div><p className="font-medium text-slate-800">{t(r.crop.name)}</p><p className="text-xs text-slate-500">{r.variety?.name || 'Variety n/a'}{r.season && ` · ${r.season}`}</p></div> },
    { key: 'field', header: 'Location', search: (r) => `${r.field.farm.name} ${r.field.name}`, render: (r) => `${r.field.farm.name} / ${r.field.name}` },
    { key: 'plantingDate', header: 'Planted', render: (r) => date(r.plantingDate) },
    { key: 'expectedHarvestDate', header: 'Expected harvest', render: (r) => date(r.expectedHarvestDate) },
    { key: 'growthStage', header: 'Stage', render: (r) => <Badge value={r.growthStage} tone="blue" /> },
    { key: 'condition', header: 'Condition', render: (r) => <Badge value={r.condition} /> },
    { key: 'status', header: 'Status', render: (r) => <Badge value={r.status} /> },
    { key: 'a', header: '', render: (r) => (
      <div className="flex justify-end gap-1">
        <Link to={`/farmer/crops/${r.id}/finance`} className="btn-ghost text-brand-700" title={t('Costs & profit')}><Wallet className="h-4 w-4" /></Link>
        <button className="btn-ghost" title={t('Growth monitoring')} onClick={() => setGrowthFor(r)}><Activity className="h-4 w-4" /></button>
        {canEdit && <button className="btn-ghost" title={t('Edit')} onClick={() => openForm('edit', r)}><Pencil className="h-4 w-4" /></button>}
        {canEdit && <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/plantings/${r.id}`, message: 'Delete this planting record and its growth history?' })}><Trash2 className="h-4 w-4" /></button>}
      </div>) },
  ];

  if (plantings.loading) return <Loading />;
  return (
    <>
      <ErrorAlert message={plantings.error} onRetry={plantings.reload} />
      <DataTable rows={plantings.data} columns={columns}
        filter={{ label: 'statuses', options: enumOptions(PLANTING_STATUS), get: (r) => r.status }}
        actions={canEdit && <button className="btn-primary" onClick={() => openForm('create')}><Plus className="h-4 w-4" />{t('New planting')}</button>} />
      <FormModal open={!!crud.form} size="lg" title={crud.form?.mode === 'edit' ? 'Edit planting' : 'Record planting'} fields={formFields}
        initial={crud.form?.row ? { ...crud.form.row, fieldId: crud.form.row.field.id, cropId: crud.form.row.crop.id, varietyId: crud.form.row.variety?.id ?? '' } : { plantingDate: today(), growthStage: 'GERMINATION', condition: 'GOOD', status: 'ACTIVE' }}
        url={crud.form?.mode === 'edit' ? `/plantings/${crud.form.row.id}` : '/plantings'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        onClose={() => crud.setForm(null)} onSaved={plantings.reload} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
      {growthFor && <GrowthModal planting={growthFor} canAdd={canGrow && growthFor.status === 'ACTIVE'} onClose={() => { setGrowthFor(null); plantings.reload(); }} />}
    </>
  );
}

function GrowthModal({ planting, canAdd, onClose }) {
  const growth = useApi(`/plantings/${planting.id}/growth`, { initial: [] });
  const [adding, setAdding] = useState(false);
  return (
    <Modal open title={`Growth monitoring · ${t(planting.crop.name)} on ${planting.field.name}`} onClose={onClose} size="lg">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span>{t('Current stage:')}{' '}<Badge value={planting.growthStage} tone="blue" /></span>
        <span>{t('Condition:')}{' '}<Badge value={planting.condition} /></span>
        <span className="text-slate-500">{t('Planted')}{' '}{date(planting.plantingDate)}</span>
        {canAdd && <button className="btn-primary btn-sm ml-auto" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />{t('Add observation')}</button>}
      </div>
      {growth.loading ? <Loading /> : growth.data.length === 0 ? <EmptyState title={t('No growth observations yet')} /> : (
        <ol className="relative ml-3 border-l border-slate-200">
          {growth.data.map((g) => (
            <li key={g.id} className="mb-5 ml-5">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
              <p className="text-sm font-medium text-slate-800">{label(g.stage)} · <Badge value={g.condition} /></p>
              <p className="text-xs text-slate-500">{date(g.recordDate)}{g.heightCm && ` · height ${num(g.heightCm)} cm`}{g.recordedBy && ` · by ${g.recordedBy.fullName}`}</p>
              {g.notes && <p className="mt-1 text-sm text-slate-600">{g.notes}</p>}
            </li>
          ))}
        </ol>
      )}
      <FormModal open={adding} title={t('Add growth observation')} url={`/plantings/${planting.id}/growth`} onClose={() => setAdding(false)} onSaved={growth.reload}
        initial={{ recordDate: today(), stage: planting.growthStage, condition: planting.condition }}
        fields={[
          { name: 'recordDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'stage', label: 'Growth stage', type: 'select', required: true, options: enumOptions(GROWTH_STAGES) },
          { name: 'condition', label: 'Condition', type: 'select', required: true, options: enumOptions(CONDITIONS) },
          { name: 'heightCm', label: 'Plant height (cm)', type: 'number', min: 0 },
          { name: 'notes', label: 'Observations', type: 'textarea' },
        ]} />
    </Modal>
  );
}

function Catalogue({ canAdd, canEdit }) {
  const crops = useApi('/crops', { initial: [] });
  const crud = useCrud(crops.reload);
  const [selected, setSelected] = useState(null);
  const varieties = useApi(selected ? `/crops/${selected.id}/varieties` : null, { initial: [] });
  const vCrud = useCrud(varieties.reload);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div>
        <DataTable rows={crops.data} onRowClick={setSelected}
          actions={canAdd && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Add crop')}</button>}
          columns={[
            { key: 'name', header: 'Crop', render: (r) => <span className={`font-medium ${selected?.id === r.id ? 'text-brand-700' : ''}`}>{r.name}</span> },
            { key: 'category', header: 'Category' },
            { key: 'typicalSeasonDays', header: 'Season', render: (r) => r.typicalSeasonDays ? `${r.typicalSeasonDays} days` : '—' },
            ...(canEdit ? [{ key: 'a', header: '', render: (r) => (
              <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <button className="btn-ghost" onClick={() => crud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/crops/${r.id}`, message: `Delete crop "${r.name}"?` })}><Trash2 className="h-4 w-4" /></button>
              </div>) }] : []),
          ]} />
      </div>
      <div className="card p-5">
        {!selected ? <EmptyState title={t('Select a crop')} text="Click a crop to see and manage its varieties." /> : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold">{selected.name} varieties</h3>
              {canAdd && <button className="btn-primary btn-sm" onClick={() => vCrud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Add variety')}</button>}
            </div>
            {varieties.data.length === 0 ? <EmptyState title={t('No varieties')} /> : (
              <ul className="divide-y divide-slate-100">
                {varieties.data.map((v) => (
                  <li key={v.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div><p className="font-medium">{v.name}</p><p className="text-xs text-slate-500">{v.maturityDays ? `${v.maturityDays} days to maturity` : ''} {v.description}</p></div>
                    {canEdit && <button className="btn-ghost text-red-600" onClick={() => vCrud.setConfirm({ url: `/varieties/${v.id}`, message: `Delete variety "${v.name}"?` })}><Trash2 className="h-4 w-4" /></button>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit crop' : 'Add crop'} initial={crud.form?.row || {}}
        url={crud.form?.mode === 'edit' ? `/crops/${crud.form.row.id}` : '/crops'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        onClose={() => crud.setForm(null)} onSaved={crops.reload}
        fields={[
          { name: 'name', label: 'Crop name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Cereal', 'Legume', 'Tuber', 'Vegetable', 'Fruit', 'Cash crop'].map((v) => ({ value: v, label: v })) },
          { name: 'typicalSeasonDays', label: 'Typical season (days)', type: 'number', min: 1 },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]} />
      <FormModal open={!!vCrud.form} title={`Add variety to ${selected?.name}`} url="/varieties" onClose={() => vCrud.setForm(null)} onSaved={varieties.reload}
        transform={(v) => ({ ...v, cropId: selected.id })}
        fields={[
          { name: 'name', label: 'Variety name', required: true },
          { name: 'maturityDays', label: 'Days to maturity', type: 'number', min: 1 },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
      <ConfirmDialog open={!!vCrud.confirm} message={vCrud.confirm?.message} busy={vCrud.busy} onConfirm={vCrud.remove} onClose={() => vCrud.setConfirm(null)} />
    </div>
  );
}
