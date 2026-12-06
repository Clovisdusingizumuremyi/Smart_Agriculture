import { Pencil, Plus, Power, Trash2, Users as UsersIcon } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import { useToast } from '../components/Toast';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { ROLES, dateTime, enumOptions, label } from '../utils/format';

export default function Users() {
  const { user: me } = useAuth();
  const users = useApi('/users', { initial: [] });
  const crud = useCrud(users.reload);
  const toast = useToast();

  const toggle = async (u) => {
    try { await api.patch(`/users/${u.id}/active?value=${!u.active}`); toast(u.active ? 'Account deactivated' : 'Account activated'); users.reload(); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };

  const editing = crud.form?.mode === 'edit';
  return (
    <div>
      <PageHeader icon={UsersIcon} title="User Management" subtitle="Create accounts, assign roles and activate or deactivate users"
        actions={<button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />New user</button>} />
      <ErrorAlert message={users.error} onRetry={users.reload} />
      {users.loading ? <Loading /> : (
        <DataTable rows={users.data} filter={{ label: 'roles', options: enumOptions(ROLES), get: (u) => u.role }}
          columns={[
            { key: 'fullName', header: 'Name', render: (u) => <div><p className="font-medium">{u.fullName}</p><p className="text-xs text-slate-500">{u.email}</p></div>, search: (u) => `${u.fullName} ${u.email}` },
            { key: 'role', header: 'Role', render: (u) => <Badge tone="violet">{label(u.role)}</Badge> },
            { key: 'phone', header: 'Phone' },
            { key: 'location', header: 'Location' },
            { key: 'lastLoginAt', header: 'Last login', render: (u) => dateTime(u.lastLoginAt) },
            { key: 'active', header: 'Status', render: (u) => <Badge tone={u.active ? 'green' : 'red'}>{u.active ? 'Active' : 'Inactive'}</Badge> },
            { key: 'a', header: '', render: (u) => u.id !== me.id && (
              <div className="flex justify-end gap-1">
                <button className={`btn-ghost ${u.active ? 'text-amber-600' : 'text-brand-600'}`} title={u.active ? 'Deactivate' : 'Activate'} onClick={() => toggle(u)}><Power className="h-4 w-4" /></button>
                <button className="btn-ghost" title="Edit" onClick={() => crud.setForm({ mode: 'edit', row: u })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" title="Delete" onClick={() => crud.setConfirm({ url: `/users/${u.id}`, message: `Delete ${u.fullName}? Users with records cannot be deleted - deactivate them instead.` })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={editing ? 'Edit user' : 'Create user'} url={editing ? `/users/${crud.form.row.id}` : '/users'} method={editing ? 'put' : 'post'}
        initial={crud.form?.row || { role: 'FARMER', active: true }} onClose={() => crud.setForm(null)} onSaved={users.reload}
        fields={[
          { name: 'fullName', label: 'Full name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'role', label: 'Role', type: 'select', required: true, options: enumOptions(ROLES) },
          { name: 'password', label: editing ? 'New password (leave blank to keep)' : 'Password', type: 'password', required: !editing, minLength: 8 },
          { name: 'phone', label: 'Phone' },
          { name: 'location', label: 'Location' },
          { name: 'active', label: 'Account active', type: 'checkbox' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
