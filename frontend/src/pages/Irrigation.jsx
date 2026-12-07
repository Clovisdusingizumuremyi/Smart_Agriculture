import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarClock, CheckCircle2, Droplets, Pencil, Plus, Trash2, Waves } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, Loading, PageHeader, StatCard, Tabs } from '../components/ui';
import { SCHEDULE_STATUS, dateTime, enumOptions, money, nowLocal, num } from '../utils/format';
import { t } from '../i18n';

export default function Irrigation() {
  const { hasRole } = useAuth();
  const canPlan = hasRole('ADMIN', 'FARMER');
  const canRecord = canPlan;
  const [tab, setTab] = useState('schedules');
  const summary = useApi('/irrigation/summary');
  const schedules = useApi('/irrigation/schedules', { initial: [] });
  const records = useApi('/irrigation/records', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const sCrud = useCrud(() => { schedules.reload(); summary.reload(); });
  const rCrud = useCrud(() => { records.reload(); summary.reload(); });
  const fieldOptions = fields.data.map((f) => ({ value: f.id, label: `${f.farm.name} / ${f.name}` }));

  const reloadAll = () => { schedules.reload(); records.reload(); summary.reload(); };

  return (
    <div>
      <PageHeader icon={Droplets} title={t('Irrigation')} subtitle="Plan irrigation, record water usage and review history"
        actions={<>
          {canPlan && <button className="btn-secondary" onClick={() => sCrud.setForm({ mode: 'create' })}><CalendarClock className="h-4 w-4" />{t('Schedule')}</button>}
          {canRecord && <button className="btn-primary" onClick={() => rCrud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Record irrigation')}</button>}
        </>} />
      {summary.data && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total water used" value={`${num(summary.data.totalWaterLiters / 1000)} m³`} icon={Waves} tone="blue" />
          <StatCard label="Irrigation events" value={summary.data.irrigationCount} icon={CheckCircle2} />
          <StatCard label="Pending schedules" value={summary.data.pendingSchedules} icon={CalendarClock} tone="amber" />
        </div>
      )}
      {summary.data?.byMonth?.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 font-semibold">{t('Water usage per month (litres)')}</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={summary.data.byMonth}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => `${num(v)} L`} /><Bar dataKey="liters" fill="#0ea5e9" radius={[4, 4, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card p-5">
            <h3 className="mb-3 font-semibold">{t('Water usage per field (litres)')}</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={summary.data.byField} layout="vertical" margin={{ left: 40 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis type="number" /><YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11 }} /><Tooltip formatter={(v) => `${num(v)} L`} /><Bar dataKey="liters" fill="#16a34a" radius={[0, 4, 4, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      <Tabs active={tab} onChange={setTab} tabs={[{ key: 'schedules', label: 'Schedules' }, { key: 'records', label: 'Irrigation history' }]} />
      <ErrorAlert message={schedules.error || records.error} />
      {tab === 'schedules' ? (schedules.loading ? <Loading /> : (
        <DataTable rows={schedules.data} filter={{ label: 'statuses', options: enumOptions(SCHEDULE_STATUS), get: (r) => r.status }}
          empty={<EmptyState title={t('No irrigation schedules')} />}
          columns={[
            { key: 'scheduledAt', header: 'When', render: (r) => dateTime(r.scheduledAt) },
            { key: 'field', header: 'Field', render: (r) => `${r.field.farm.name} / ${r.field.name}`, search: (r) => `${r.field.farm.name} ${r.field.name}` },
            { key: 'durationMinutes', header: 'Duration', render: (r) => `${r.durationMinutes} min` },
            { key: 'plannedWaterLiters', header: 'Planned water', render: (r) => r.plannedWaterLiters ? `${num(r.plannedWaterLiters)} L` : '—' },
            { key: 'status', header: 'Status', render: (r) => <Badge value={r.status} /> },
            { key: 'a', header: '', render: (r) => (
              <div className="flex justify-end gap-1">
                {r.status === 'PENDING' && canRecord && <button className="btn-secondary btn-sm" onClick={() => rCrud.setForm({ mode: 'create', row: r })}>{t('Mark done')}</button>}
                {canPlan && <button className="btn-ghost" onClick={() => sCrud.setForm({ mode: 'edit', row: r })}><Pencil className="h-4 w-4" /></button>}
                {canPlan && <button className="btn-ghost text-red-600" onClick={() => sCrud.setConfirm({ url: `/irrigation/schedules/${r.id}`, message: 'Delete this schedule?' })}><Trash2 className="h-4 w-4" /></button>}
              </div>) },
          ]} />
      )) : (records.loading ? <Loading /> : (
        <DataTable rows={records.data}
          columns={[
            { key: 'irrigatedAt', header: 'Date', render: (r) => dateTime(r.irrigatedAt) },
            { key: 'field', header: 'Field', render: (r) => `${r.field.farm.name} / ${r.field.name}`, search: (r) => `${r.field.farm.name} ${r.field.name}` },
            { key: 'durationMinutes', header: 'Duration', render: (r) => `${r.durationMinutes} min` },
            { key: 'waterUsedLiters', header: 'Water used', render: (r) => `${num(r.waterUsedLiters)} L` },
            { key: 'method', header: 'Method' },
            { key: 'cost', header: 'Cost', render: (r) => r.cost ? money(r.cost) : '—' },
            { key: 'recordedBy', header: 'Recorded by', render: (r) => r.recordedBy?.fullName || '—' },
            ...(canPlan ? [{ key: 'a', header: '', render: (r) => <button className="btn-ghost text-red-600" onClick={() => rCrud.setConfirm({ url: `/irrigation/records/${r.id}`, message: 'Delete this irrigation record?' })}><Trash2 className="h-4 w-4" /></button> }] : []),
          ]} />
      ))}

      <FormModal open={!!sCrud.form} title={sCrud.form?.mode === 'edit' ? 'Edit schedule' : 'Schedule irrigation'}
        url={sCrud.form?.mode === 'edit' ? `/irrigation/schedules/${sCrud.form.row.id}` : '/irrigation/schedules'} method={sCrud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={sCrud.form?.row ? { ...sCrud.form.row, fieldId: sCrud.form.row.field.id, scheduledAt: sCrud.form.row.scheduledAt.slice(0, 16) } : { scheduledAt: nowLocal(), durationMinutes: 60, status: 'PENDING' }}
        onClose={() => sCrud.setForm(null)} onSaved={reloadAll}
        fields={[
          { name: 'fieldId', label: 'Field', type: 'select', required: true, options: fieldOptions, full: true },
          { name: 'scheduledAt', label: 'Date & time', type: 'datetime-local', required: true },
          { name: 'durationMinutes', label: 'Duration (minutes)', type: 'number', required: true, min: 1, max: 1440 },
          { name: 'plannedWaterLiters', label: 'Planned water (litres)', type: 'number', min: 0 },
          { name: 'status', label: 'Status', type: 'select', options: enumOptions(SCHEDULE_STATUS) },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]} />
      <FormModal open={!!rCrud.form} title={t('Record irrigation')} url="/irrigation/records" onClose={() => rCrud.setForm(null)} onSaved={reloadAll}
        transform={(v) => ({ ...v, scheduleId: rCrud.form?.row?.id ?? null })}
        initial={rCrud.form?.row ? { fieldId: rCrud.form.row.field.id, irrigatedAt: nowLocal(), durationMinutes: rCrud.form.row.durationMinutes, waterUsedLiters: rCrud.form.row.plannedWaterLiters ?? '' } : { irrigatedAt: nowLocal() }}
        fields={[
          { name: 'fieldId', label: 'Field', type: 'select', required: true, options: fieldOptions, full: true, disabled: !!rCrud.form?.row },
          { name: 'irrigatedAt', label: 'Date & time', type: 'datetime-local', required: true, max: nowLocal() },
          { name: 'durationMinutes', label: 'Duration (minutes)', type: 'number', required: true, min: 1, max: 1440 },
          { name: 'waterUsedLiters', label: 'Water used (litres)', type: 'number', required: true, min: 0 },
          { name: 'method', label: 'Method', type: 'select', placeholder: 'Field default', options: ['Drip', 'Sprinkler', 'Furrow', 'Manual'].map((v) => ({ value: v, label: v })) },
          { name: 'cost', label: 'Cost (RWF)', type: 'number', min: 0, help: 'If entered, recorded automatically as an irrigation expense' },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]} />
      <ConfirmDialog open={!!sCrud.confirm} message={sCrud.confirm?.message} busy={sCrud.busy} onConfirm={sCrud.remove} onClose={() => sCrud.setConfirm(null)} />
      <ConfirmDialog open={!!rCrud.confirm} message={rCrud.confirm?.message} busy={rCrud.busy} onConfirm={rCrud.remove} onClose={() => rCrud.setConfirm(null)} />
    </div>
  );
}
