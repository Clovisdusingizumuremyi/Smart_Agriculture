import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, BookOpen, Bug, CloudSun, Crown, CreditCard, Droplets, Gauge, Grid3x3, LayoutDashboard, Leaf,
  LogOut, Map, Menu, Package, Receipt, ScanSearch, Settings, ShieldCheck, ShoppingCart, Sprout, Store, Users, Wallet, Wheat, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { baseFor } from '../utils/paths';
import { label } from '../utils/format';
import { t } from '../i18n';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';

/** Sidebar navigation per role (paths are relative to the role area, e.g. /farmer). */
export const NAV = {
  FARMER: [
    { section: 'Overview', items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
    { section: 'Farm', items: [
      { to: '/farms', label: 'Farms', icon: Map },
      { to: '/fields', label: 'Fields', icon: Grid3x3 },
      { to: '/crops', label: 'Crops & Plantings', icon: Sprout },
      { to: '/harvests', label: 'Harvests', icon: Wheat },
    ] },
    { section: 'Monitoring', items: [
      { to: '/irrigation', label: 'Irrigation', icon: Droplets },
      { to: '/soil', label: 'Soil Monitoring', icon: Gauge },
      { to: '/weather', label: 'Weather', icon: CloudSun },
      { to: '/inputs', label: 'Fertilizers & Pesticides', icon: Package },
      { to: '/diseases', label: 'Pests & Diseases', icon: Bug },
      { to: '/ai', label: 'AI Disease Detection', icon: ScanSearch },
      { to: '/advisory', label: 'Advisory', icon: BookOpen },
    ] },
    { section: 'Business', items: [
      { to: '/marketplace', label: 'My Products', icon: Store },
      { to: '/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/sales', label: 'Sales', icon: Receipt },
      { to: '/finance', label: 'Finance', icon: Wallet },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/subscription', label: 'Subscription', icon: Crown },
    ] },
  ],
  ADMIN: [
    { section: 'Overview', items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
    ] },
    { section: 'Users', items: [{ to: '/users', label: 'Farmers & Buyers', icon: Users }] },
    { section: 'Agriculture', items: [
      { to: '/farms', label: 'Registered Farms', icon: Map },
      { to: '/diseases', label: 'Disease Reports', icon: Bug },
      { to: '/advisory', label: 'Advisory Content', icon: BookOpen },
    ] },
    { section: 'Marketplace & Revenue', items: [
      { to: '/products', label: 'Products', icon: Store },
      { to: '/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/revenue', label: 'Subscriptions & Payments', icon: CreditCard },
    ] },
    { section: 'Platform', items: [
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/audit-logs', label: 'Security & Activity', icon: ShieldCheck },
    ] },
  ],
};

export function useUnreadCount() {
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  useEffect(() => {
    let alive = true;
    const load = () => api.get('/notifications/unread-count').then((r) => alive && setUnread(r.data.count)).catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [location.pathname]);
  return unread;
}

/** Sidebar layout used by the ADMIN and FARMER areas. */
export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const unread = useUnreadCount();
  const location = useLocation();
  const navigate = useNavigate();
  const base = baseFor(user.role);

  useEffect(() => setOpen(false), [location.pathname]);

  const sections = NAV[user.role] || [];
  const initials = user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-950 text-brand-50 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2" title={t('Home page')}>
            <div className="rounded-lg bg-brand-500 p-1.5"><Leaf className="h-5 w-5 text-white" /></div>
            <span className="text-lg font-semibold text-white">{t('Smart Agriculture')}</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label={t('Close menu')}><X className="h-5 w-5" /></button>
        </div>
        <div className="mx-3 mb-2 rounded-lg bg-brand-900/60 px-3 py-2 text-xs text-brand-200">{t(user.role === 'ADMIN' ? 'Administration' : 'Farmer workspace')}</div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {sections.map((s) => (
            <div key={s.section}>
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">{t(s.section)}</p>
              {s.items.map((i) => (
                <NavLink key={i.to} to={base + i.to}
                  className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-brand-700 text-white' : 'text-brand-100/80 hover:bg-brand-900 hover:text-white'}`}>
                  <i.icon className="h-4 w-4" />{t(i.label)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-brand-900 p-4 text-xs text-brand-300/70">{t('Smart Agriculture Management System')} v2.0</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label={t('Open menu')}><Menu className="h-5 w-5" /></button>
          <div className="flex-1" />
          <LanguageSwitcher compact />
          <Link to={`${base}/notifications`} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label={t('Notifications')}>
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
          </Link>
          <Link to={`${base}/profile`} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">{initials}</div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium leading-tight text-slate-800">{user.fullName}</p>
              <p className="text-xs leading-tight text-slate-500">{label(user.role)}</p>
            </div>
          </Link>
          <button className="btn-ghost" onClick={() => { logout(); navigate('/'); }} title={t('Sign out')} aria-label={t('Sign out')}><LogOut className="h-5 w-5" /></button>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
