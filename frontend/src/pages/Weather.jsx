import { useEffect, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, Droplets, Lightbulb, Snowflake, Sun, Thermometer, Wind } from 'lucide-react';
import { useApi } from '../utils/useApi';
import { EmptyState, ErrorAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { dateTime, num } from '../utils/format';
import { t, tText } from '../i18n';

function WeatherIcon({ code, className = 'h-6 w-6' }) {
  const c = code ?? -1;
  const I = c === 0 ? Sun : c <= 2 ? CloudSun : c === 3 ? Cloud : c <= 48 ? CloudFog : c <= 57 ? CloudDrizzle : c <= 67 || (c >= 80 && c <= 82) ? CloudRain : c <= 77 ? Snowflake : c >= 95 ? CloudLightning : Cloud;
  return <I className={className} />;
}

export default function Weather() {
  const farms = useApi('/farms', { initial: [] });
  const [farmId, setFarmId] = useState('');
  useEffect(() => { if (!farmId && farms.data.length) setFarmId(String(farms.data[0].id)); }, [farms.data, farmId]);
  const weather = useApi(farmId ? `/weather/farm/${farmId}` : null);
  const w = weather.data;

  return (
    <div>
      <PageHeader icon={CloudSun} title={t('Weather')} subtitle="Current conditions and 7-day forecast for each farm (source: Open-Meteo)"
        actions={<select className="input w-64" value={farmId} onChange={(e) => setFarmId(e.target.value)} aria-label={t('Farm')}>{farms.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>} />
      {farms.loading ? <Loading /> : farms.data.length === 0 ? <div className="card"><EmptyState title={t('No farms')} text="Register a farm with coordinates to see its weather." /></div> : (
        <>
          <ErrorAlert message={weather.error} onRetry={weather.reload} />
          {weather.loading ? <Loading text="Fetching weather..." /> : w && (
            <div className="space-y-6">
              <div className="card overflow-hidden">
                <div className="flex flex-col gap-6 bg-gradient-to-r from-sky-600 to-brand-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-white/80">{w.farmName} · {w.location}</p>
                    <div className="mt-2 flex items-center gap-4"><WeatherIcon code={w.current.weatherCode} className="h-14 w-14" /><span className="text-5xl font-semibold">{num(w.current.temperature)}°C</span></div>
                    <p className="mt-1 text-lg">{tText(w.current.description)}</p>
                  </div>
                  <p className="text-xs text-white/70">{t('Updated')}{' '}{dateTime(w.current.time)}<br />{t('Data:')}{' '}{w.source}</p>
                </div>
                <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
                  <StatCard label="Humidity" value={`${num(w.current.humidity, 0)}%`} icon={Droplets} tone="blue" />
                  <StatCard label="Rainfall now" value={`${num(w.current.precipitation)} mm`} icon={CloudRain} tone="blue" />
                  <StatCard label="Wind" value={`${num(w.current.windSpeed)} km/h`} icon={Wind} tone="slate" />
                  <StatCard label="Rain next 7 days" value={`${num(w.forecast.reduce((s, d) => s + (d.precipitationSum || 0), 0))} mm`} icon={Thermometer} tone="amber" />
                </div>
              </div>
              <div className="card p-5">
                <h3 className="mb-3 flex items-center gap-2 font-semibold"><Lightbulb className="h-5 w-5 text-amber-500" />{t('Farming advice')}</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{w.advice.map((a) => <li key={a}>{tText(a)}</li>)}</ul>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {w.forecast.map((d) => (
                  <div key={d.date} className="card p-4 text-center">
                    <p className="text-sm font-medium text-slate-700">{new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</p>
                    <WeatherIcon code={d.weatherCode} className="mx-auto my-2 h-8 w-8 text-sky-600" />
                    <p className="text-xs text-slate-500">{tText(d.description)}</p>
                    <p className="mt-2 text-sm"><span className="font-semibold">{num(d.tempMax, 0)}°</span> <span className="text-slate-400">{num(d.tempMin, 0)}°</span></p>
                    <p className="mt-1 text-xs text-sky-700">{num(d.precipitationSum)} mm · {d.precipitationProbability ?? '—'}%</p>
                  </div>
                ))}
              </div>
              {w.history?.length > 0 && (
                <div className="card p-5">
                  <h3 className="mb-3 font-semibold">{t('Recorded weather history')}</h3>
                  <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead><tr><th className="th">{t('Time')}</th><th className="th">{t('Temp')}</th><th className="th">{t('Humidity')}</th><th className="th">{t('Rain')}</th><th className="th">{t('Conditions')}</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">{w.history.map((h) => <tr key={h.id}><td className="td">{dateTime(h.recordedAt)}</td><td className="td">{num(h.temperatureC)}°C</td><td className="td">{num(h.humidity, 0)}%</td><td className="td">{num(h.precipitationMm)} mm</td><td className="td">{tText(h.summary)}</td></tr>)}</tbody></table></div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
