import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import { ErrorAlert, InfoAlert, Spinner } from '../components/ui';
import AuthShell from './AuthShell';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const request = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setInfo(data.message);
      if (data.demoResetToken) setToken(data.demoResetToken);
      setStep(2);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword: password });
      setInfo(data.message); setStep(3);
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Reset your password" subtitle="We'll help you get back into your account.">
      <ErrorAlert message={error} />
      {info && <div className="mb-4"><InfoAlert tone="green">{info}</InfoAlert></div>}
      {step === 1 && (
        <form onSubmit={request} className="space-y-4">
          <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}Send reset instructions</button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={reset} className="space-y-4">
          <InfoAlert tone="amber">Email delivery is not configured in this version. In demo mode the reset token is filled in automatically (it is also written to the server log).</InfoAlert>
          <div><label className="label" htmlFor="token">Reset token</label><input id="token" required className="input font-mono text-xs" value={token} onChange={(e) => setToken(e.target.value)} /></div>
          <div><label className="label" htmlFor="np">New password</label><input id="np" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}Set new password</button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-medium text-brand-700 hover:underline">Back to sign in</Link></p>
    </AuthShell>
  );
}
