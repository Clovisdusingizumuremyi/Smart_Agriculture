import { useState } from 'react';
import { CheckCircle2, ClipboardList, Pencil, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { PRIORITIES, TASK_STATUS, date, dateTime, enumOptions } from '../utils/format';

export default function Tasks() {
  const { user, hasRole } = useAuth();
  const canAssign = hasRole('ADMIN', 'FARMER', 'FARM_MANAGER');
  const tasks = useApi('/tasks', { initial: [] });
  const farms = useApi('/farms', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const [farmId, setFarmId] = useState('');
  const workers = useApi(farmId ? `/farms/${farmId}/workers` : null, { initial: [] });
  const crud = useCrud(tasks.reload);
  const [statusFor, setStatusFor] = useState(null);

  const assignees = () => {
    const list = workers.data.filter((w) => w.active).map((w) => ({ value: w.worker.id, label: `${w.worker.fullName} (worker)` }));
    const farm = farms.data.find((f) => String(f.id) === String(farmId));
    if (farm?.manager) list.push({ value: farm.manager.id, label: `${farm.manager.fullName} (manager)` });
    return list;
  };

  const open = (mode, row) => { setFarmId(row ? String(row.farm.id) : ''); crud.setForm({ mode, row }); };
  const overdue = (t) => t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10) && !['DONE', 'CANCELLED'].includes(t.status);
  const d = tasks.data;

  return (
    <div>
      <PageHeader icon={ClipboardList} title={user.role === 'FARM_WORKER' ? 'My Tasks' : 'Tasks'} subtitle="Assign farm work and track progress"
        actions={canAssign && <button className="btn-primary" onClick={() => open('create')}><Plus className="h-4 w-4" />Assign task</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="To do" value={d.filter((t) => t.status === 'TODO').length} tone="amber" />
        <StatCard label="In progress" value={d.filter((t) => t.status === 'IN_PROGRESS').length} tone="blue" />
        <StatCard label="Completed" value={d.filter((t) => t.status === 'DONE').length} />
        <StatCard label="Overdue" value={d.filter(overdue).length} tone="red" />
      </div>
      <ErrorAlert message={tasks.error} onRetry={tasks.reload} />
      {tasks.loading ? <Loading /> : (
        <DataTable rows={d} filter={{ label: 'statuses', options: enumOptions(TASK_STATUS), get: (t) => t.status }}
          columns={[
            { key: 'title', header: 'Task', render: (t) => <div className="max-w-sm whitespace-normal"><p className="font-medium">{t.title}</p>{t.description && <p className="text-xs text-slate-500">{t.description}</p>}{t.completionNotes && <p className="text-xs text-brand-700">Notes: {t.completionNotes}</p>}</div> },
            { key: 'farm', header: 'Location', render: (t) => `${t.farm.name}${t.field ? ` / ${t.field.name}` : ''}`, search: (t) => t.farm.name },
            { key: 'assignedTo', header: 'Assigned to', render: (t) => t.assignedTo.fullName, search: (t) => t.assignedTo.fullName },
            { key: 'dueDate', header: 'Due', render: (t) => <span className={overdue(t) ? 'font-medium text-red-600' : ''}>{date(t.dueDate)}</span> },
            { key: 'priority', header: 'Priority', render: (t) => <Badge value={t.priority} /> },
            { key: 'status', header: 'Status', render: (t) => <div><Badge value={t.status} />{t.completedAt && <p className="mt-0.5 text-[11px] text-slate-400">{dateTime(t.completedAt)}</p>}</div> },
            { key: 'a', header: '', render: (t) => (
              <div className="flex justify-end gap-1">
                {t.status === 'TODO' && <button className="btn-ghost text-sky-600" title="Start" onClick={() => setStatusFor({ task: t, status: 'IN_PROGRESS' })}><PlayCircle className="h-4 w-4" /></button>}
                {['TODO', 'IN_PROGRESS'].includes(t.status) && <button className="btn-ghost text-brand-600" title="Complete" onClick={() => setStatusFor({ task: t, status: 'DONE' })}><CheckCircle2 className="h-4 w-4" /></button>}
                {canAssign && <button className="btn-ghost" title="Edit" onClick={() => open('edit', t)}><Pencil className="h-4 w-4" /></button>}
                {canAssign && <button className="btn-ghost text-red-600" title="Delete" onClick={() => crud.setConfirm({ url: `/tasks/${t.id}`, message: `Delete task "${t.title}"?` })}><Trash2 className="h-4 w-4" /></button>}
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit task' : 'Assign task'}
        url={crud.form?.mode === 'edit' ? `/tasks/${crud.form.row.id}` : '/tasks'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, farmId: crud.form.row.farm.id, fieldId: crud.form.row.field?.id ?? '', assignedToId: crud.form.row.assignedTo.id } : { priority: 'MEDIUM' }}
        onClose={() => crud.setForm(null)} onSaved={tasks.reload}
        fields={[
          { name: 'farmId', label: 'Farm', type: 'select', required: true, options: farms.data.map((f) => ({ value: f.id, label: f.name })), onChange: (v, set) => { setFarmId(v); set('assignedToId', ''); set('fieldId', ''); } },
          { name: 'fieldId', label: 'Field', type: 'select', placeholder: 'Whole farm', options: (v) => fields.data.filter((f) => String(f.farm.id) === String(v.farmId)).map((f) => ({ value: f.id, label: f.name })) },
          { name: 'assignedToId', label: 'Assign to', type: 'select', required: true, options: assignees, help: 'Only workers assigned to this farm (or its manager)' },
          { name: 'priority', label: 'Priority', type: 'select', options: enumOptions(PRIORITIES) },
          { name: 'title', label: 'Title', required: true, full: true },
          { name: 'description', label: 'Instructions', type: 'textarea' },
          { name: 'dueDate', label: 'Due date', type: 'date' },
        ]} />
      <FormModal open={!!statusFor} title={statusFor?.status === 'DONE' ? 'Complete task' : 'Start task'} url={`/tasks/${statusFor?.task.id}/status`} method="patch"
        submitText={statusFor?.status === 'DONE' ? 'Mark as done' : 'Start'} onClose={() => setStatusFor(null)} onSaved={tasks.reload}
        transform={(v) => ({ status: statusFor.status, notes: v.notes })}
        fields={[{ name: 'notes', label: statusFor?.status === 'DONE' ? 'What was done? (activity record)' : 'Notes (optional)', type: 'textarea' }]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
