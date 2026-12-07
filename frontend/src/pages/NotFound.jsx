import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../utils/paths';
import { t } from '../i18n';
export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <p className="mt-2 text-slate-600">{t('This page does not exist.')}</p>
      <Link to={user ? homeFor(user.role) : '/'} className="btn-primary mt-6">{t(user ? 'Go to my dashboard' : 'Go to home page')}</Link>
    </div>
  );
}
