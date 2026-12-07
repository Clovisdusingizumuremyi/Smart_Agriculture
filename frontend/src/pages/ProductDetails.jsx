import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Info, MapPin, Minus, Plus, ShieldCheck, ShoppingCart, Tag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useApi } from '../utils/useApi';
import { errorMessage } from '../api/client';
import { usePath } from '../utils/paths';
import { useToast } from '../components/Toast';
import { Badge, ErrorAlert, InfoAlert, Loading } from '../components/ui';
import { AVAILABILITY, EmailIcon, ProductImage, WhatsAppIcon } from '../components/ProductMedia';
import { mailtoLink, whatsappLink } from '../utils/contact';
import { date, money, num } from '../utils/format';
import { t } from '../i18n';

/**
 * Product details page.
 *  - Buyers (/buyer/products/:id): photos, details, farmer, WhatsApp / e-mail contact, add to cart.
 *  - Farmers (/farmer/marketplace/:id): preview of exactly what buyers see.
 */
export default function ProductDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const p = usePath();
  const cart = useCart();
  const toast = useToast();
  const product = useApi(`/products/${id}`);
  const [photo, setPhoto] = useState(0);
  const [qty, setQty] = useState('');

  if (product.loading) return <Loading />;
  if (product.error) {
    return (
      <div>
        <Link to={p(user.role === 'BUYER' ? '/marketplace' : '/marketplace')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"><ArrowLeft className="h-4 w-4" />{t('Back')}</Link>
        <ErrorAlert message={product.error.includes('not found') ? 'This product is no longer available.' : product.error} />
      </div>
    );
  }
  const d = product.data;
  const isBuyer = user.role === 'BUYER';
  const isOwner = !isBuyer && user.role === 'FARMER';
  const c = d.contact;
  const av = AVAILABILITY[d.availability] || AVAILABILITY.AVAILABLE;
  const max = Number(d.quantityAvailable);
  const qtyNum = Number(qty);
  const qtyText = qty ? `${num(qty)} ${t(d.unit)}` : '';
  const canBuy = isBuyer && d.active && d.availability !== 'SOLD_OUT' && max > 0;

  return (
    <div>
      <Link to={p('/marketplace')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" />{t(isBuyer ? 'Back to marketplace' : 'Back to My Products')}
      </Link>
      {isOwner && (
        <div className="mb-4"><InfoAlert><Eye className="mr-1 inline h-4 w-4" /><b>{t('Buyer view preview.')}</b> {d.active ? t('This is how buyers see your product. Viewed {n} time(s).', { n: d.viewCount }) : t('This product is unpublished – buyers cannot see it yet.')}</InfoAlert></div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        {/* ---------- Photos ---------- */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <ProductImage name={d.images[photo]} alt={d.name} className="aspect-[4/3] w-full" />
          </div>
          {d.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {d.images.map((img, i) => (
                <button key={img} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === photo ? 'border-brand-600' : 'border-transparent'}`}>
                  <ProductImage name={img} alt="" className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Information ---------- */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {d.category && <Badge tone="green"><Tag className="mr-1 h-3 w-3" />{t(d.category)}</Badge>}
            <Badge tone={av.tone}>{av.label}</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{d.name}</h1>
          <p className="mt-3 text-3xl font-semibold text-brand-700">{money(d.pricePerUnit)} <span className="text-base font-normal text-slate-500">{t('per')}{' '}{t(d.unit)}</span></p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{t('Available quantity')}</p><p className="font-semibold text-slate-800">{num(d.quantityAvailable)} {t(d.unit)}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{t('Location')}</p><p className="flex items-center gap-1 font-semibold text-slate-800"><MapPin className="h-4 w-4 text-slate-400" />{d.location || c?.location || '—'}</p></div>
          </div>
          {d.description && <p className="mt-5 whitespace-pre-line text-slate-700">{d.description}</p>}
          {d.harvest && <p className="mt-2 text-sm text-slate-500">{t('Harvested')}{' '}{date(d.harvest.harvestDate)} · quality grade {d.harvest.qualityGrade}</p>}

          {/* ---------- Farmer & contact ---------- */}
          <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{t('Sold by')}</p>
            <p className="mt-1 flex items-center gap-2 text-lg font-semibold text-slate-900"><User className="h-5 w-5 text-brand-600" />{c?.farmerName || d.farmer.fullName}</p>
            {c?.location && <p className="flex items-center gap-1 text-sm text-slate-600"><MapPin className="h-4 w-4" />{c.location}</p>}

            {c && (c.whatsapp || c.email) ? (
              <>
                <label className="label mt-4" htmlFor="qty">{t('How much do you want?')}{' '}<span className="font-normal text-slate-400">{t('(included in your WhatsApp message)')}</span></label>
                <div className="flex items-center gap-2">
                  <input id="qty" type="number" min="0" step="any" className="input w-36" placeholder={`e.g. 50`} value={qty} onChange={(e) => setQty(e.target.value)} />
                  <span className="text-sm text-slate-500">{t(d.unit)}</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {c.whatsapp && (
                    <a href={whatsappLink(c.whatsapp, d.name, qtyText)} target="_blank" rel="noopener noreferrer"
                      className="btn bg-[#25D366] py-3 text-base text-white shadow-sm hover:bg-[#1ebe5b]">
                      <WhatsAppIcon className="h-5 w-5" />{t('Contact via WhatsApp')}
                    </a>
                  )}
                  {c.email && (
                    <a href={mailtoLink(c.email, d.name)} className="btn bg-sky-600 py-3 text-base text-white shadow-sm hover:bg-sky-700">
                      <EmailIcon className="h-5 w-5" />{t('Contact via Email')}
                    </a>
                  )}
                </div>
                <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('You talk directly with the farmer to agree on quantity, price and delivery. Never pay before you are sure of the offer.')}</p>
              </>
            ) : (
              <p className="mt-3 flex items-start gap-1.5 text-sm text-slate-500"><Info className="mt-0.5 h-4 w-4 shrink-0" />{t(d.active ? 'The farmer has not made contact details public. You can still place an order below.' : 'Contact options appear once the product is published.')}</p>
            )}
          </div>

          {/* ---------- Order through the platform ---------- */}
          {canBuy && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5">
              <div className="flex items-center gap-2">
                <button className="btn-secondary btn-sm" onClick={() => setQty(String(Math.max(1, (qtyNum || 1) - 1)))} aria-label={t('Less')}><Minus className="h-4 w-4" /></button>
                <span className="w-20 text-center text-sm">{qty ? `${num(qty)} ${t(d.unit)}` : `1 ${t(d.unit)}`}</span>
                <button className="btn-secondary btn-sm" onClick={() => setQty(String(Math.min(max, (qtyNum || 1) + 1)))} aria-label={t('More')}><Plus className="h-4 w-4" /></button>
              </div>
              <button className="btn-secondary" disabled={qty !== '' && (qtyNum <= 0 || qtyNum > max)}
                onClick={() => cart.add(d, qtyNum > 0 ? qtyNum : 1).then(() => toast(t('{name} added to cart', { name: d.name }))).catch((e) => toast(errorMessage(e), 'error'))}>
                <ShoppingCart className="h-4 w-4" />{t('Add to cart')}
              </button>
              {qty !== '' && qtyNum > max && <p className="w-full text-xs text-red-600">{t('Only')}{' '}{num(max)} {t(d.unit)} available.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
