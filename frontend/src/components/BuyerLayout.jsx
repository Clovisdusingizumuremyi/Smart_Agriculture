import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Home, Leaf, LogOut, Menu, Package, ShoppingCart, Store, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useUnreadCount } from './Layout';
import { t } from '../i18n';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';

/** Buyer area: simple top navigation bar (no farm-management links). */
export default function BuyerLayout() {
  const { user, logout } = useAuth();
  const cart = useCart();
  const unread = useUnreadCount();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const links = [
    { to: '/buyer/dashboard', label: 'Home', icon: Home },
    { to: '/buyer/marketplace', label: 'Marketplace', icon: Store },
    { to: '/buyer/orders', label: 'My Orders', icon: Package },
  ];
  const linkCls = ({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;
  const badge = (n) => n > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{n > 99 ? '99+' : n}</span>;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2" title={t('Home page')}>
            <div className="rounded-lg bg-brand-600 p-1.5"><Leaf className="h-5 w-5 text-white" /></div>
            <span className="text-lg font-semibold text-slate-900">{t('Smart Agriculture')}</span>
          </Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={linkCls}><l.icon className="h-4 w-4" />{t(l.label)}</NavLink>)}
          </nav>
          <div className="flex-1" />
          <LanguageSwitcher compact />
          <NavLink to="/buyer/cart" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={t('Cart')}><ShoppingCart className="h-5 w-5" />{badge(cart.count)}</NavLink>
          <NavLink to="/buyer/notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" aria-label={t('Notifications')}><Bell className="h-5 w-5" />{badge(unread)}</NavLink>
          <NavLink to="/buyer/profile" className="hidden items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 sm:flex" aria-label={t('Profile')}>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white"><User className="h-4 w-4" /></div>
            <span className="max-w-[140px] truncate text-sm font-medium text-slate-700">{user.fullName}</span>
          </NavLink>
          <button className="btn-ghost hidden sm:inline-flex" onClick={() => { logout(); navigate('/'); }} title={t('Logout')}><LogOut className="h-5 w-5" /></button>
          <button className="btn-ghost md:hidden" onClick={() => setOpen(!open)} aria-label={t('Menu')}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
        {open && (
          <nav className="space-y-1 border-t border-slate-200 px-4 py-3 md:hidden">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={linkCls}><l.icon className="h-4 w-4" />{t(l.label)}</NavLink>)}
            <NavLink to="/buyer/profile" className={linkCls}><User className="h-4 w-4" />{t('Profile')}</NavLink>
            <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50" onClick={() => { logout(); navigate('/'); }}><LogOut className="h-4 w-4" />{t('Logout')}</button>
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">© {new Date().getFullYear()} Smart Agriculture · {t('Buyer portal')}</footer>
    </div>
  );
}
