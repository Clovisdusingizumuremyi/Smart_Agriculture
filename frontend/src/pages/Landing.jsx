import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, Bug, CheckCircle2, CloudSun, Droplets, Facebook, Instagram, Leaf, Linkedin, Mail, Map, MapPin,
  Menu, Package, Phone, ShoppingBasket, Sprout, Twitter, UserPlus, Wallet, Wheat, X, Crown, Handshake, Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../utils/paths';
import { t } from '../i18n';
import { LanguageSwitcher } from '../i18n/LanguageSwitcher';
import { WhatsAppIcon } from '../components/ProductMedia';

// Project team contact (shown in the Contact section)
const CONTACT_EMAIL = 'clovisdusinguzuremyi@gmail.com';
const CONTACT_PHONE = '250781699182'; // international format, used for tel: and wa.me links
const CONTACT_PHONE_DISPLAY = '+250 781 699 182';

const NAV_LINKS = [['home', 'Home'], ['about', 'About'], ['services', 'Services'], ['features', 'Features'], ['contact', 'Contact']];

const FEATURES = [
  [Map, 'Farm Management', 'Register farms and fields, record locations, sizes, soil types and farm staff.'],
  [Sprout, 'Crop Monitoring', 'Track plantings, growth stages and crop condition with a full season history.'],
  [Droplets, 'Irrigation Management', 'Plan irrigation, record water use and get alerts from soil-moisture sensors.'],
  [CloudSun, 'Weather Information', 'Current conditions, 7-day forecasts and farming advice for every farm.'],
  [Package, 'Fertilizer & Pesticide Management', 'Keep stock levels, record applications and receive low-stock alerts.'],
  [Bug, 'Disease Reporting & AI Assistance', 'Report pests and diseases with photos and get AI-assisted identification.'],
  [Wheat, 'Harvest Management', 'Record harvests and compare expected and actual production.'],
  [Store, 'Agricultural Marketplace', 'List produce, receive orders from buyers and track deliveries.'],
  [Wallet, 'Farm Financial Management', 'Record expenses and income and see your real profit per season.'],
  [BarChart3, 'Reports & Analytics', 'Clear dashboards and printable reports to support better decisions.'],
];

