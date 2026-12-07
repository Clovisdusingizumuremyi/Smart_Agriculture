import { Link } from 'react-router-dom';
import { Leaf, Droplets, Sprout, BarChart3 } from 'lucide-react';
import { t } from '../i18n';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';

/** Split-screen layout shared by login, registration and password reset. */
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-emerald-600 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2">
          <div className="rounded-lg bg-white/15 p-2"><Leaf className="h-6 w-6" /></div>
          <span className="text-xl font-semibold">Smart Agriculture</span>
        </Link>
        <div>
          <h2 className="text-4xl font-semibold leading-tight">{t('Manage every field,')}<br />{t('from planting to market.')}</h2>
          <p className="mt-4 max-w-md text-brand-50/90">{t('An integrated platform for crop monitoring, smart irrigation, disease reporting, harvest tracking and farm finances.')}</p>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-4 text-sm">
            {[[Sprout, 'Crop tracking'], [Droplets, 'Smart irrigation'], [BarChart3, 'Analytics']].map(([I, txt]) => (
              <div key={txt} className="rounded-xl bg-white/10 p-4"><I className="mb-2 h-5 w-5" />{t(txt)}</div>
            ))}
          </div>
        </div>
        <p className="text-xs text-brand-50/70">{t('Final-year Software Engineering Project')} · {t('Smart Agriculture Management and Monitoring System')}</p>
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 right-12 h-96 w-96 rounded-full bg-white/5" />
      </div>
      <div className="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="rounded-lg bg-brand-600 p-1.5"><Leaf className="h-5 w-5 text-white" /></div>
            <span className="text-lg font-semibold">Smart Agriculture</span>
          </Link>
          <div className="mb-4 flex justify-end"><LanguageSwitcher /></div>
          <h1 className="text-2xl font-semibold text-slate-900">{t(title)}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{t(subtitle)}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
