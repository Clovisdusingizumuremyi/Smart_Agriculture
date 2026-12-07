import { useNavigate } from 'react-router-dom';
import { Bell, Bug, CheckCheck, ClipboardList, CloudSun, Droplets, Gauge, Package, ShoppingCart, Trash2, Wheat, Info } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import { usePath } from '../utils/paths';
import { EmptyState, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { dateTime } from '../utils/format';
import { t, tText } from '../i18n';

const ICONS = { IRRIGATION: Droplets, WEATHER: CloudSun, STOCK: Package, DISEASE: Bug, HARVEST: Wheat, TASK: ClipboardList, ORDER: ShoppingCart, SENSOR: Gauge, SYSTEM: Info };

export default function Notifications() {
  const list = useApi('/notifications', { initial: [] });
  const toast = useToast();
  const navigate = useNavigate();
  const p = usePath();

  const act = async (fn) => { try { await fn(); list.reload(); } catch (e) { toast(errorMessage(e), 'error'); } };
  const openN = async (n) => {
    if (!n.read) await api.patch(`/notifications/${n.id}/read`).catch(() => {});
    if (n.link) navigate(p(n.link)); else list.reload();
  };

  return (
    <div className="max-w-3xl">
      <PageHeader icon={Bell} title={t('Notifications')} subtitle="Reminders, alerts and updates"
        actions={list.data.some((n) => !n.read) && <button className="btn-secondary" onClick={() => act(() => api.patch('/notifications/read-all'))}><CheckCheck className="h-4 w-4" />{t('Mark all read')}</button>} />
      <ErrorAlert message={list.error} onRetry={list.reload} />
      {list.loading ? <Loading /> : list.data.length === 0 ? <div className="card"><EmptyState title={t("You're all caught up")} /></div> : (
        <div className="card divide-y divide-slate-100">
          {list.data.map((n) => {
            const I = ICONS[n.type] || Info;
            return (
              <div key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? '' : 'bg-brand-50/50'}`}>
                <div className={`rounded-lg p-2 ${n.read ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700'}`}><I className="h-5 w-5" /></div>
                <button className="min-w-0 flex-1 text-left" onClick={() => openN(n)}>
                  <p className={`text-sm ${n.read ? 'text-slate-700' : 'font-semibold text-slate-900'}`}>{tText(n.title)}</p>
                  <p className="text-sm text-slate-600">{tText(n.message)}</p>
                  <p className="mt-1 text-xs text-slate-400">{dateTime(n.createdAt)}</p>
                </button>
                <button className="btn-ghost text-slate-400" title={t('Delete')} onClick={() => act(() => api.delete(`/notifications/${n.id}`))}><Trash2 className="h-4 w-4" /></button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
