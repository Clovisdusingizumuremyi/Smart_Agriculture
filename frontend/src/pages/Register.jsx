import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ShoppingBasket, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage, fieldErrors } from '../api/client';
import { ErrorAlert, InfoAlert, Spinner } from '../components/ui';
import { homeFor } from '../utils/paths';
import AuthShell from './AuthShell';
import { currentLanguage, t, tText } from '../i18n';

const ROLE_INFO = {
  FARMER: { icon: Sprout, title: 'Farmer', text: 'Manage farms, crops and sell produce', name: 'Full name' },
  BUYER: { icon: ShoppingBasket, title: 'Buyer', text: 'Buy produce directly from farmers', name: 'Full name or business name' },
};

/** Public registration: only FARMER and BUYER accounts can be created here (enforced by the backend too). */
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState({ fullName: '', email: '', phone: '', location: '', password: '', confirm: '', role: 'FARMER' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const validate = () => {
    const e = {};
    if (!v.fullName.trim()) e.fullName = t('This field is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email address';
    if (!/^\+?[0-9 ]{9,15}$/.test(v.phone.trim())) e.phone = 'Enter a valid phone number (e.g. 0788123456)';
    if (!v.location.trim()) e.location = 'Location is required';
    if (v.password.length < 8) e.password = 'At least 8 characters';
    else if (!/[A-Za-z]/.test(v.password) || !/[0-9]/.test(v.password)) e.password = 'Use letters and numbers';
    if (v.password !== v.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError('');
    try {
      const { confirm, ...payload } = v;
      const u = await register({ ...payload, phone: payload.phone.trim(), language: currentLanguage() });
      setSuccess(`Welcome, ${u.fullName}! Your ${ROLE_INFO[u.role].title.toLowerCase()} account is ready. Opening your dashboard...`);
      setTimeout(() => navigate(homeFor(u.role), { replace: true }), 1200);
    } catch (err) {
      setError(errorMessage(err));
      setErrors(fieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (k, lbl, type = 'text', extra = {}) => (
    <div>
      <label className="label" htmlFor={k}>{t(lbl)} <span className="text-red-500">*</span></label>
      <input id={k} type={type} className={`input ${errors[k] ? 'input-error' : ''}`} value={v[k]} onChange={set(k)} {...extra} />
      {errors[k] && <p className="mt-1 text-xs text-red-600">{tText(errors[k])}</p>}
    </div>
  );

  return (
    <AuthShell title={t('Create your account')} subtitle={t('Choose the type of account you need.')}>
      {success ? (
        <div className="flex flex-col items-center rounded-xl border border-brand-200 bg-brand-50 p-6 text-center">
          <CheckCircle2 className="h-10 w-10 text-brand-600" />
          <p className="mt-3 font-medium text-brand-900">{success}</p>
        </div>
      ) : (
        <>
          <ErrorAlert message={error} />
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('Account type')}>
              {Object.entries(ROLE_INFO).map(([r, info]) => (
                <button type="button" key={r} role="radio" aria-checked={v.role === r} onClick={() => setV({ ...v, role: r })}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${v.role === r ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-300 hover:border-slate-400'}`}>
                  <info.icon className={`h-5 w-5 ${v.role === r ? 'text-brand-700' : 'text-slate-400'}`} />
                  <span className="mt-1 text-sm font-semibold text-slate-800">{t('I am a')}{' '}{t(info.title)}</span>
                  <span className="text-xs text-slate-500">{t(info.text)}</span>
                </button>
              ))}
            </div>
            {input('fullName', t(ROLE_INFO[v.role].name), 'text', { autoComplete: v.role === 'BUYER' ? 'organization' : 'name' })}
            {input('email', 'Email address', 'email', { autoComplete: 'email' })}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {input('phone', 'Phone number', 'tel', { autoComplete: 'tel', placeholder: '07XXXXXXXX' })}
              {input('location', 'Location (district)', 'text', { placeholder: 'e.g. Musanze' })}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {input('password', 'Password', 'password', { autoComplete: 'new-password' })}
              {input('confirm', 'Confirm password', 'password', { autoComplete: 'new-password' })}
            </div>
            {v.role === 'FARMER' && <InfoAlert tone="green">{t('Farmer accounts start on the')}{' '}<b>{t('Free plan')}</b>. {t('You can upgrade to Premium at any time.')}</InfoAlert>}
            <button className="btn-primary w-full py-2.5" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}{t(v.role === 'FARMER' ? 'Create farmer account' : 'Create buyer account')}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">{t('Already have an account?')}{' '}<Link to="/login" className="font-medium text-brand-700 hover:underline">{t('Sign in')}</Link></p>
          <p className="mt-2 text-center text-sm"><Link to="/" className="text-slate-500 hover:text-slate-700">{t('← Back to home')}</Link></p>
        </>
      )}
    </AuthShell>
  );
}
