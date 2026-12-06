import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, BarChart3, Bug, ClipboardList, CloudSun, Droplets, Gauge, LayoutDashboard, Leaf, LogOut, Map, Menu,
  Package, ScanSearch, ShieldCheck, ShoppingCart, Sprout, Store, Tractor, Users, Wallet, Wheat, X, Receipt, Grid3x3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { label } from '../utils/format';

const ALL = ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER', 'AGRI_OFFICER', 'BUYER'];
const FARM_ROLES = ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER', 'AGRI_OFFICER'];

/** Navigation grouped by section; each item lists the roles allowed to see it. */
export const NAV = [
  { section: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ALL },
  ] },
  { section: 'Farm', items: [
    { to: '/farms', label: 'Farms', icon: Map, roles: FARM_ROLES },
    { to: '/fields', label: 'Fields', icon: Grid3x3, roles: FARM_ROLES },
    { to: '/crops', label: 'Crops & Plantings', icon: Sprout, roles: FARM_ROLES },
    { to: '/tasks', label: 'Tasks', icon: ClipboardList, roles: ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER'] },
    { to: '/harvests', label: 'Harvests', icon: Wheat, roles: FARM_ROLES },
  ] },
  { section: 'Monitoring', items: [
    { to: '/irrigation', label: 'Irrigation', icon: Droplets, roles: FARM_ROLES },
    { to: '/soil', label: 'Soil Monitoring', icon: Gauge, roles: FARM_ROLES },
    { to: '/weather', label: 'Weather', icon: CloudSun, roles: FARM_ROLES },
    { to: '/inputs', label: 'Fertilizers & Pesticides', icon: Package, roles: ['ADMIN', 'FARMER', 'FARM_MANAGER', 'FARM_WORKER'] },
    { to: '/diseases', label: 'Pests & Diseases', icon: Bug, roles: FARM_ROLES },
    { to: '/ai', label: 'AI Disease Detection', icon: ScanSearch, roles: FARM_ROLES },
  ] },
  { section: 'Business', items: [
    { to: '/marketplace', label: 'Marketplace', icon: Store, roles: ['ADMIN', 'FARMER', 'BUYER'] },
    { to: '/orders', label: 'Orders', icon: ShoppingCart, roles: ['ADMIN', 'FARMER', 'BUYER'] },
    { to: '/sales', label: 'Sales', icon: Receipt, roles: ['ADMIN', 'FARMER'] },
    { to: '/finance', label: 'Finance', icon: Wallet, roles: ['ADMIN', 'FARMER'] },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['ADMIN', 'FARMER', 'FARM_MANAGER', 'AGRI_OFFICER'] },
  ] },
  { section: 'Administration', items: [
    { to: '/users', label: 'Users', icon: Users, roles: ['ADMIN'] },
    { to: '/audit-logs', label: 'Audit Logs', icon: ShieldCheck, roles: ['ADMIN'] },
  ] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    let alive = true;
    const load = () => api.get('/notifications/unread-count').then((r) => alive && setUnread(r.data.count)).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => { alive = false; clearInterval(t); };
  }, [location.pathname]);

  const sections = NAV.map((s) => ({ ...s, items: s.items.filter((i) => i.roles.includes(user.role)) })).filter((s) => s.items.length);
  const initials = user.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-950 text-brand-50 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-lg bg-brand-500 p-1.5"><Leaf className="h-5 w-5 text-white" /></div>
            <span className="text-lg font-semibold text-white">SmartAgri</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {sections.map((s) => (
            <div key={s.section}>
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-300/70">{s.section}</p>
              {s.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.to === '/'}
                  className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-brand-700 text-white' : 'text-brand-100/80 hover:bg-brand-900 hover:text-white'}`}>
                  <i.icon className="h-4 w-4" />{i.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-brand-900 p-4 text-xs text-brand-300/70">
          <Tractor className="mb-1 h-4 w-4" />Smart Agriculture Management System v1.0
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="flex-1" />
          <Link to="/notifications" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
          </Link>
          <Link to="/profile" className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">{initials}</div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium leading-tight text-slate-800">{user.fullName}</p>
              <p className="text-xs leading-tight text-slate-500">{label(user.role)}</p>
            </div>
          </Link>
          <button className="btn-ghost" onClick={() => { logout(); navigate('/login'); }} title="Sign out" aria-label="Sign out"><LogOut className="h-5 w-5" /></button>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
