import { useState } from 'react';
import { KeyRound, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FormModal from '../components/FormModal';
import { Badge, PageHeader } from '../components/ui';
import { dateTime, label } from '../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [edit, setEdit] = useState(false);
  const [pwd, setPwd] = useState(false);
  const row = (k, v) => <div className="flex justify-between border-b border-slate-100 py-3 text-sm"><span className="text-slate-500">{k}</span><span className="font-medium text-slate-800">{v || '—'}</span></div>;

  return (
    <div className="max-w-2xl">
      <PageHeader icon={UserCircle} title="My Profile" subtitle="Your account details and security" />
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-xl font-semibold text-white">{user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
          <div><p className="text-lg font-semibold">{user.fullName}</p><Badge tone="violet">{label(user.role)}</Badge></div>
        </div>
        {row('Email', user.email)}
        {row('Phone', user.phone)}
        {row('Location', user.location)}
        {row('Member since', dateTime(user.createdAt))}
        {row('Last login', dateTime(user.lastLoginAt))}
        <div className="mt-6 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setEdit(true)}>Edit profile</button>
          <button className="btn-secondary" onClick={() => setPwd(true)}><KeyRound className="h-4 w-4" />Change password</button>
        </div>
      </div>
      <FormModal open={edit} title="Edit profile" url="/auth/profile" method="put" initial={user} onClose={() => setEdit(false)} onSaved={setUser}
        fields={[{ name: 'fullName', label: 'Full name', required: true, full: true }, { name: 'phone', label: 'Phone' }, { name: 'location', label: 'Location' }]} />
      <FormModal open={pwd} title="Change password" url="/auth/password" method="put" onClose={() => setPwd(false)}
        fields={[
          { name: 'currentPassword', label: 'Current password', type: 'password', required: true, full: true },
          { name: 'newPassword', label: 'New password', type: 'password', required: true, minLength: 8, full: true, help: 'At least 8 characters' },
        ]} />
    </div>
  );
}
