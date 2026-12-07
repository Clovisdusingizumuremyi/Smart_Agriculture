import { useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, Loading, Modal, PageHeader } from '../components/ui';
import { ADVISORY_CATEGORIES, date, enumOptions, label } from '../utils/format';
import { currentLanguage, t } from '../i18n';


/** Article text in the interface language (falls back to English when no translation was written). */
const loc = (a, field) => {
  const lang = currentLanguage();
  const suffix = lang === 'rw' ? 'Rw' : lang === 'fr' ? 'Fr' : '';
  return (suffix && a[field + suffix]) || a[field];
};

const TONE = { PEST_DISEASE: 'red', FERTILIZER: 'green', IRRIGATION: 'blue', SEASONAL_TIPS: 'amber', CROP_MANAGEMENT: 'green', MARKET: 'violet', GENERAL: 'slate' };

/** Agricultural advisory: farmers read guides; administrators publish and manage them. */
export default function Advisory() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ADMIN';
  const articles = useApi('/advisory', { initial: [] });
  const crud = useCrud(articles.reload);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(null);

  const list = articles.data.filter((a) => (!cat || a.category === cat)
    && (!q || `${loc(a, 'title')} ${loc(a, 'summary')} ${a.cropName || ''} ${loc(a, 'content')} ${a.title}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <PageHeader icon={BookOpen} title={isAdmin ? 'Advisory Content' : 'Agricultural Advisory'}
        subtitle={isAdmin ? 'Publish guides, recommendations and seasonal tips for farmers' : 'Crop guides, fertilizer guidance, pest & disease information and seasonal tips'}
        actions={isAdmin && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('New article')}</button>} />
      {!isAdmin && <div className="mb-4"><InfoAlert>{t('This information is general guidance. For pesticide use and serious outbreaks, consult your local agricultural extension office.')}</InfoAlert></div>}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder={t('Search guides...')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search')} /></div>
        <select className="input sm:w-60" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('Category')}><option value="">{t('All topics')}</option>{ADVISORY_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
      </div>
      <ErrorAlert message={articles.error} onRetry={articles.reload} />
      {articles.loading ? <Loading /> : list.length === 0 ? <div className="card"><EmptyState title={t('No articles found')} /></div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <div key={a.id} className="card flex flex-col p-5">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={TONE[a.category]}>{label(a.category)}</Badge>{a.cropName && <Badge tone="slate">{t(a.cropName)}</Badge>}{!a.published && <Badge tone="amber">{t('Draft')}</Badge>}</div>
              <button onClick={() => setOpen(a)} className="mt-3 text-left text-lg font-semibold text-slate-900 hover:text-brand-700">{loc(a, 'title')}</button>
              <p className="mt-1 flex-1 text-sm text-slate-600">{loc(a, 'summary')}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-400">{date(a.createdAt)}</span>
                <div className="flex gap-1">
                  <button className="btn-secondary btn-sm" onClick={() => setOpen(a)}>{t('Read')}</button>
                  {isAdmin && <button className="btn-ghost" title={t('Edit')} onClick={() => crud.setForm({ mode: 'edit', row: a })}><Pencil className="h-4 w-4" /></button>}
                  {isAdmin && <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/advisory/${a.id}`, message: t('Delete "{name}"?', { name: loc(a, 'title') }) })}><Trash2 className="h-4 w-4" /></button>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {open && (
        <Modal open title={loc(open, 'title')} onClose={() => setOpen(null)} size="lg">
          <div className="mb-3 flex flex-wrap gap-2"><Badge tone={TONE[open.category]}>{label(open.category)}</Badge>{open.cropName && <Badge tone="slate">{t(open.cropName)}</Badge>}</div>
          <p className="mb-4 font-medium text-slate-700">{loc(open, 'summary')}</p>
          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{loc(open, 'content')}</div>
          <p className="mt-6 text-xs text-slate-400">{t('Published')}{' '}{date(open.createdAt)}{open.author && ` by ${open.author.fullName}`}</p>
        </Modal>
      )}
      <FormModal open={!!crud.form} size="lg" title={crud.form?.mode === 'edit' ? 'Edit article' : 'New advisory article'}
        url={crud.form?.mode === 'edit' ? `/advisory/${crud.form.row.id}` : '/advisory'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row || { category: 'GENERAL', published: true }} onClose={() => crud.setForm(null)} onSaved={articles.reload}
        fields={[
          { name: 'title', label: 'Title', required: true, full: true },
          { name: 'category', label: 'Topic', type: 'select', required: true, options: enumOptions(ADVISORY_CATEGORIES) },
          { name: 'cropName', label: 'Crop (optional)', placeholder: 'e.g. Maize' },
          { name: 'summary', label: 'Short summary', required: true, full: true },
          { name: 'content', label: 'Content', type: 'textarea', required: true },
          { name: 'titleRw', label: 'Title (Kinyarwanda)', full: true },
          { name: 'summaryRw', label: 'Short summary (Kinyarwanda)', full: true },
          { name: 'contentRw', label: 'Content (Kinyarwanda)', type: 'textarea' },
          { name: 'titleFr', label: 'Title (French)', full: true },
          { name: 'summaryFr', label: 'Short summary (French)', full: true },
          { name: 'contentFr', label: 'Content (French)', type: 'textarea' },
          { name: 'published', label: 'Published (visible to farmers; they are notified)', type: 'checkbox' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
