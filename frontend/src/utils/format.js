import { currentLocale, t } from '../i18n';

export const money = (v) =>
  v == null ? '—' : `RWF ${Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

export const num = (v, digits = 1) =>
  v == null || v === '' ? '—' : Number(v).toLocaleString('en-US', { maximumFractionDigits: digits });

export const date = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d) ? v : safeDate(d, { day: '2-digit', month: 'short', year: 'numeric' });
};

export const dateTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d) ? v : safeDate(d, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** Date formatting in the interface language (falls back to English if the browser lacks the locale). */
function safeDate(d, opts) {
  try { return d.toLocaleString(currentLocale(), opts); } catch { return d.toLocaleString('en-GB', opts); }
}

/** UNDER_REVIEW -> Under Review (translated) */
export const label = (v) =>
  v == null ? '—' : t(String(v).toLowerCase().split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));

export const today = () => new Date().toISOString().slice(0, 10);

export const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export const ROLES = ['ADMIN', 'FARMER', 'BUYER'];
export const ORDER_STATUS = ['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED'];
export const PAYMENT_METHODS = ['MOBILE_MONEY', 'CARD', 'CASH_ON_DELIVERY'];
export const ADVISORY_CATEGORIES = ['CROP_MANAGEMENT', 'FERTILIZER', 'PEST_DISEASE', 'IRRIGATION', 'SEASONAL_TIPS', 'MARKET', 'GENERAL'];

export const enumOptions = (values) => values.map((v) => ({ value: v, label: label(v) }));

export const GROWTH_STAGES = ['GERMINATION', 'SEEDLING', 'VEGETATIVE', 'FLOWERING', 'FRUITING', 'MATURITY', 'HARVESTED'];
export const CONDITIONS = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'CRITICAL'];
export const PLANTING_STATUS = ['ACTIVE', 'HARVESTED', 'FAILED'];
export const SCHEDULE_STATUS = ['PENDING', 'DONE', 'MISSED', 'CANCELLED'];
export const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const REPORT_STATUS = ['OPEN', 'UNDER_REVIEW', 'TREATING', 'RESOLVED'];
export const EXPENSE_CATEGORIES = ['SEEDS', 'FERTILIZER', 'PESTICIDE', 'LABOR', 'IRRIGATION', 'TRANSPORT', 'EQUIPMENT', 'OTHER'];
export const TASK_STATUS = ['TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED'];
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];

export const CHART_COLORS = ['#16a34a', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#ec4899', '#64748b'];
