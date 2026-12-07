import { useState } from 'react';
import { Eye, EyeOff, Store } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import DataTable from '../components/DataTable';
import { Badge, ConfirmDialog, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { dateTime, money, num } from '../utils/format';
import { t } from '../i18n';

/** Admin: marketplace product moderation (hide / re-list listings). */
export default function AdminProducts() {
  const products = useApi('/products', { initial: [] });
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const toggle = async () => {
    setBusy(true);
    try {
      await api.patch(`/products/${confirm.id}/active?value=${!confirm.active}`);
      toast(confirm.active ? 'Listing hidden from the marketplace' : 'Listing visible again');
      setConfirm(null);
      products.reload();
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  const d = products.data;
  return (
    <div>
      <PageHeader icon={Store} title={t('Marketplace Products')} subtitle="Monitor and moderate product listings" />
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Listed" value={d.filter((p) => p.active).length} icon={Store} />
        <StatCard label="Hidden" value={d.filter((p) => !p.active).length} tone="slate" />
        <StatCard label="Listed stock value" value={money(d.filter((p) => p.active).reduce((s, p) => s + p.quantityAvailable * p.pricePerUnit, 0))} tone="amber" />
      </div>
      <ErrorAlert message={products.error} onRetry={products.reload} />
      {products.loading ? <Loading /> : (
        <DataTable rows={d} filter={{ label: 'statuses', options: [{ value: 'true', label: 'Listed' }, { value: 'false', label: 'Hidden' }], get: (p) => p.active }}
          columns={[
            { key: 'name', header: 'Product', render: (p) => <div><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.category ? t(p.category) : '—'}</p></div> },
            { key: 'farmer', header: 'Farmer', render: (p) => p.farmer.fullName, search: (p) => p.farmer.fullName },
            { key: 'location', header: 'Location' },
            { key: 'quantityAvailable', header: 'Available', render: (p) => `${num(p.quantityAvailable)} ${t(p.unit)}` },
            { key: 'pricePerUnit', header: 'Price', render: (p) => `${money(p.pricePerUnit)} / ${t(p.unit)}` },
            { key: 'createdAt', header: 'Listed on', render: (p) => dateTime(p.createdAt) },
            { key: 'active', header: 'Status', render: (p) => <Badge tone={p.active ? 'green' : 'slate'}>{t(p.active ? 'Listed' : 'Hidden')}</Badge> },
            { key: 'a', header: '', render: (p) => (
              <button className={`btn-sm btn ${p.active ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setConfirm(p)}>
                {p.active ? <><EyeOff className="h-4 w-4" />{t('Hide')}</> : <><Eye className="h-4 w-4" />{t('Re-list')}</>}
              </button>) },
          ]} />
      )}
      <ConfirmDialog open={!!confirm} title={confirm?.active ? 'Hide listing?' : 'Re-list product?'} confirmText={confirm?.active ? 'Hide' : 'Re-list'} busy={busy}
        message={confirm?.active ? `"${confirm?.name}" will no longer be visible to buyers. The farmer will be notified.` : `"${confirm?.name}" will be visible on the marketplace again.`}
        onConfirm={toggle} onClose={() => setConfirm(null)} />
    </div>
  );
}
