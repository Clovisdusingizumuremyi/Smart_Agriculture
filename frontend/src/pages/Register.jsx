import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage, fieldErrors } from '../api/client';
import { ErrorAlert, Spinner } from '../components/ui';
import AuthShell from './AuthShell';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [v, setV] = useState({ fullName: '', email: '', phone: '', location: '', password: '', confirm: '', role: 'FARMER' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const validate = () => {
    const e = {};
    if (!v.fullName.trim()) e.fullName = 'Full name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email';
    if (v.password.length < 8) e.password = 'At least 8 characters';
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
      await register(payload);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
      setErrors(fieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (k, lbl, type = 'text', extra = {}) => (
    <div>
      <label className="label" htmlFor={k}>{lbl}</label>
      <input id={k} type={type} className={`input ${errors[k] ? 'input-error' : ''}`} value={v[k]} onChange={set(k)} {...extra} />
      {errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>}
    </div>
  );

  return (
    <AuthShell title="Create your account" subtitle="Farmers and buyers can register here. Staff accounts are created by the administrator.">
      <ErrorAlert message={error} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-2">
          {[['FARMER', 'I am a Farmer'], ['BUYER', 'I am a Buyer']].map(([r, l]) => (
            <button type="button" key={r} onClick={() => setV({ ...v, role: r })}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${v.role === r ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600'}`}>{l}</button>
          ))}
        </div>
        {input('fullName', v.role === 'BUYER' ? 'Full name / Company' : 'Full name')}
        {input('email', 'Email address', 'email', { autoComplete: 'email' })}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {input('phone', 'Phone (optional)', 'tel')}
          {input('location', 'District / Location')}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {input('password', 'Password', 'password', { autoComplete: 'new-password' })}
          {input('confirm', 'Confirm password', 'password', { autoComplete: 'new-password' })}
        </div>
        <button className="btn-primary w-full py-2.5" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}Create account</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link></p>
    </AuthShell>
  );
}
