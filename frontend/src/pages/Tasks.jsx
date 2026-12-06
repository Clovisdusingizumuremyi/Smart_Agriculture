import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Pencil, Phone, PlayCircle, Plus, Trash2, Users } from 'lucide-react';
import { useApi } from '../utils/useApi';
import { usePath } from '../utils/paths';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, InfoAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { PRIORITIES, TASK_STATUS, date, dateTime, enumOptions } from '../utils/format';

/**
 * Farm tasks managed by the farmer. Tasks are assigned to people working on the farm
 * (from the farm's staff list or by typing a name and phone) - they don't need accounts.
 */
export default function Tasks() {
  const p = usePath();
  const tasks = useApi('/tasks', { initial: [] });
  const farms = useApi('/farms', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const [farmId, setFarmId] = useState('');
  const workers = useApi(farmId ? `/farms/${farmId}/workers` : null, { initial: [] });
  const crud = useCrud(tasks.reload);
  const [statusFor, setStatusFor] = useState(null);

  const open = (mode, row) => { setFarmId(row ? String(row.farm.id) : ''); crud.setForm({ mode, row }); };
  const overdue = (t) => t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10) && !['DONE', 'CANCELLED'].includes(t.status);
  const d = tasks.data;

  return (
    <div>
      <PageHeader icon={ClipboardList} title="Tasks & Workers" subtitle="Plan farm work, assign it to your workers and follow progress"
        actions={<button className="btn-primary" onClick={() => open('create')} disabled={!farms.data.length}><Plus className="h-4 w-4" />New task</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="To do" value={d.filter((t) => t.status === 'TODO').length} tone="amber" />
        <StatCard label="In progress" value={d.filter((t) => t.status === 'IN_PROGRESS').length} tone="blue" />
        <StatCard label="Completed" value={d.filter((t) => t.status === 'DONE').length} />
        <StatCard label="Overdue" value={d.filter(overdue).length} tone="red" />
      </div>
      <div className="mb-4"><InfoAlert><Users className="mr-1 inline h-4 w-4" />Workers are recorded per farm in <b>Farms → open a farm → Farm staff</b>. They don't need accounts: you update task progress when they report back.</InfoAlert></div>
      <ErrorAlert message={tasks.error} onRetry={tasks.reload} />
      {tasks.loading ? <Loading /> : (
        <DataTable rows={d} filter={{ label: 'statuses', options: enumOptions(TASK_STATUS), get: (t) => t.status }}
          columns={[
            { key: 'title', header: 'Task', render: (t) => <div className="max-w-sm whitespace-normal"><p className="font-medium">{t.title}</p>{t.description && <p className="text-xs text-slate-500">{t.description}</p>}{t.completionNotes && <p className="text-xs text-brand-700">Notes: {t.completionNotes}</p>}</div> },
            { key: 'farm', header: 'Location', render: (t) => `${t.farm.name}${t.field ? ` / ${t.field.name}` : ''}`, search: (t) => t.farm.name },
            { key: 'assigneeName', header: 'Assigned to', render: (t) => <div><p>{t.assigneeName}</p>{t.assigneePhone && <a href={`tel:${t.assigneePhone}`} className="flex items-center gap-1 text-xs text-brand-700"><Phone className="h-3 w-3" />{t.assigneePhone}</a>}</div> },
            { key: 'dueDate', header: 'Due', render: (t) => <span className={overdue(t) ? 'font-medium text-red-600' : ''}>{date(t.dueDate)}</span> },
            { key: 'priority', header: 'Priority', render: (t) => <Badge value={t.priority} /> },
            { key: 'status', header: 'Status', render: (t) => <div><Badge value={t.status} />{t.completedAt && <p className="mt-0.5 text-[11px] text-slate-400">{dateTime(t.completedAt)}</p>}</div> },
            { key: 'a', header: '', render: (t) => (
              <div className="flex justify-end gap-1">
                {t.status === 'TODO' && <button className="btn-ghost text-sky-600" title="Mark in progress" onClick={() => setStatusFor({ task: t, status: 'IN_PROGRESS' })}><PlayCircle className="h-4 w-4" /></button>}
                {['TODO', 'IN_PROGRESS'].includes(t.status) && <button className="btn-ghost text-brand-600" title="Mark completed" onClick={() => setStatusFor({ task: t, status: 'DONE' })}><CheckCircle2 className="h-4 w-4" /></button>}
                <button className="btn-ghost" title="Edit" onClick={() => open('edit', t)}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" title="Delete" onClick={() => crud.setConfirm({ url: `/tasks/${t.id}`, message: `Delete task "${t.title}"?` })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit task' : 'New task'}
        url={crud.form?.mode === 'edit' ? `/tasks/${crud.form.row.id}` : '/tasks'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, farmId: crud.form.row.farm.id, fieldId: crud.form.row.field?.id ?? '', workerId: crud.form.row.worker?.id ?? '' } : { priority: 'MEDIUM' }}
        onClose={() => crud.setForm(null)} onSaved={tasks.reload}
        transform={(v) => (v.workerId ? { ...v, assigneeName: null } : v)}
        fields={[
          { name: 'farmId', label: 'Farm', type: 'select', required: true, options: farms.data.map((f) => ({ value: f.id, label: f.name })), onChange: (v, set) => { setFarmId(v); set('workerId', ''); set('fieldId', ''); } },
          { name: 'fieldId', label: 'Field', type: 'select', placeholder: 'Whole farm', options: (v) => fields.data.filter((f) => String(f.farm.id) === String(v.farmId)).map((f) => ({ value: f.id, label: f.name })) },
          { name: 'workerId', label: 'Assign to worker', type: 'select', placeholder: 'Someone else (type name below)',
            options: () => workers.data.filter((w) => w.active).map((w) => ({ value: w.id, label: `${w.fullName}${w.position ? ` (${w.position})` : ''}` })) },
          { name: 'priority', label: 'Priority', type: 'select', options: enumOptions(PRIORITIES) },
          { name: 'assigneeName', label: 'Person name', show: (v) => !v.workerId, required: false, help: 'Required when no worker is selected' },
          { name: 'assigneePhone', label: 'Person phone', show: (v) => !v.workerId },
          { name: 'title', label: 'Title', required: true, full: true },
          { name: 'description', label: 'Instructions', type: 'textarea' },
          { name: 'dueDate', label: 'Due date', type: 'date' },
        ]}>
        {farmId && workers.data.length === 0 && !workers.loading && <p className="mb-3 text-xs text-slate-500">No workers recorded for this farm yet. <Link to={p(`/farms/${farmId}`)} className="text-brand-700 underline">Add farm staff</Link> or type a name below.</p>}
      </FormModal>
      <FormModal open={!!statusFor} title={statusFor?.status === 'DONE' ? 'Mark task as completed' : 'Mark task in progress'} url={`/tasks/${statusFor?.task.id}/status`} method="patch"
        submitText={statusFor?.status === 'DONE' ? 'Mark as done' : 'Start'} onClose={() => setStatusFor(null)} onSaved={tasks.reload}
        transform={(v) => ({ status: statusFor.status, notes: v.notes })}
        fields={[{ name: 'notes', label: statusFor?.status === 'DONE' ? 'What was done? (activity record)' : 'Notes (optional)', type: 'textarea' }]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
