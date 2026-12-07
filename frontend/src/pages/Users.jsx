import { useState } from 'react';
import { Ban, Pencil, Plus, Power, RotateCcw, Trash2, Users as UsersIcon } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import { useToast } from '../components/Toast';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, ErrorAlert, InfoAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { ROLES, dateTime, enumOptions, label } from '../utils/format';
import { t } from '../i18n';

const status = (u) => (u.suspended ? ['Suspended', 'red'] : u.active ? ['Active', 'green'] : ['Deactivated', 'slate']);

/** Admin user management: farmers, buyers and administrators. */
export default function Users() {
  const { user: me } = useAuth();
  const users = useApi('/users', { initial: [] });
  const crud = useCrud(users.reload);
  const toast = useToast();
  const [suspend, setSuspend] = useState(null);
  const [toggle, setToggle] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn, msg) => {
    setBusy(true);
    try { await fn(); toast(msg); users.reload(); setToggle(null); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  const editing = crud.form?.mode === 'edit';
  const d = users.data;
  const legacy = d.filter((u) => u.legacyRole);
  return (
    <div>
      <PageHeader icon={UsersIcon} title={t('User Management')} subtitle="Farmers, buyers and administrators: create accounts, activate, deactivate or suspend"
        actions={<button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('New user')}</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Farmers" value={d.filter((u) => u.role === 'FARMER').length} />
        <StatCard label="Buyers" value={d.filter((u) => u.role === 'BUYER').length} tone="blue" />
        <StatCard label="Administrators" value={d.filter((u) => u.role === 'ADMIN').length} tone="violet" />
        <StatCard label="Suspended / deactivated" value={d.filter((u) => u.suspended || !u.active).length} tone="red" />
      </div>
      {legacy.length > 0 && <div className="mb-4"><InfoAlert tone="amber">{legacy.length} account(s) were migrated from retired roles (Farm Manager / Worker / Officer). They were converted to deactivated Farmer accounts — review them and activate, change role or delete as appropriate.</InfoAlert></div>}
      <ErrorAlert message={users.error} onRetry={users.reload} />
      {users.loading ? <Loading /> : (
        <DataTable rows={d} filter={{ label: 'roles', options: enumOptions(ROLES), get: (u) => u.role }}
          columns={[
            { key: 'fullName', header: 'Name', render: (u) => <div><p className="font-medium">{u.fullName}</p><p className="text-xs text-slate-500">{u.email}</p></div>, search: (u) => `${u.fullName} ${u.email} ${u.phone}` },
            { key: 'role', header: 'Role', render: (u) => <div><Badge tone="violet">{label(u.role)}</Badge>{u.legacyRole && <p className="mt-0.5 text-[11px] text-amber-700">{t('was')}{' '}{label(u.legacyRole)}</p>}</div> },
            { key: 'phone', header: 'Phone' },
            { key: 'location', header: 'Location' },
            { key: 'lastLoginAt', header: 'Last login', render: (u) => dateTime(u.lastLoginAt) },
            { key: 'active', header: 'Status', render: (u) => { const [st, tone] = status(u); return <div><Badge tone={tone}>{st}</Badge>{u.suspended && u.suspensionReason && <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-500" title={u.suspensionReason}>{u.suspensionReason}</p>}</div>; } },
            { key: 'a', header: '', render: (u) => u.id !== me.id && (
              <div className="flex justify-end gap-1">
                <button className={`btn-ghost ${u.active ? 'text-amber-600' : 'text-brand-600'}`} title={u.active ? 'Deactivate' : 'Activate'} onClick={() => setToggle(u)}><Power className="h-4 w-4" /></button>
                {u.role !== 'ADMIN' && (u.suspended
                  ? <button className="btn-ghost text-brand-600" title={t('Reinstate')} onClick={() => run(() => api.patch(`/users/${u.id}/reinstate`), 'Account reinstated')}><RotateCcw className="h-4 w-4" /></button>
                  : <button className="btn-ghost text-red-600" title={t('Suspend')} onClick={() => setSuspend(u)}><Ban className="h-4 w-4" /></button>)}
                <button className="btn-ghost" title={t('Edit')} onClick={() => crud.setForm({ mode: 'edit', row: u })}><Pencil className="h-4 w-4" /></button>
                <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/users/${u.id}`, message: `Delete ${u.fullName}? Users with records cannot be deleted - deactivate them instead.` })}><Trash2 className="h-4 w-4" /></button>
              </div>) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={editing ? 'Edit user' : 'Create user'} url={editing ? `/users/${crud.form.row.id}` : '/users'} method={editing ? 'put' : 'post'}
        initial={crud.form?.row || { role: 'FARMER', active: true }} onClose={() => crud.setForm(null)} onSaved={users.reload}
        fields={[
          { name: 'fullName', label: 'Full name / business name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'role', label: 'Role', type: 'select', required: true, options: enumOptions(ROLES), help: 'Only administrators can create administrator accounts.' },
          { name: 'password', label: editing ? 'New password (leave blank to keep)' : 'Password', type: 'password', required: !editing, minLength: 8 },
          { name: 'phone', label: 'Phone' },
          { name: 'location', label: 'Location' },
          { name: 'active', label: 'Account active', type: 'checkbox' },
        ]} />
      <FormModal open={!!suspend} title={`Suspend ${suspend?.fullName || ''}`} url={`/users/${suspend?.id}/suspend`} method="patch" submitText="Suspend account"
        onClose={() => setSuspend(null)} onSaved={users.reload}
        fields={[{ name: 'reason', label: 'Reason (shown to administrators, recorded in the audit log)', type: 'textarea', required: true }]}>
        <p className="mb-3 text-sm text-slate-600">{t('A suspended user cannot sign in and is logged out immediately. Their data is kept. You can reinstate the account at any time.')}</p>
      </FormModal>
      <ConfirmDialog open={!!toggle} title={toggle?.active ? 'Deactivate account?' : 'Activate account?'} confirmText={toggle?.active ? 'Deactivate' : 'Activate'} busy={busy}
        message={toggle?.active ? `${toggle?.fullName} will no longer be able to sign in.` : `${toggle?.fullName} will be able to sign in again.`}
        onConfirm={() => run(() => api.patch(`/users/${toggle.id}/active?value=${!toggle.active}`), toggle.active ? 'Account deactivated' : 'Account activated')}
        onClose={() => setToggle(null)} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
