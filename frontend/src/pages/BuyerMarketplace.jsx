import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/client';
import { MapPin, Search, ShoppingCart, Store, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import { Badge, EmptyState, ErrorAlert, Loading, PageHeader } from '../components/ui';
import { AVAILABILITY, ProductImage } from '../components/ProductMedia';
import { money, num } from '../utils/format';
import { t } from '../i18n';

/** Product card used on the buyer home and marketplace. Clicking opens the product details page. */
export function ProductCard({ p }) {
  const cart = useCart();
  const toast = useToast();
  const av = AVAILABILITY[p.availability] || AVAILABILITY.AVAILABLE;
  return (
    <div className="card group flex flex-col overflow-hidden transition hover:shadow-md">
      <Link to={`/buyer/products/${p.id}`} className="relative block" aria-label={`View ${p.name}`}>
        <ProductImage name={p.images?.[0]} alt={p.name} className="h-40 w-full transition group-hover:scale-[1.02]" />
        {p.availability === 'LIMITED' && <span className="absolute left-2 top-2"><Badge tone={av.tone}>{av.label}</Badge></span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/buyer/products/${p.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{p.name}</Link>
          {p.category && <Badge tone="green">{t(p.category)}</Badge>}
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{p.contact?.farmerName || p.farmer.fullName}</span><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.location || '—'}</span></p>
        {p.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>}
        <div className="mt-auto flex items-end justify-between pt-4">
          <div><p className="text-lg font-semibold text-brand-700">{money(p.pricePerUnit)}<span className="text-sm font-normal text-slate-500"> / {t(p.unit)}</span></p><p className="text-xs text-slate-500">{t('{q} {unit} available', { q: num(p.quantityAvailable), unit: t(p.unit) })}</p></div>
          <button className="btn-secondary btn-sm" onClick={() => cart.add(p, 1).then(() => toast(t('{name} added to cart', { name: p.name }))).catch((e) => toast(errorMessage(e), 'error'))} aria-label={`Add ${p.name} to cart`}><ShoppingCart className="h-4 w-4" /></button>
        </div>
        <Link to={`/buyer/products/${p.id}`} className="btn-primary btn-sm mt-3 w-full">{t('View details & contact farmer')}</Link>
      </div>
    </div>
  );
}

/** Buyer marketplace (/buyer/marketplace): search and filter by category and location. */
export default function BuyerMarketplace() {
  const market = useApi('/products/market', { initial: [] });
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [loc, setLoc] = useState('');
  const [sort, setSort] = useState('new');

  const cats = useMemo(() => [...new Set(market.data.map((p) => p.category).filter(Boolean))].sort(), [market.data]);
  const locs = useMemo(() => [...new Set(market.data.map((p) => p.location).filter(Boolean))].sort(), [market.data]);
  const list = market.data
    .filter((p) => (!cat || p.category === cat) && (!loc || p.location === loc)
      && (!q || `${p.name} ${p.description || ''} ${p.contact?.farmerName || p.farmer.fullName}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort === 'price' ? a.pricePerUnit - b.pricePerUnit : sort === 'priceDesc' ? b.pricePerUnit - a.pricePerUnit : 0));

  return (
    <div>
      <PageHeader icon={Store} title={t('Marketplace')} subtitle="Agricultural products listed by farmers" />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder={t('Search by product name...')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search')} />
        </div>
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t('Category')}><option value="">{t('All categories')}</option>{cats.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
        <select className="input" value={loc} onChange={(e) => setLoc(e.target.value)} aria-label={t('Location')}><option value="">{t('All locations')}</option>{locs.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t('Sort')}><option value="new">{t('Newest first')}</option><option value="price">{t('Price: low to high')}</option><option value="priceDesc">{t('Price: high to low')}</option></select>
      </div>
      <ErrorAlert message={market.error} onRetry={market.reload} />
      {market.loading ? <Loading /> : list.length === 0 ? (
        <div className="card"><EmptyState title={t('No products match your search')} text="Try another category, location or keyword." /></div>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500">{t('{n} product(s)', { n: list.length })}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </>
      )}
    </div>
  );
}
