import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Settings2, UserCircle } from 'lucide-react';
import { EmailIcon, WhatsAppIcon } from '../components/ProductMedia';
import { useAuth } from '../context/AuthContext';
import FormModal from '../components/FormModal';
import { Badge, PageHeader } from '../components/ui';
import { dateTime, label } from '../utils/format';
import { t } from '../i18n';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [edit, setEdit] = useState(false);
  const [pwd, setPwd] = useState(false);
  const [contact, setContact] = useState(false);
  const row = (k, v) => <div className="flex justify-between border-b border-slate-100 py-3 text-sm"><span className="text-slate-500">{t(k)}</span><span className="font-medium text-slate-800">{v || '—'}</span></div>;

  return (
    <div className="max-w-2xl">
      <PageHeader icon={UserCircle} title={t('My Profile')} subtitle="Your account details and security" />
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
          <button className="btn-primary" onClick={() => setEdit(true)}>{t('Edit profile')}</button>
          <button className="btn-secondary" onClick={() => setPwd(true)}><KeyRound className="h-4 w-4" />{t('Change password')}</button>
        </div>
      </div>
      {user.role === 'FARMER' && (
        <div className="card mt-6 p-6" id="contact">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div><h2 className="font-semibold text-slate-900">{t('Marketplace contact settings')}</h2><p className="text-sm text-slate-500">{t('How buyers can reach you from your published products.')}</p></div>
            <button className="btn-secondary btn-sm" onClick={() => setContact(true)}><Settings2 className="h-4 w-4" />{t('Edit')}</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-700"><WhatsAppIcon className="h-4 w-4 text-[#25D366]" />{t('WhatsApp')}</p>
              <p className="mt-1 text-sm">{user.whatsappNumber || user.phone || '—'} {!user.whatsappNumber && <span className="text-xs text-slate-400">{t('(account phone)')}</span>}</p>
              <p className={`mt-1 flex items-center gap-1 text-xs ${user.showWhatsapp ? 'text-brand-700' : 'text-slate-400'}`}>{user.showWhatsapp ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}{t(user.showWhatsapp ? 'Visible to buyers' : 'Hidden from buyers')}</p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-slate-700"><EmailIcon className="h-4 w-4 text-sky-600" />{t('Email')}</p>
              <p className="mt-1 text-sm">{user.contactEmail || user.email} {!user.contactEmail && <span className="text-xs text-slate-400">{t('(login e-mail)')}</span>}</p>
              <p className={`mt-1 flex items-center gap-1 text-xs ${user.showEmail ? 'text-brand-700' : 'text-slate-400'}`}>{user.showEmail ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}{t(user.showEmail ? 'Visible to buyers' : 'Hidden from buyers')}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">{t('Your contact details are only shown on')}{' '}<b>{t('published')}</b> {t('products. Your password and account details are never shown.')}</p>
        </div>
      )}
      <FormModal open={contact} title={t('Marketplace contact settings')} url="/auth/profile" method="put" onClose={() => setContact(false)} onSaved={setUser}
        initial={{ whatsappNumber: user.whatsappNumber || '', contactEmail: user.contactEmail || '', showWhatsapp: user.showWhatsapp, showEmail: user.showEmail }}
        transform={(v) => ({ fullName: user.fullName, phone: user.phone, location: user.location, whatsappNumber: v.whatsappNumber || '', contactEmail: v.contactEmail || '', showWhatsapp: !!v.showWhatsapp, showEmail: !!v.showEmail })}
        fields={[
          { name: 'whatsappNumber', label: 'WhatsApp phone number', placeholder: user.phone || '07XXXXXXXX', help: 'Leave empty to use your account phone. Local numbers (07...) are converted to +250 automatically.' },
          { name: 'contactEmail', label: 'Contact e-mail', type: 'email', placeholder: user.email, help: 'Leave empty to use your login e-mail.' },
          { name: 'showWhatsapp', label: 'Show my WhatsApp number to buyers', type: 'checkbox' },
          { name: 'showEmail', label: 'Show my e-mail to buyers', type: 'checkbox' },
        ]} />
      <FormModal open={edit} title={t('Edit profile')} url="/auth/profile" method="put" initial={user} onClose={() => setEdit(false)} onSaved={setUser}
        fields={[{ name: 'fullName', label: 'Full name', required: true, full: true }, { name: 'phone', label: 'Phone' }, { name: 'location', label: 'Location' }]} />
      <FormModal open={pwd} title={t('Change password')} url="/auth/password" method="put" onClose={() => setPwd(false)}
        fields={[
          { name: 'currentPassword', label: 'Current password', type: 'password', required: true, full: true },
          { name: 'newPassword', label: 'New password', type: 'password', required: true, minLength: 8, full: true, help: 'At least 8 characters' },
        ]} />
    </div>
  );
}
