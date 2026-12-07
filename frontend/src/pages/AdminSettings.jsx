import { useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import { ErrorAlert, InfoAlert, Loading, PageHeader, Spinner } from '../components/ui';
import { dateTime } from '../utils/format';
import { t } from '../i18n';

/** Admin: platform settings (commission, Premium price, Free-plan limits). */
export default function AdminSettings() {
  const settings = useApi('/admin/settings', { initial: [] });
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState('');
  const toast = useToast();

  useEffect(() => { setValues(Object.fromEntries(settings.data.map((s) => [s.key, s.value]))); }, [settings.data]);

  const save = async (key) => {
    setSaving(key);
    try { await api.put(`/admin/settings/${encodeURIComponent(key)}`, { value: String(values[key]) }); toast('Setting saved'); settings.reload(); }
    catch (e) { toast(errorMessage(e), 'error'); } finally { setSaving(''); }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader icon={Settings} title={t('Platform Settings')} subtitle="Business rules applied across the platform" />
      <div className="mb-4"><InfoAlert>{t('Changes apply immediately to new orders and new usage. Existing orders keep the commission rate they were placed with. All changes are written to the audit log.')}</InfoAlert></div>
      <ErrorAlert message={settings.error} onRetry={settings.reload} />
      {settings.loading ? <Loading /> : (
        <div className="card divide-y divide-slate-100">
          {settings.data.map((s) => (
            <div key={s.key} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="font-medium text-slate-800">{t(s.description)}</p>
                <p className="text-xs text-slate-400">{s.key}{s.updatedAt && ` · ${t('changed {when} by {who}', { when: dateTime(s.updatedAt), who: s.updatedBy })}`}</p>
              </div>
              <div className="flex items-center gap-2">
                <input type="number" min="0" step="any" className="input w-32" value={values[s.key] ?? ''} onChange={(e) => setValues({ ...values, [s.key]: e.target.value })} aria-label={s.description} />
                <button className="btn-primary btn-sm" disabled={saving === s.key || String(values[s.key]) === s.value} onClick={() => save(s.key)}>
                  {saving === s.key ? <Spinner className="h-4 w-4 text-white" /> : <Save className="h-4 w-4" />}{t('Save')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
