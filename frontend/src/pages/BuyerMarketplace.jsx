import { useMemo, useState } from 'react';
import { MapPin, Minus, Phone, Plus, Search, ShoppingCart, Store, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useApi } from '../utils/useApi';
import { useToast } from '../components/Toast';
import { Badge, EmptyState, ErrorAlert, Loading, Modal, PageHeader } from '../components/ui';
import { date, money, num } from '../utils/format';

const CATEGORY_IMAGE = { Vegetable: 'from-emerald-100 to-lime-50', Tuber: 'from-amber-100 to-orange-50', Legume: 'from-yellow-100 to-amber-50', Cereal: 'from-yellow-100 to-lime-50', Fruit: 'from-rose-100 to-orange-50' };

/** Product card used on the buyer home and marketplace. Clicking opens the product details. */
export function ProductCard({ p, onOpen }) {
  const cart = useCart();
  const toast = useToast();
  const [details, setDetails] = useState(false);
  const open = () => (onOpen ? onOpen(p) : setDetails(true));
  return (
    <>
      <div className="card flex flex-col overflow-hidden transition hover:shadow-md">
        <button onClick={open} className={`flex h-28 items-center justify-center bg-gradient-to-br ${CATEGORY_IMAGE[p.category] || 'from-brand-100 to-emerald-50'}`} aria-label={`View ${p.name}`}>
          <Store className="h-10 w-10 text-brand-700/50" />
        </button>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <button onClick={open} className="text-left font-semibold text-slate-900 hover:text-brand-700">{p.name}</button>
            {p.category && <Badge tone="green">{p.category}</Badge>}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{p.farmer.fullName}</span><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.location || '—'}</span></p>
          <div className="mt-auto flex items-end justify-between pt-4">
            <div><p className="text-lg font-semibold text-brand-700">{money(p.pricePerUnit)}<span className="text-sm font-normal text-slate-500"> / {p.unit}</span></p><p className="text-xs text-slate-500">{num(p.quantityAvailable)} {p.unit} available</p></div>
            <button className="btn-primary btn-sm" onClick={() => { cart.add(p, 1); toast(`${p.name} added to cart`); }} aria-label={`Add ${p.name} to cart`}><ShoppingCart className="h-4 w-4" />Add</button>
          </div>
        </div>
      </div>
      {details && <ProductDetails product={p} onClose={() => setDetails(false)} />}
    </>
  );
}

export function ProductDetails({ product: p, onClose }) {
  const cart = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const max = Number(p.quantityAvailable);
  const valid = qty > 0 && qty <= max;
  return (
    <Modal open title={p.name} onClose={onClose}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className={`flex h-48 items-center justify-center rounded-xl bg-gradient-to-br ${CATEGORY_IMAGE[p.category] || 'from-brand-100 to-emerald-50'}`}><Store className="h-14 w-14 text-brand-700/50" /></div>
        <div className="space-y-3 text-sm">
          <p className="text-2xl font-semibold text-brand-700">{money(p.pricePerUnit)} <span className="text-sm font-normal text-slate-500">per {p.unit}</span></p>
          <p><span className="text-slate-500">Available:</span> <b>{num(p.quantityAvailable)} {p.unit}</b></p>
          {p.category && <p><span className="text-slate-500">Category:</span> {p.category}</p>}
          {p.harvest && <p><span className="text-slate-500">Harvested:</span> {date(p.harvest.harvestDate)} · grade {p.harvest.qualityGrade}</p>}
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase text-slate-500">Farmer</p>
            <p className="mt-1 flex items-center gap-1 font-medium"><User className="h-4 w-4" />{p.farmer.fullName}</p>
            <p className="flex items-center gap-1 text-slate-600"><MapPin className="h-4 w-4" />{p.location || p.farmer.location || '—'}</p>
            {p.farmer.phone && <p className="flex items-center gap-1 text-slate-600"><Phone className="h-4 w-4" />{p.farmer.phone}</p>}
          </div>
        </div>
      </div>
      {p.description && <p className="mt-4 whitespace-pre-line text-sm text-slate-700">{p.description}</p>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <div className="flex items-center gap-2">
          <button className="btn-secondary btn-sm" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less"><Minus className="h-4 w-4" /></button>
          <input type="number" min="1" max={max} step="any" className="input w-28 text-center" value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Quantity" />
          <button className="btn-secondary btn-sm" onClick={() => setQty(Math.min(max, qty + 1))} aria-label="More"><Plus className="h-4 w-4" /></button>
          <span className="text-sm text-slate-500">{p.unit}</span>
        </div>
        <button className="btn-primary" disabled={!valid} onClick={() => { cart.add(p, qty); toast(`${num(qty)} ${p.unit} of ${p.name} added to cart`); onClose(); }}>
          <ShoppingCart className="h-4 w-4" />Add to cart · {money(qty * Number(p.pricePerUnit))}
        </button>
      </div>
      {!valid && <p className="mt-2 text-xs text-red-600">Enter a quantity between 1 and {num(max)}.</p>}
    </Modal>
  );
}

/** Buyer marketplace (/buyer/marketplace): search and filter by category and location. */
export default function BuyerMarketplace() {
  const market = useApi('/products/market', { initial: [] });
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [loc, setLoc] = useState('');
  const [sort, setSort] = useState('new');
  const [open, setOpen] = useState(null);

  const cats = useMemo(() => [...new Set(market.data.map((p) => p.category).filter(Boolean))].sort(), [market.data]);
  const locs = useMemo(() => [...new Set(market.data.map((p) => p.location).filter(Boolean))].sort(), [market.data]);
  const list = market.data
    .filter((p) => (!cat || p.category === cat) && (!loc || p.location === loc)
      && (!q || `${p.name} ${p.description || ''} ${p.farmer.fullName}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort === 'price' ? a.pricePerUnit - b.pricePerUnit : sort === 'priceDesc' ? b.pricePerUnit - a.pricePerUnit : 0));

  return (
    <div>
      <PageHeader icon={Store} title="Marketplace" subtitle="Agricultural products listed by farmers" />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search products or farmers..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Location"><option value="">All locations</option>{locs.map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="new">Newest first</option><option value="price">Price: low to high</option><option value="priceDesc">Price: high to low</option></select>
      </div>
      <ErrorAlert message={market.error} onRetry={market.reload} />
      {market.loading ? <Loading /> : list.length === 0 ? (
        <div className="card"><EmptyState title="No products match your search" text="Try another category, location or keyword." /></div>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-500">{list.length} product{list.length === 1 ? '' : 's'}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} onOpen={setOpen} />)}</div>
        </>
      )}
      {open && <ProductDetails product={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