const SERVICES = [
  [Sprout, 'For farmers', 'A free account to manage farms, crops and sales, with Premium services for growing farms: unlimited farms and listings, more AI scans and IoT sensors.', ['Free plan to start', 'Premium farmer services', 'Agricultural advisory']],
  [ShoppingBasket, 'For buyers', 'Find fresh produce directly from farmers, compare prices and quantities, order from several farmers in one cart and track every order.', ['Search & filter by location', 'Shopping cart & orders', 'Order tracking']],
  [Handshake, 'For partners', 'Cooperatives, NGOs and institutions can partner with the platform to support farmers with information, training and market access.', ['Institutional partnerships', 'Aggregated insights', 'Advisory content']],
];

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function Landing() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id) => { setOpen(false); scrollTo(id); };

  return (
    <div className="bg-white text-slate-800">
      {/* ---------------- Navbar ---------------- */}
      <header className={`fixed inset-x-0 top-0 z-50 transition ${scrolled || open ? 'bg-white shadow-sm' : 'bg-transparent'}`}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2">
            <div className="rounded-lg bg-brand-600 p-1.5"><Leaf className="h-5 w-5 text-white" /></div>
            <span className={`text-lg font-semibold ${scrolled || open ? 'text-slate-900' : 'text-white'}`}>{t('Smart Agriculture')}</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map(([id, l]) => (
              <button key={id} onClick={() => go(id)} className={`rounded-lg px-3 py-2 text-sm font-medium transition ${scrolled ? 'text-slate-600 hover:text-brand-700' : 'text-white/90 hover:text-white'}`}>{t(l)}</button>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher tone={scrolled ? 'dark' : 'light'} />
            {user ? (
              <Link to={homeFor(user.role)} className="btn-primary">{t('My dashboard')}{' '}<ArrowRight className="h-4 w-4" /></Link>
            ) : (
              <>
                <Link to="/login" className={`btn ${scrolled ? 'text-slate-700 hover:bg-slate-100' : 'text-white hover:bg-white/10'}`}>{t('Sign In')}</Link>
                <Link to="/register" className="btn-primary">{t('Sign Up')}</Link>
              </>
            )}
          </div>
          <div className="md:hidden"><LanguageSwitcher tone={scrolled || open ? 'dark' : 'light'} compact /></div>
          <button className={`rounded-lg p-2 md:hidden ${scrolled || open ? 'text-slate-700' : 'text-white'}`} onClick={() => setOpen(!open)} aria-label={t('Menu')}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <div className="space-y-1 border-t border-slate-100 bg-white px-4 pb-4 pt-2 md:hidden">
            {NAV_LINKS.map(([id, l]) => <button key={id} onClick={() => go(id)} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50">{t(l)}</button>)}
            <div className="grid grid-cols-2 gap-2 pt-2">
              {user ? <Link to={homeFor(user.role)} className="btn-primary col-span-2">{t('My dashboard')}</Link> : (
                <><Link to="/login" className="btn-secondary">{t('Sign In')}</Link><Link to="/register" className="btn-primary">{t('Sign Up')}</Link></>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ---------------- Hero ---------------- */}
      <section id="home" className="relative flex min-h-[92vh] items-center overflow-hidden">
        <img src="/images/hero-crops.jpg" alt="Young green maize plants growing in rich soil" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/90 via-brand-900/70 to-brand-900/20" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-28 sm:px-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur"><Leaf className="h-3.5 w-3.5" />{t('Smart farm management platform')}</span>
            <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">{t('Smart Agriculture for a Better Tomorrow')}</h1>
            <p className="mt-5 max-w-xl text-lg text-brand-50/90">{t('Manage your farm, monitor crop growth, access agricultural insights, and connect with buyers through one intelligent platform.')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to={user ? homeFor(user.role) : '/register'} className="btn-primary px-6 py-3 text-base">{t('Get Started')}{' '}<ArrowRight className="h-5 w-5" /></Link>
              <button onClick={() => scrollTo('features')} className="btn border border-white/40 bg-white/10 px-6 py-3 text-base text-white backdrop-blur hover:bg-white/20">{t('Explore Features')}</button>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-50/80">
              {['Free farmer accounts', 'Direct farmer-to-buyer market', 'Works on any phone'].map((item) => <span key={item} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-brand-300" />{t(item)}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- About ---------------- */}
      <section id="about" className="scroll-mt-16 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative">
            <img src="/images/about-field.jpg" alt="Wheat field at sunset" className="h-80 w-full rounded-2xl object-cover shadow-lg sm:h-96" loading="lazy" />
            <div className="absolute -bottom-6 right-6 rounded-xl bg-white p-4 shadow-lg">
              <p className="text-2xl font-bold text-brand-700">10+</p><p className="text-xs text-slate-500">{t('farm modules in one place')}</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{t('About the platform')}</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">{t('One digital home for your whole farm')}</h2>
            <p className="mt-4 text-slate-600">{t('Many farmers still keep records in notebooks, which makes it hard to follow crops, irrigation, inputs and money. Smart Agriculture brings everything together in one simple platform.')}</p>
            <p className="mt-3 text-slate-600">{t('It helps farmers manage agricultural activities, monitor crops, organise irrigation, receive agricultural information and alerts, manage harvests and sell their products directly to buyers — so decisions are based on data, not guesswork.')}</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {['Organised farm records', 'Timely alerts & reminders', 'Better use of water and inputs', 'Clear profit per season'].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm font-medium text-slate-700"><CheckCircle2 className="h-5 w-5 text-brand-600" />{t(item)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------- Services ---------------- */}
      <section id="services" className="scroll-mt-16 bg-brand-50/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{t('Services')}</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">{t('Built for everyone in the value chain')}</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {SERVICES.map(([Icon, title, text, points]) => (
              <div key={title} className="card flex flex-col p-6">
                <div className="w-fit rounded-xl bg-brand-100 p-3 text-brand-700"><Icon className="h-6 w-6" /></div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{t(title)}</h3>
                <p className="mt-2 flex-1 text-sm text-slate-600">{t(text)}</p>
                <ul className="mt-4 space-y-1.5">{points.map((p) => <li key={p} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="h-4 w-4 text-brand-600" />{t(p)}</li>)}</ul>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center sm:flex-row sm:text-left">
            <Crown className="h-6 w-6 shrink-0 text-amber-600" />
            <p className="text-sm text-amber-900"><b>{t('Start free.')}</b> {t('Upgrade to Premium when your farm grows. Buyers always use the marketplace for free; a small commission on completed sales keeps the platform running.')}</p>
          </div>
        </div>
      </section>

      {/* ---------------- Features ---------------- */}
      <section id="features" className="scroll-mt-16 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{t('Features')}</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">{t('Everything you need to run a modern farm')}</h2>
            <p className="mt-3 text-slate-600">{t('From planting to selling, every step of the season in one system.')}</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {FEATURES.map(([Icon, title, text]) => (
              <div key={title} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
                <div className="w-fit rounded-xl bg-brand-50 p-2.5 text-brand-700 group-hover:bg-brand-600 group-hover:text-white"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 font-semibold text-slate-900">{t(title)}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{t(text)}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-slate-500">{t('AI disease identification is an assistance tool and does not replace advice from agricultural experts.')}</p>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="relative overflow-hidden py-20">
        <img src="/images/market-produce.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-brand-950/85" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-300">{t('How it works')}</p>
            <h2 className="mt-2 text-3xl font-bold text-white">{t('Start in three simple steps')}</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[[UserPlus, 'Create an account', 'Sign up for free as a farmer or a buyer in less than two minutes.'],
              [Sprout, 'Manage your agricultural activities', 'Register farms, follow crops, irrigation, inputs and harvests, and get timely alerts.'],
              [ShoppingBasket, 'Sell your products and grow your business', 'List your harvest on the marketplace, receive orders and track your income.']].map(([Icon, title, d], i) => (
              <div key={title} className="rounded-2xl bg-white/10 p-6 text-white backdrop-blur">
                <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-lg font-bold">{i + 1}</span><Icon className="h-6 w-6 text-brand-200" /></div>
                <h3 className="mt-4 text-lg font-semibold">{t(title)}</h3>
                <p className="mt-2 text-sm text-brand-50/85">{t(d)}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to={user ? homeFor(user.role) : '/register'} className="btn-primary px-6 py-3 text-base">{t('Create your free account')}{' '}<ArrowRight className="h-5 w-5" /></Link>
          </div>
        </div>
      </section>

      {/* ---------------- Contact ---------------- */}
      <section id="contact" className="scroll-mt-16 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{t('Contact')}</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">{t('We\'d like to hear from you')}</h2>
            <p className="mt-3 text-slate-600">{t('Questions about the platform, partnerships or Premium services? Reach out to the project team.')}</p>
            <ul className="mt-6 space-y-4 text-sm">
              <li className="flex items-center gap-3">
                <span className="rounded-lg bg-brand-50 p-2 text-brand-700"><Mail className="h-5 w-5" /></span>
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-slate-800 hover:text-brand-700 hover:underline">{CONTACT_EMAIL}</a>
              </li>
              <li className="flex items-center gap-3">
                <span className="rounded-lg bg-brand-50 p-2 text-brand-700"><Phone className="h-5 w-5" /></span>
                <a href={`tel:+${CONTACT_PHONE}`} className="font-medium text-slate-800 hover:text-brand-700 hover:underline">{CONTACT_PHONE_DISPLAY}</a>
              </li>
              <li className="flex items-center gap-3">
                <span className="rounded-lg bg-[#25D366]/10 p-2 text-[#128C7E]"><WhatsAppIcon className="h-5 w-5" /></span>
                <a href={`https://wa.me/${CONTACT_PHONE}?text=${encodeURIComponent('Hello, I am contacting you about the Smart Agriculture platform.')}`} target="_blank" rel="noopener noreferrer"
                  className="font-medium text-slate-800 hover:text-brand-700 hover:underline">{t('Chat on WhatsApp')}</a>
              </li>
            </ul>
          </div>
          <div className="card p-6">
            <h3 className="font-semibold text-slate-900">{t('Ready to get started?')}</h3>
            <p className="mt-1 text-sm text-slate-600">{t('Create a free account or sign in to continue.')}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link to="/register" className="btn-primary py-3">{t('Sign Up')}</Link>
              <Link to="/login" className="btn-secondary py-3">{t('Sign In')}</Link>
            </div>
            <p className="mt-5 text-xs text-slate-500">{t('Administrator accounts are not available through public registration.')}</p>
          </div>
        </div>
      </section>

      {/* ---------------- Footer ---------------- */}
      <footer className="bg-brand-950 text-brand-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2"><div className="rounded-lg bg-brand-500 p-1.5"><Leaf className="h-5 w-5 text-white" /></div><span className="text-lg font-semibold text-white">{t('Smart Agriculture')}</span></div>
            <p className="mt-3 max-w-sm text-sm text-brand-200/80">{t('Smart Agriculture Management and Monitoring System — a final-year software engineering project.')}</p>
            <div className="mt-4 flex gap-2">
              {[[Facebook, 'Facebook'], [Twitter, 'X / Twitter'], [Instagram, 'Instagram'], [Linkedin, 'LinkedIn']].map(([I, n]) => (
                <a key={n} href="#" onClick={(e) => e.preventDefault()} title={`${n} (${t('link placeholder')})`} aria-label={`${n} (${t('placeholder')})`} className="rounded-lg bg-white/10 p-2 hover:bg-white/20"><I className="h-4 w-4" /></a>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{t('Quick links')}</p>
            <ul className="mt-3 space-y-2 text-sm">{NAV_LINKS.map(([id, l]) => <li key={id}><button onClick={() => scrollTo(id)} className="hover:text-white">{t(l)}</button></li>)}</ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">{t('Account')}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white">{t('Sign In')}</Link></li>
              <li><Link to="/register" className="hover:text-white">{t('Sign Up')}</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white">{t('Forgot password')}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-brand-200/70">© {new Date().getFullYear()} Smart Agriculture. All rights reserved. · Photos: Unsplash</div>
      </footer>
    </div>
  );
}
