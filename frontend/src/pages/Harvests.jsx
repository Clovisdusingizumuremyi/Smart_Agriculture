import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Pencil, Plus, Scale, Trash2, Wheat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { date, num, today } from '../utils/format';
import { t } from '../i18n';

export default function Harvests() {
  const { hasRole } = useAuth();
  const canEdit = hasRole('ADMIN', 'FARMER');
  const harvests = useApi('/harvests', { initial: [] });
  const report = useApi('/harvests/report');
  const plantings = useApi('/plantings', { initial: [] });
  const crud = useCrud(() => { harvests.reload(); report.reload(); });
  const r = report.data;

  return (
    <div>
      <PageHeader icon={Wheat} title={t('Harvest Management')} subtitle="Record harvests and compare expected against actual production"
        actions={canEdit && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Record harvest')}</button>} />
      {r && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Total harvested" value={`${num(r.totalHarvestKg, 0)} kg`} icon={Wheat} tone="amber" />
            <StatCard label="Harvest records" value={r.harvestCount} icon={Scale} />
            <StatCard label="Crops harvested" value={r.byCrop.length} icon={Wheat} tone="green" />
          </div>
          {r.expectedVsActual.length > 0 && (
            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="card p-5 lg:col-span-2">
                <h3 className="mb-3 font-semibold">{t('Expected vs actual production (kg)')}</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={r.expectedVsActual}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis /><Tooltip formatter={(v) => `${num(v)} kg`} /><Legend />
                    <Bar dataKey="expectedKg" name={t('Expected')} fill="#94a3b8" radius={[4, 4, 0, 0]} /><Bar dataKey="actualKg" name={t('Actual')} fill="#16a34a" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              </div>
              <div className="card p-5">
                <h3 className="mb-3 font-semibold">{t('Yield performance')}</h3>
                <ul className="space-y-3 text-sm">
                  {r.expectedVsActual.map((x) => (
                    <li key={x.plantingId}><p className="font-medium">{x.label}</p>
                      <p className="text-xs text-slate-500">{x.achievementPercent != null ? `${x.achievementPercent}% of expected` : 'No expected yield set'}{x.yieldPerHectare && ` · ${num(x.yieldPerHectare, 0)} kg/ha`}</p></li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
      <ErrorAlert message={harvests.error} onRetry={harvests.reload} />
      {harvests.loading ? <Loading /> : (
        <DataTable rows={harvests.data}
          columns={[
            { key: 'harvestDate', header: 'Date', render: (h) => date(h.harvestDate) },
            { key: 'crop', header: 'Crop', render: (h) => `${t(h.planting.crop.name)}${h.planting.variety ? ` (${h.planting.variety.name})` : ''}`, search: (h) => h.planting.crop.name },
            { key: 'season', header: 'Season', render: (h) => h.planting.season || '—' },
            { key: 'loc', header: 'Location', render: (h) => `${h.planting.field.farm.name} / ${h.planting.field.name}`, search: (h) => h.planting.field.farm.name },
            { key: 'quantityKg', header: 'Quantity', render: (h) => <span className="font-medium">{num(h.quantityKg)} kg</span> },
            { key: 'expected', header: 'Expected', render: (h) => h.planting.expectedYieldKg ? `${num(h.planting.expectedYieldKg)} kg` : '—' },
            { key: 'qualityGrade', header: 'Quality', render: (h) => <Badge tone={h.qualityGrade === 'A' ? 'green' : h.qualityGrade === 'REJECTED' ? 'red' : 'amber'}>{t('Grade')}{' '}{h.qualityGrade}</Badge> },
            ...(canEdit ? [{ key: 'a', header: '', render: (h) => (
              <div className="flex justify-end gap-1">
                <button className="btn-ghost" onClick={() => crud.setForm({ mode: 'edit', row: h })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" onClick={() => crud.setConfirm({ url: `/harvests/${h.id}`, message: 'Delete this harvest record?' })}><Trash2 className="h-4 w-4" /></button>
              </div>) }] : []),
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit harvest' : 'Record harvest'}
        url={crud.form?.mode === 'edit' ? `/harvests/${crud.form.row.id}` : '/harvests'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, plantingId: crud.form.row.planting.id } : { harvestDate: today(), qualityGrade: 'A', markPlantingHarvested: true }}
        onClose={() => crud.setForm(null)} onSaved={() => { harvests.reload(); report.reload(); plantings.reload(); }}
        fields={[
          { name: 'plantingId', label: 'Planting (crop & field)', type: 'select', required: true, full: true,
            options: plantings.data.filter((p) => p.status === 'ACTIVE' || p.id === crud.form?.row?.planting.id).map((p) => ({ value: p.id, label: `${t(p.crop.name)} - ${p.field.farm.name} / ${p.field.name}${p.season ? ` (${p.season})` : ''}` })) },
          { name: 'harvestDate', label: 'Harvest date', type: 'date', required: true, max: today() },
          { name: 'quantityKg', label: 'Quantity (kg)', type: 'number', required: true, min: 0.01 },
          { name: 'qualityGrade', label: 'Quality grade', type: 'select', required: true, options: ['A', 'B', 'C', 'REJECTED'].map((g) => ({ value: g, label: g })) },
          { name: 'notes', label: 'Notes', type: 'textarea' },
          { name: 'markPlantingHarvested', label: 'Mark planting as harvested (final harvest)', type: 'checkbox' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
