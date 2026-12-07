import { useEffect } from 'react';
import { AlertTriangle, Inbox, Loader2, X } from 'lucide-react';
import { label } from '../utils/format';
import { t, tText } from '../i18n';

/** Translate plain strings (including server messages); leave JSX and numbers untouched. */
export const tx = (v) => (typeof v === 'string' ? tText(v) : v);

export function PageHeader({ title, subtitle, icon: Icon, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {Icon && <div className="rounded-xl bg-brand-100 p-2.5 text-brand-700"><Icon className="h-6 w-6" /></div>}
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{tx(title)}</h1>
          {subtitle && <p className="text-sm text-slate-500">{tx(subtitle)}</p>}
        </div>
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label: title, value, icon: Icon, tone = 'green', hint }) {
  const tones = {
    green: 'bg-brand-50 text-brand-700', blue: 'bg-sky-50 text-sky-700', amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700', violet: 'bg-violet-50 text-violet-700', slate: 'bg-slate-100 text-slate-700',
  };
  return (
    <div className="card flex items-start gap-4 p-4">
      {Icon && <div className={`rounded-lg p-2.5 ${tones[tone]}`}><Icon className="h-5 w-5" /></div>}
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{tx(title)}</p>
        <p className="mt-1 truncate text-xl font-semibold text-slate-900">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{tx(hint)}</p>}
      </div>
    </div>
  );
}

const BADGE = {
  green: 'bg-brand-100 text-brand-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-800',
  blue: 'bg-sky-100 text-sky-800', slate: 'bg-slate-100 text-slate-700', violet: 'bg-violet-100 text-violet-800',
};
const STATUS_TONE = {
  ACTIVE: 'green', DONE: 'green', COMPLETED: 'green', RESOLVED: 'green', ACCEPTED: 'blue', EXCELLENT: 'green', GOOD: 'green',
  PENDING: 'amber', TODO: 'amber', OPEN: 'amber', FAIR: 'amber', MEDIUM: 'amber', UNDER_REVIEW: 'violet', IN_PROGRESS: 'blue', TREATING: 'blue',
  HARVESTED: 'slate', CANCELLED: 'slate', LOW: 'slate', MISSED: 'red', REJECTED: 'red', FAILED: 'red', POOR: 'red', CRITICAL: 'red', HIGH: 'red',
  FERTILIZER: 'green', PESTICIDE: 'violet', DISEASE: 'red', PEST: 'amber',
};

export function Badge({ value, tone, children }) {
  const tone2 = tone || STATUS_TONE[value] || 'slate';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE[tone2]}`}>{tx(children) ?? label(value)}</span>;
}

export function Spinner({ className = '' }) {
  return <Loader2 className={`h-5 w-5 animate-spin text-brand-600 ${className}`} />;
}

export function Loading({ text = 'Loading...' }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500"><Spinner />{tx(text)}</div>;
}

export function ErrorAlert({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
      <AlertTriangle className="h-5 w-5 shrink-0" />
      <span className="flex-1">{tx(message)}</span>
      {onRetry && <button className="font-medium underline" onClick={onRetry}>{t('Retry')}</button>}
    </div>
  );
}

export function InfoAlert({ children, tone = 'blue' }) {
  const tones = { blue: 'border-sky-200 bg-sky-50 text-sky-800', amber: 'border-amber-200 bg-amber-50 text-amber-800', green: 'border-brand-200 bg-brand-50 text-brand-800' };
  return <div className={`rounded-lg border p-3 text-sm ${tones[tone]}`}>{tx(children)}</div>;
}

export function EmptyState({ title = 'Nothing here yet', text, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
      <div className="rounded-full bg-slate-100 p-3"><Inbox className="h-6 w-6 text-slate-400" /></div>
      <p className="mt-3 font-medium text-slate-700">{tx(title)}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{tx(text)}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, title, onClose, children, size = 'md', footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  const widths = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" className={`flex max-h-[92vh] w-full ${widths[size]} flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{tx(title)}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label={t('Close')}><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title = 'Are you sure?', message, confirmText = 'Delete', onConfirm, onClose, busy }) {
  return (
    <Modal open={open} title={title} onClose={onClose} size="sm"
      footer={<>
        <button className="btn-secondary" onClick={onClose} disabled={busy}>{t('Cancel')}</button>
        <button className="btn-danger" onClick={onConfirm} disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}{tx(confirmText)}</button>
      </>}>
      <p className="text-sm text-slate-600">{tx(message)}</p>
    </Modal>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((tb) => (
        <button key={tb.key} onClick={() => onChange(tb.key)} className={`tab whitespace-nowrap ${active === tb.key ? 'tab-active' : ''}`}>{tx(tb.label)}</button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, max = 100, tone }) {
  const pct = Math.max(0, Math.min(100, (Number(value) / max) * 100));
  const color = tone || (pct < 30 ? 'bg-red-500' : pct < 50 ? 'bg-amber-500' : 'bg-brand-500');
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>;
}
