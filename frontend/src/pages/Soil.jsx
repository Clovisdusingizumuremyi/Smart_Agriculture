import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { Cpu, Gauge, KeyRound, Pencil, Plus, RefreshCw, Trash2, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { errorMessage } from '../api/client';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import { useToast } from '../components/Toast';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, Loading, Modal, PageHeader, ProgressBar } from '../components/ui';
import { dateTime, num } from '../utils/format';
import { t } from '../i18n';

export default function Soil() {
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'FARMER');
  const sensors = useApi('/sensors', { initial: [] });
  const fields = useApi('/fields', { initial: [] });
  const [selected, setSelected] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loadingR, setLoadingR] = useState(false);
  const [busy, setBusy] = useState(false);
  const [keyFor, setKeyFor] = useState(null);
  const crud = useCrud(sensors.reload);
  const toast = useToast();

  useEffect(() => { if (!selected && sensors.data.length) setSelected(sensors.data[0]); }, [sensors.data, selected]);

  const loadReadings = async (s) => {
    if (!s) return;
    setLoadingR(true);
    try { setReadings((await api.get(`/sensors/${s.id}/readings`)).data); } catch (e) { toast(errorMessage(e), 'error'); } finally { setLoadingR(false); }
  };
  useEffect(() => { loadReadings(selected); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [selected?.id]);

  const simulate = async (count) => {
    setBusy(true);
    try {
      await api.post(`/sensors/${selected.id}/simulate?count=${count}`);
      toast(`${count} simulated reading${count > 1 ? 's' : ''} generated`);
      await sensors.reload();
      await loadReadings(selected);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  const chartData = readings.map((r) => ({ time: new Date(r.recordedAt).toLocaleString('en-GB', { day: '2-digit', hour: '2-digit', minute: '2-digit' }), moisture: r.moisturePercent, temperature: r.temperatureC }));
  const current = sensors.data.find((s) => s.id === selected?.id) || selected;
  const threshold = current?.field.moistureThreshold ?? 30;

  return (
    <div>
      <PageHeader icon={Gauge} title={t('Soil Monitoring')} subtitle="IoT soil-moisture sensors (ESP32) with threshold-based irrigation alerts"
        actions={canManage && <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Register sensor')}</button>} />
      <div className="mb-6"><InfoAlert>{t('Readings come from real ESP32 devices posting to')}{' '}<code className="rounded bg-white px-1">{t('/api/iot/readings')}</code>, {t('or from')} <b>{t('simulated mode')}</b> {t('(marked “Simulated”) for demonstrations without hardware.')}</InfoAlert></div>
      <ErrorAlert message={sensors.error} onRetry={sensors.reload} />
      {sensors.loading ? <Loading /> : sensors.data.length === 0 ? (
        <div className="card"><EmptyState title={t('No sensors registered')} text="Register a sensor for a field, then connect an ESP32 or use simulated readings." /></div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-3">
            {sensors.data.map((s) => {
              const low = s.lastMoisture != null && s.lastMoisture < s.field.moistureThreshold;
              return (
                <button key={s.id} onClick={() => setSelected(s)} className={`card w-full p-4 text-left transition hover:border-brand-400 ${selected?.id === s.id ? 'ring-2 ring-brand-500' : ''}`}>
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-2 font-medium text-slate-800"><Cpu className="h-4 w-4 text-slate-400" />{s.name}</p>
                    {s.active ? <Badge tone={low ? 'red' : 'green'}>{t(low ? 'Low moisture' : 'OK')}</Badge> : <Badge tone="slate">{t('Inactive')}</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{s.field.farm.name} / {s.field.name} · {s.deviceId}</p>
                  <div className="mt-3 flex items-end justify-between"><span className={`text-2xl font-semibold ${low ? 'text-red-600' : 'text-slate-900'}`}>{s.lastMoisture != null ? `${num(s.lastMoisture)}%` : '—'}</span><span className="text-xs text-slate-400">{t('threshold')}{' '}{s.field.moistureThreshold}%</span></div>
                  <div className="mt-2"><ProgressBar value={s.lastMoisture ?? 0} /></div>
                  <p className="mt-2 text-xs text-slate-400">{t('Last reading:')}{' '}{dateTime(s.lastReadingAt)}</p>
                </button>
              );
            })}
          </div>
          <div className="card p-5 xl:col-span-2">
            {current && (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div><h3 className="font-semibold">{current.name}</h3><p className="text-xs text-slate-500">{t('Last')}{' '}{readings.length} readings</p></div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost" onClick={() => loadReadings(current)} title={t('Refresh')}><RefreshCw className="h-4 w-4" /></button>
                    {canManage && <>
                      <button className="btn-secondary btn-sm" disabled={busy} onClick={() => simulate(1)}><Zap className="h-4 w-4" />{t('Simulate reading')}</button>
                      <button className="btn-secondary btn-sm" disabled={busy} onClick={() => simulate(12)}>{t('Simulate 12')}</button>
                      <button className="btn-ghost" title={t('Device configuration')} onClick={() => setKeyFor(current)}><KeyRound className="h-4 w-4" /></button>
                      <button className="btn-ghost" title={t('Edit')} onClick={() => crud.setForm({ mode: 'edit', row: current })}><Pencil className="h-4 w-4" /></button>
                      <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/sensors/${current.id}`, message: `Delete sensor "${current.name}" and all its readings?` })}><Trash2 className="h-4 w-4" /></button>
                    </>}
                  </div>
                </div>
                {loadingR ? <Loading /> : chartData.length === 0 ? <EmptyState title={t('No readings yet')} /> : (
                  <ResponsiveContainer width="100%" height={340}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="time" tick={{ fontSize: 11 }} minTickGap={30} />
                      <YAxis yAxisId="m" domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                      <YAxis yAxisId="t" orientation="right" tick={{ fontSize: 12 }} unit="°C" />
                      <Tooltip /><Legend />
                      <ReferenceLine yAxisId="m" y={threshold} stroke="#ef4444" strokeDasharray="5 5" label={{ value: `Threshold ${threshold}%`, fill: '#ef4444', fontSize: 11, position: 'insideTopRight' }} />
                      <Line yAxisId="m" type="monotone" dataKey="moisture" name={t('Soil moisture (%)')} stroke="#16a34a" strokeWidth={2} dot={false} />
                      <Line yAxisId="t" type="monotone" dataKey="temperature" name={t('Temperature (°C)')} stroke="#f59e0b" strokeWidth={1.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
                {readings.some((r) => r.simulated) && <p className="mt-2 text-xs text-amber-600">{t('Includes simulated readings (no physical device).')}</p>}
              </>
            )}
          </div>
        </div>
      )}
      <FormModal open={!!crud.form} title={crud.form?.mode === 'edit' ? 'Edit sensor' : 'Register sensor'}
        url={crud.form?.mode === 'edit' ? `/sensors/${crud.form.row.id}` : '/sensors'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, fieldId: crud.form.row.field.id } : { active: true }}
        onClose={() => crud.setForm(null)} onSaved={(s) => { sensors.reload(); setSelected(s); if (crud.form?.mode === 'create') setKeyFor(s); }}
        fields={[
          { name: 'fieldId', label: 'Field', type: 'select', required: true, full: true, options: fields.data.map((f) => ({ value: f.id, label: `${f.farm.name} / ${f.name}` })) },
          { name: 'name', label: 'Sensor name', required: true, placeholder: 'e.g. North Block Probe' },
          { name: 'deviceId', label: 'Device ID', required: true, placeholder: 'e.g. ESP32-GV-003', help: 'Same ID must be configured in the ESP32 firmware' },
          { name: 'active', label: 'Active', type: 'checkbox' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={async () => { await crud.remove(); setSelected(null); }} onClose={() => crud.setConfirm(null)} />
      {keyFor && <DeviceConfig sensor={keyFor} onClose={() => setKeyFor(null)} onRegenerated={sensors.reload} />}
    </div>
  );
}

function DeviceConfig({ sensor, onClose, onRegenerated }) {
  const [s, setS] = useState(sensor);
  const toast = useToast();
  const regenerate = async () => {
    try { const { data } = await api.post(`/sensors/${s.id}/regenerate-key`); setS(data); onRegenerated(); toast('New API key generated - update the device firmware'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };
  const host = window.location.hostname;
  return (
    <Modal open title={t('Device configuration')} onClose={onClose}>
      <p className="mb-3 text-sm text-slate-600">{t('Copy these values into')}{' '}<code>{t('iot/esp32_soil_sensor/esp32_soil_sensor.ino')}</code>. Keep the API key secret.</p>
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-brand-100">{`const char* SERVER_URL = "http://${host}:8080/api/iot/readings";
const char* DEVICE_ID  = "${s.deviceId}";
const char* API_KEY    = "${s.apiKey}";`}</pre>
      <div className="mt-4 flex justify-between">
        <button className="btn-secondary" onClick={regenerate}><KeyRound className="h-4 w-4" />{t('Regenerate key')}</button>
        <button className="btn-primary" onClick={onClose}>{t('Done')}</button>
      </div>
    </Modal>
  );
}
