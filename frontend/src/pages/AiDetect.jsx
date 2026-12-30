import { useState } from 'react';
import { AlertTriangle, ImagePlus, ScanSearch, Sparkles } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import ProtectedImage from './ProtectedImage';
import { Badge, EmptyState, ErrorAlert, InfoAlert, PageHeader, ProgressBar, Spinner } from '../components/ui';
import { dateTime } from '../utils/format';
import { t, tText } from '../i18n';

const pct = (c) => (c == null ? null : Math.round(c * 100));

export default function AiDetect() {
  const status = useApi('/ai/status');
  const history = useApi('/ai/predictions', { initial: [] });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = (f) => {
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { setError('Please choose a JPEG, PNG or WEBP image'); return; }
    if (f.size > 5 * 1024 * 1024) { setError('Image must be smaller than 5 MB'); return; }
    setError(''); setResult(null); setFile(f); setPreview(URL.createObjectURL(f));
  };

  const analyse = async () => {
    const fd = new FormData();
    fd.append('file', file);
    setBusy(true); setError('');
    try { const { data } = await api.post('/ai/predict', fd, { timeout: 150000 }); /* the free AI server may need ~1 min to wake up */ setResult(data); history.reload(); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader icon={ScanSearch} title={t('AI Disease Detection')} subtitle="Upload a photo of a crop leaf to get an AI-assisted indication of possible diseases" />
      <div className="mb-6"><InfoAlert tone="amber"><b>{t('Assistance tool only.')}</b> {t('Predictions are not a confirmed diagnosis and do not prescribe pesticides. Always report suspected problems to an agricultural officer.')}</InfoAlert></div>
      {status.data && !status.data.available && <ErrorAlert message="The AI service is offline. Start it with: cd ai-service && python -m uvicorn main:app --port 8000" />}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <label className="flex h-72 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-brand-400"
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }}>
            {preview ? <img src={preview} alt="Selected leaf" className="h-full w-full object-contain" /> : (
              <><ImagePlus className="h-10 w-10 text-slate-400" /><p className="mt-2 text-sm font-medium text-slate-600">{t('Click or drop a leaf photo')}</p><p className="text-xs text-slate-400">{t('JPEG, PNG or WEBP · max 5 MB · single leaf, good light')}</p></>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => choose(e.target.files[0])} />
          </label>
          <div className="mt-4"><ErrorAlert message={error} /></div>
          <button className="btn-primary w-full" disabled={!file || busy} onClick={analyse}>{busy ? <Spinner className="h-4 w-4 text-white" /> : <Sparkles className="h-4 w-4" />}{t('Analyse image')}</button>
          {busy && <p className="mt-2 text-center text-xs text-slate-500">{t('The first analysis can take up to a minute while the AI service starts.')}</p>}
        </div>
        <div className="card p-5">
          <h3 className="mb-4 font-semibold">{t('Result')}</h3>
          {!result ? <EmptyState title={t('No analysis yet')} text="Upload a photo and click Analyse." /> : <PredictionView p={result} />}
        </div>
      </div>
      <h3 className="mb-3 mt-8 font-semibold">{t('Prediction history')}</h3>
      {history.data.length === 0 ? <div className="card"><EmptyState title={t('No predictions yet')} /></div> : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {history.data.map((p) => (
            <div key={p.id} className="card overflow-hidden">
              <ProtectedImage name={p.imagePath} className="h-36 w-full" />
              <div className="space-y-1 p-3 text-sm">
                <p className="font-medium">{tText(p.predictedClass)}</p>
                <p className="text-xs text-slate-500">{pct(p.confidence) != null && `${pct(p.confidence)}% · `}{dateTime(p.createdAt)}</p>
                {p.simulated && <Badge tone="amber">{t('Simulated')}</Badge>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PredictionView({ p }) {
  const healthy = /healthy/i.test(p.predictedClass);
  return (
    <div className="space-y-4">
      {p.simulated && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />{t('SIMULATED result: the AI service is running without a trained model (demo mode). See ai-service/README.md to install a real model.')}
        </div>
      )}
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">{t('Predicted class')}</p>
        <p className={`text-2xl font-semibold ${healthy ? 'text-brand-700' : 'text-red-700'}`}>{tText(p.predictedClass)}</p>
        <p className="text-xs text-slate-500">{t('Model:')}{' '}{p.modelName}</p>
      </div>
      {p.confidence != null && (
        <div>
          <div className="mb-1 flex justify-between text-sm"><span>{t('Confidence')}</span><span className="font-semibold">{pct(p.confidence)}%</span></div>
          <ProgressBar value={pct(p.confidence)} tone={pct(p.confidence) > 70 ? 'bg-brand-500' : 'bg-amber-500'} />
        </div>
      )}
      <div className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{tText(p.guidance)}</div>
    </div>
  );
}
