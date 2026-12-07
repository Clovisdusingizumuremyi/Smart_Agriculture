import { useState } from 'react';
import { Bug, Camera, MessageSquareText, Pencil, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import { useToast } from '../components/Toast';
import DataTable from '../components/DataTable';
import FormModal from '../components/FormModal';
import ProtectedImage from './ProtectedImage';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, Loading, Modal, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { REPORT_STATUS, SEVERITIES, date, dateTime, enumOptions, today } from '../utils/format';
import { t } from '../i18n';

export default function Diseases() {
  const { hasRole } = useAuth();
  const isOfficer = hasRole('ADMIN'); // the administrator's advisory team reviews reports
  const canReport = hasRole('FARMER');
  const reports = useApi('/diseases', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const plantings = useApi('/plantings', { initial: [] });
  const crud = useCrud(reports.reload);
  const [detail, setDetail] = useState(null);

  const formFields = [
    { name: 'type', label: 'Problem type', type: 'select', required: true, options: enumOptions(['DISEASE', 'PEST']) },
    { name: 'severity', label: 'Severity', type: 'select', required: true, options: enumOptions(SEVERITIES) },
    { name: 'fieldId', label: 'Affected field', type: 'select', required: true, options: fields.data.map((f) => ({ value: f.id, label: `${f.farm.name} / ${f.name}` })) },
    { name: 'plantingId', label: 'Affected crop', type: 'select', placeholder: 'Not specific', options: (v) => plantings.data.filter((p) => String(p.field.id) === String(v.fieldId)).map((p) => ({ value: p.id, label: `${t(p.crop.name)}${p.season ? ` (${p.season})` : ''}` })) },
    { name: 'title', label: 'Short title', required: true, full: true, placeholder: 'e.g. Yellow spots on bean leaves' },
    { name: 'symptoms', label: 'Symptoms observed', type: 'textarea', required: true },
    { name: 'observedDate', label: 'Date observed', type: 'date', required: true, max: today() },
    { name: 'affectedAreaPercent', label: 'Affected area (%)', type: 'number', min: 0, max: 100 },
  ];

  const open = reports.data.filter((r) => r.status !== 'RESOLVED');
  return (
    <div>
      <PageHeader icon={Bug} title={t('Pests & Diseases')} subtitle="Report field problems, track treatment and receive guidance from the advisory team"
        actions={canReport && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Report problem')}</button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Open reports" value={open.length} icon={Bug} tone="red" />
        <StatCard label="Awaiting review" value={reports.data.filter((r) => r.status === 'OPEN').length} icon={MessageSquareText} tone="amber" />
        <StatCard label="Under treatment" value={reports.data.filter((r) => r.status === 'TREATING').length} icon={Stethoscope} tone="blue" />
        <StatCard label="Resolved" value={reports.data.filter((r) => r.status === 'RESOLVED').length} icon={Bug} tone="green" />
      </div>
      <ErrorAlert message={reports.error} onRetry={reports.reload} />
      {reports.loading ? <Loading /> : (
        <DataTable rows={reports.data} onRowClick={setDetail} filter={{ label: 'statuses', options: enumOptions(REPORT_STATUS), get: (r) => r.status }}
          columns={[
            { key: 'title', header: 'Report', render: (r) => <div><p className="font-medium text-slate-800">{r.title}</p><p className="text-xs text-slate-500">{r.planting?.crop?.name ? t(r.planting.crop.name) : t('Crop n/a')} · {t('reported by {name}', { name: r.reportedBy.fullName })}</p></div> },
            { key: 'type', header: 'Type', render: (r) => <Badge value={r.type} /> },
            { key: 'severity', header: 'Severity', render: (r) => <Badge value={r.severity} /> },
            { key: 'field', header: 'Field', render: (r) => `${r.field.farm.name} / ${r.field.name}`, search: (r) => `${r.field.farm.name} ${r.field.name}` },
            { key: 'observedDate', header: 'Observed', render: (r) => date(r.observedDate) },
            { key: 'status', header: 'Status', render: (r) => <Badge value={r.status} /> },
            { key: 'img', header: '', render: (r) => (r.imagePath ? <Camera className="h-4 w-4 text-slate-400" /> : null) },
          ]} />
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit report' : 'Report pest / disease'} fields={formFields} size="lg"
        url={crud.form?.mode === 'edit' ? `/diseases/${crud.form.row.id}` : '/diseases'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, fieldId: crud.form.row.field.id, plantingId: crud.form.row.planting?.id ?? '' } : { observedDate: today(), type: 'DISEASE', severity: 'MEDIUM' }}
        onClose={() => crud.setForm(null)} onSaved={(r) => { reports.reload(); setDetail(r); }} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={async () => { await crud.remove(); setDetail(null); }} onClose={() => crud.setConfirm(null)} />
      {detail && !crud.form && <ReportDetail report={detail} isOfficer={isOfficer} canEdit={canReport}
        onClose={() => setDetail(null)} onChanged={(r) => { reports.reload(); if (r) setDetail(r); }}
        onEdit={() => crud.setForm({ mode: 'edit', row: detail })} onDelete={() => crud.setConfirm({ url: `/diseases/${detail.id}`, message: 'Delete this report and its treatments?' })} />}
    </div>
  );
}

function ReportDetail({ report, isOfficer, canEdit, onClose, onChanged, onEdit, onDelete }) {
  const treatments = useApi(`/diseases/${report.id}/treatments`, { initial: [] });
  const [review, setReview] = useState(false);
  const [treat, setTreat] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const upload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setUploading(true);
    try { const { data } = await api.post(`/diseases/${report.id}/image`, fd); toast('Photo uploaded'); onChanged(data); }
    catch (e) { toast(errorMessage(e), 'error'); } finally { setUploading(false); }
  };

  return (
    <Modal open title={report.title} onClose={onClose} size="lg">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-5">
        <div className="space-y-3 md:col-span-2">
          {report.imagePath ? <ProtectedImage name={report.imagePath} className="h-56 w-full rounded-lg" />
            : <div className="flex h-56 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 text-sm text-slate-400">{t('No photo')}</div>}
          {canEdit && (
            <label className="btn-secondary w-full cursor-pointer"><Camera className="h-4 w-4" />{uploading ? 'Uploading...' : report.imagePath ? 'Replace photo' : 'Upload photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files[0])} disabled={uploading} />
            </label>
          )}
        </div>
        <div className="space-y-3 text-sm md:col-span-3">
          <div className="flex flex-wrap gap-2"><Badge value={report.type} /><Badge value={report.severity} /><Badge value={report.status} /></div>
          <p><span className="text-slate-500">{t('Field:')}</span> {report.field.farm.name} / {report.field.name}</p>
          <p><span className="text-slate-500">{t('Crop:')}</span> {report.planting?.crop?.name || '—'} · <span className="text-slate-500">{t('Affected area:')}</span> {report.affectedAreaPercent ?? '—'}%</p>
          <p><span className="text-slate-500">{t('Observed:')}</span> {date(report.observedDate)} · <span className="text-slate-500">{t('Reported by:')}</span> {report.reportedBy.fullName}</p>
          <div className="rounded-lg bg-slate-50 p-3"><p className="mb-1 text-xs font-semibold uppercase text-slate-500">{t('Symptoms')}</p><p className="whitespace-pre-line">{report.symptoms}</p></div>
          {report.officerGuidance ? (
            <InfoAlert tone="green"><p className="mb-1 font-semibold">{t('Advisory guidance ·')}{' '}{report.reviewedBy?.fullName} · {dateTime(report.reviewedAt)}</p><p className="whitespace-pre-line">{report.officerGuidance}</p></InfoAlert>
          ) : <InfoAlert tone="amber">{t('Awaiting review by the advisory team. Meanwhile, see the Advisory page for general guidance.')}</InfoAlert>}
          <div className="flex flex-wrap gap-2">
            {isOfficer && <button className="btn-primary btn-sm" onClick={() => setReview(true)}><MessageSquareText className="h-4 w-4" />{t('Review & guide')}</button>}
            {canEdit && <button className="btn-secondary btn-sm" onClick={() => setTreat(true)}><Stethoscope className="h-4 w-4" />{t('Record treatment')}</button>}
            {canEdit && <button className="btn-ghost" title={t('Edit')} onClick={onEdit}><Pencil className="h-4 w-4" /></button>}
            {canEdit && <button className="btn-ghost text-red-600" title={t('Delete')} onClick={onDelete}><Trash2 className="h-4 w-4" /></button>}
          </div>
        </div>
      </div>
      <h4 className="mb-2 mt-6 font-semibold">{t('Treatment & recovery')}</h4>
      {treatments.data.length === 0 ? <EmptyState title={t('No treatments recorded')} /> : (
        <ul className="divide-y divide-slate-100">{treatments.data.map((tr) => (
          <li key={tr.id} className="py-3 text-sm">
            <div className="flex justify-between gap-2"><p className="font-medium">{tr.description}</p><span className="shrink-0 text-slate-500">{date(tr.treatmentDate)}</span></div>
            <p className="text-xs text-slate-500">{tr.productUsed && `Product: ${tr.productUsed} · `}by {tr.recordedBy?.fullName}</p>
            {tr.recoveryPercent != null && <div className="mt-2 flex items-center gap-2"><ProgressBar value={tr.recoveryPercent} /><span className="text-xs">{tr.recoveryPercent}%</span></div>}
          </li>
        ))}</ul>
      )}
      <FormModal open={review} title={t('Review report')} url={`/diseases/${report.id}/review`} method="put" onClose={() => setReview(false)} onSaved={onChanged}
        initial={{ guidance: report.officerGuidance || '', status: report.status === 'OPEN' ? 'UNDER_REVIEW' : report.status }}
        fields={[
          { name: 'status', label: 'Status', type: 'select', required: true, options: enumOptions(REPORT_STATUS) },
          { name: 'guidance', label: 'Guidance for the farmer', type: 'textarea', required: true },
        ]} />
      <FormModal open={treat} title={t('Record treatment')} url={`/diseases/${report.id}/treatments`} onClose={() => setTreat(false)}
        onSaved={() => { treatments.reload(); api.get(`/diseases/${report.id}`).then((r) => onChanged(r.data)); }}
        initial={{ treatmentDate: today() }}
        fields={[
          { name: 'treatmentDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'productUsed', label: 'Product used' },
          { name: 'description', label: 'Treatment applied', type: 'textarea', required: true },
          { name: 'recoveryPercent', label: 'Estimated recovery (%)', type: 'number', min: 0, max: 100, help: '100% marks the report as resolved' },
        ]} />
    </Modal>
  );
}
