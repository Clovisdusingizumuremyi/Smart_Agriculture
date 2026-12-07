import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { ErrorAlert, InfoAlert, Spinner } from '../components/ui';
import AuthShell from './AuthShell';
import { homeFor } from '../utils/paths';
import { t } from '../i18n';

const DEMO = [
  ['Admin', 'admin@smartagri.rw'], ['Farmer (Premium)', 'farmer@smartagri.rw'], ['Farmer (Free)', 'farmer2@smartagri.rw'], ['Buyer', 'buyer@smartagri.rw'],
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const [remember, setRemember] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Enter your email (or phone) and password'); return; }
    setBusy(true);
    setError('');
    try {
      const u = await login(email.trim(), password, remember);
      // go back to the page the user tried to open, if it belongs to their role; otherwise to their dashboard
      const from = location.state?.from;
      navigate(from && from.startsWith(`/${u.role.toLowerCase()}/`) ? from : homeFor(u.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('Welcome back')} subtitle="Sign in to your SmartAgri account">
      {params.get('expired') && <div className="mb-4"><InfoAlert tone="amber">{t('Your session expired. Please sign in again.')}</InfoAlert></div>}
      <ErrorAlert message={error} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">{t('Email or phone number')}</label>
          <input id="email" type="text" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('you@example.com or 07XXXXXXXX')} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="password">{t('Password')}</label>
            <Link to="/forgot-password" className="mb-1 text-xs font-medium text-brand-700 hover:underline">{t('Forgot password?')}</Link>
          </div>
          <div className="relative">
            <input id="password" type={show ? 'text' : 'password'} className="input pr-10" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400" onClick={() => setShow(!show)} aria-label={t('Toggle password visibility')}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          {t('Remember me')} <span className="text-xs text-slate-400">{t('(stay signed in for 30 days on this device)')}</span>
        </label>
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}{t('Login')}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">{t('Don\'t have an account?')}{' '}<Link to="/register" className="font-medium text-brand-700 hover:underline">{t('Create an account')}</Link></p>
      <p className="mt-2 text-center text-sm"><Link to="/" className="text-slate-500 hover:text-slate-700">{t('← Back to home')}</Link></p>

      <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('Demo accounts (fictional data) · password Password@123')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO.map(([r, e]) => (
            <button key={e} type="button" className="btn-secondary btn-sm" onClick={() => { setEmail(e); setPassword('Password@123'); }}>{t(r)}</button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
