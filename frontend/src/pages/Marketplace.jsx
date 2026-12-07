import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Phone, ShoppingCart, Eye, EyeOff, ImagePlus, Pencil, Plus, Settings2, Store, Trash2, Upload } from 'lucide-react';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { useCrud } from '../components/useCrud';
import { useToast } from '../components/Toast';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, Loading, Modal, PageHeader, Spinner, StatCard } from '../components/ui';
import { AVAILABILITY, EmailIcon, PRICE_UNITS, PRODUCT_CATEGORIES, ProductImage, WhatsAppIcon } from '../components/ProductMedia';
import { date, dateTime, enumOptions, money, num } from '../utils/format';
import { t } from '../i18n';

const MAX_PHOTOS = 5;

/** Farmer "My Products": add, edit, photograph, publish/unpublish and track listings (/farmer/marketplace). */
export default function Marketplace() {
  const { user } = useAuth();
  const toast = useToast();
  const mine = useApi('/products', { initial: [] });
  const interest = useApi('/products/cart-interest', { initial: [] });
  const inCart = Object.fromEntries(interest.data.map((r) => [r.productId, r]));
  const me = useApi('/auth/me');
  const harvests = useApi('/harvests', { initial: [] });
  const crud = useCrud(mine.reload);
  const [photos, setPhotos] = useState(null);
  const [avail, setAvail] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const d = mine.data;
  const profile = me.data || user;
  const whatsapp = profile.whatsappNumber || profile.phone;
  const email = profile.contactEmail || profile.email;

  const publish = async (p, value) => {
    setBusyId(p.id);
    try {
      await api.patch(`/products/${p.id}/publish?value=${value}`);
      toast(value ? `"${p.name}" is now visible on the marketplace` : `"${p.name}" was unpublished`);
      mine.reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally { setBusyId(null); }
  };

  return (
    <div>
      <PageHeader icon={Store} title={t('My Products')} subtitle="Add your products, publish them on the marketplace and let buyers contact you directly"
        actions={<button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Add product')}</button>} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Published" value={d.filter((p) => p.active).length} icon={Eye} />
        <StatCard label="Drafts" value={d.filter((p) => !p.active).length} icon={EyeOff} tone="slate" />
        <StatCard label="Sold out" value={d.filter((p) => p.availability === 'SOLD_OUT').length} tone="red" />
        <StatCard label="In buyers' carts" value={interest.data.reduce((s, r) => s + r.buyerCount, 0)} icon={ShoppingCart} tone="violet"
          hint={t('{n} products · {value}', { n: interest.data.length, value: money(interest.data.reduce((s, r) => s + Number(r.potentialValue), 0)) })} />
      </div>

      {/* How buyers contact you */}
      <div className="card mb-6 flex flex-col gap-4 p-5 md:flex-row md:items-center">
        <div className="flex-1">
          <p className="font-semibold text-slate-800">{t('How buyers contact you')}</p>
          <p className="text-sm text-slate-500">{t('These details come from your profile and are shown on all your published products.')}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className={`flex items-center gap-1.5 rounded-lg px-3 py-2 ${profile.showWhatsapp ? 'bg-[#25D366]/10 text-[#128C7E]' : 'bg-slate-100 text-slate-400 line-through'}`}><WhatsAppIcon className="h-4 w-4" />{whatsapp || 'No number'}</span>
          <span className={`flex items-center gap-1.5 rounded-lg px-3 py-2 ${profile.showEmail ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-400 line-through'}`}><EmailIcon className="h-4 w-4" />{email}</span>
        </div>
        <Link to="/farmer/profile" className="btn-secondary"><Settings2 className="h-4 w-4" />{t('Contact settings')}</Link>
      </div>
      {!profile.showWhatsapp && !profile.showEmail && <div className="mb-6"><InfoAlert tone="amber">{t('Both contact methods are hidden, so you cannot publish products. Turn on WhatsApp or e-mail in Contact settings.')}</InfoAlert></div>}

      {/* Buyers who have this farmer's products in their cart */}
      <div className="card mb-6 overflow-hidden" id="cart-interest">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-slate-900"><ShoppingCart className="h-5 w-5 text-violet-600" />{t("Products in buyers' carts")}</h2>
            <p className="text-sm text-slate-500">{t('Buyers who added your products to their cart but have not ordered yet. Contact them to close the sale.')}</p>
          </div>
          <button className="btn-ghost btn-sm" onClick={interest.reload}>{t('Refresh')}</button>
        </div>
        {interest.loading ? <Loading /> : interest.data.length === 0 ? (
          <EmptyState title={t("No products in buyers' carts yet")} text="You will be notified when a buyer adds one of your products to their cart." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50"><tr>
                <th className="th">{t('Product')}</th><th className="th">{t('Buyer')}</th><th className="th">{t('Phone')}</th><th className="th">{t('Location')}</th>
                <th className="th">{t('Quantity')}</th><th className="th">{t('Value')}</th><th className="th">{t('Added')}</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {interest.data.flatMap((r) => r.buyers.map((b, i) => (
                  <tr key={`${r.productId}-${i}`} className="hover:bg-slate-50">
                    <td className="td font-medium">{r.productName}</td>
                    <td className="td">{b.buyerName}</td>
                    <td className="td">{b.buyerPhone ? <a href={`tel:${b.buyerPhone}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline"><Phone className="h-3.5 w-3.5" />{b.buyerPhone}</a> : '—'}</td>
                    <td className="td">{b.buyerLocation || '—'}</td>
                    <td className="td">{num(b.quantity)} {t(r.unit)}</td>
                    <td className="td font-medium">{money(Number(b.quantity) * Number(r.pricePerUnit))}</td>
                    <td className="td text-slate-500">{dateTime(b.updatedAt || b.addedAt)}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ErrorAlert message={mine.error} onRetry={mine.reload} />
      {mine.loading ? <Loading /> : d.length === 0 ? (
        <div className="card"><EmptyState title={t('No products yet')} text="Add your first product, upload photos and publish it to the marketplace."
          action={<button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Add product')}</button>} /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {d.map((p) => {
            const av = AVAILABILITY[p.availability] || AVAILABILITY.AVAILABLE;
            return (
              <div key={p.id} className="card flex flex-col overflow-hidden">
                <button className="relative" onClick={() => setPhotos(p)} title={t('Manage photos')}>
                  <ProductImage name={p.images?.[0]} alt={p.name} className="h-44 w-full" />
                  <span className="absolute left-2 top-2 flex gap-1">
                    <Badge tone={p.active ? 'green' : 'slate'}>{t(p.active ? 'Published' : 'Draft')}</Badge>
                    <Badge tone={av.tone}>{av.label}</Badge>
                  </span>
                  <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"><Camera className="h-3.5 w-3.5" />{p.images?.length || 0}/{MAX_PHOTOS}</span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{p.name}</p><p className="text-xs text-slate-500">{p.category ? t(p.category) : t('No category')} · {p.location || t('No location')}</p></div>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500" title={t('Views by buyers')}><Eye className="h-3.5 w-3.5" />{p.viewCount || 0}</span>
                  </div>
                  <p className="mt-2 text-lg font-semibold text-brand-700">{money(p.pricePerUnit)}<span className="text-sm font-normal text-slate-500"> / {t(p.unit)}</span></p>
                  <p className="text-sm text-slate-600">{num(p.quantityAvailable)} {t(p.unit)} {t('available')}</p>
                  {inCart[p.id] && (
                    <a href="#cart-interest" className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                      <ShoppingCart className="h-3.5 w-3.5" />{t(inCart[p.id].buyerCount === 1 ? 'In 1 buyer cart' : 'In {n} buyer carts', { n: inCart[p.id].buyerCount })} · {num(inCart[p.id].totalQuantity)} {t(p.unit)}
                    </a>
                  )}
                  <p className="mt-1 text-xs text-slate-400">{t('Updated')}{' '}{date(p.updatedAt)}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    <button className={p.active ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'} disabled={busyId === p.id} onClick={() => publish(p, !p.active)}>
                      {busyId === p.id ? <Spinner className="h-4 w-4" /> : p.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{t(p.active ? 'Unpublish' : 'Publish')}
                    </button>
                    <button className="btn-secondary btn-sm" onClick={() => setAvail(p)}>{t('Availability')}</button>
                    <Link to={`/farmer/marketplace/${p.id}`} className="btn-ghost btn-sm" title={t('See it as a buyer')}>{t('Preview')}</Link>
                    <div className="ml-auto flex">
                      <button className="btn-ghost" title={t('Photos')} onClick={() => setPhotos(p)}><ImagePlus className="h-4 w-4" /></button>
                      <button className="btn-ghost" title={t('Edit')} onClick={() => crud.setForm({ mode: 'edit', row: p })}><Pencil className="h-4 w-4" /></button>
                      <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/products/${p.id}`, message: `Delete "${p.name}"? Products that already have orders can only be unpublished.` })}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FormModal open={!!crud.form} size="lg" title={crud.form?.mode === 'edit' ? 'Edit product' : 'Add product'}
        url={crud.form?.mode === 'edit' ? `/products/${crud.form.row.id}` : '/products'} method={crud.form?.mode === 'edit' ? 'put' : 'post'}
        initial={crud.form?.row ? { ...crud.form.row, harvestId: crud.form.row.harvest?.id ?? '' } : { unit: 'kg', location: user.location, availability: 'AVAILABLE' }}
        transform={(v) => ({ ...v, active: crud.form?.mode === 'edit' ? crud.form.row.active : false })}
        onClose={() => crud.setForm(null)}
        onSaved={(saved) => { mine.reload(); if (crud.form?.mode === 'create') { setPhotos(saved); toast('Product saved as a draft. Add photos, then publish it.'); } }}
        fields={[
          { name: 'name', label: 'Product name', required: true, full: true, placeholder: 'e.g. Irish Potatoes (Kinigi)' },
          { name: 'category', label: 'Product category', type: 'select', required: true, options: PRODUCT_CATEGORIES.map((v) => ({ value: v, label: t(v) })) },
          { name: 'location', label: 'Product location', required: true, placeholder: 'e.g. Kinigi, Musanze' },
          { name: 'pricePerUnit', label: 'Price (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'unit', label: 'Price unit', type: 'select', required: true, options: PRICE_UNITS.map((u) => ({ value: u, label: `per ${u}` })) },
          { name: 'quantityAvailable', label: 'Available quantity', type: 'number', required: true, min: 0, help: 'In the price unit (e.g. number of bags)' },
          { name: 'availability', label: 'Availability', type: 'select', options: enumOptions(['AVAILABLE', 'LIMITED', 'SOLD_OUT']).map((o) => ({ ...o, label: AVAILABILITY[o.value].label })) },
          { name: 'description', label: 'Product description', type: 'textarea', required: true, placeholder: 'Variety, quality, packaging, how buyers can collect or receive it...' },
          { name: 'harvestId', label: 'From harvest (optional)', type: 'select', placeholder: 'Not linked', full: true,
            options: harvests.data.map((h) => ({ value: h.id, label: `${t(h.planting.crop.name)} · ${date(h.harvestDate)} · ${num(h.quantityKg)} kg` })) },
        ]}>
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <p className="mb-2 font-medium text-slate-700">{t('Contact details (from your profile)')}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div><label className="label" htmlFor="wa">{t('WhatsApp phone number')}</label><input id="wa" className="input" value={whatsapp || ''} disabled /></div>
            <div><label className="label" htmlFor="em">{t('Email address')}</label><input id="em" className="input" value={email || ''} disabled /></div>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t('Change these or hide them from buyers in')}{' '}<Link to="/farmer/profile" className="text-brand-700 underline">{t('Profile → Contact settings')}</Link>.</p>
        </div>
        {crud.form?.mode === 'create' && <p className="mb-4 text-xs text-slate-500">{t('The product is saved as a draft. You can then upload photos and publish it.')}</p>}
      </FormModal>

      {photos && <PhotoManager product={d.find((x) => x.id === photos.id) || photos} onClose={() => setPhotos(null)} onChanged={mine.reload} onPublish={publish} />}
      {avail && <FormModal open title={`Availability · ${avail.name}`} url={`/products/${avail.id}/availability`} method="patch"
        initial={{ availability: avail.availability, quantityAvailable: avail.quantityAvailable }} onClose={() => setAvail(null)} onSaved={mine.reload}
        fields={[
          { name: 'availability', label: 'Status', type: 'select', required: true, options: Object.entries(AVAILABILITY).map(([value, a]) => ({ value, label: a.label })) },
          { name: 'quantityAvailable', label: `Available quantity (${t(avail.unit)})`, type: 'number', min: 0, help: 'Setting 0 marks the product as sold out' },
        ]} />}
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}

function PhotoManager({ product, onClose, onChanged, onPublish }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const images = product.images || [];

  const upload = async (fileList) => {
    const list = [...fileList].slice(0, MAX_PHOTOS - images.length);
    setBusy(true); setError('');
    try {
      for (const f of list) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) throw new Error(`${f.name}: only JPEG, PNG or WEBP photos are allowed`);
        if (f.size > 5 * 1024 * 1024) throw new Error(`${f.name}: photo must be smaller than 5 MB`);
        const fd = new FormData();
        fd.append('file', f);
        await api.post(`/products/${product.id}/images`, fd);
      }
      toast(`${list.length} photo${list.length > 1 ? 's' : ''} uploaded`);
    } catch (e) {
      setError(e.response ? errorMessage(e) : e.message);
    } finally {
      setBusy(false);
      onChanged();
    }
  };

  const remove = async (name) => {
    setBusy(true);
    try { await api.delete(`/products/${product.id}/images/${name}`); onChanged(); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  return (
    <Modal open title={`Photos · ${product.name}`} onClose={onClose}>
      <ErrorAlert message={error} />
      <p className="mb-3 text-sm text-slate-500">{t('Up to')}{' '}{MAX_PHOTOS} photos. The first photo is the cover shown on the marketplace. Clear, well-lit photos get more buyers.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <div key={img} className="relative overflow-hidden rounded-lg border border-slate-200">
            <ProductImage name={img} alt={`${product.name} ${i + 1}`} className="h-32 w-full" />
            {i === 0 && <span className="absolute left-1.5 top-1.5"><Badge tone="green">{t('Cover')}</Badge></span>}
            <button className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-red-600 shadow hover:bg-white" onClick={() => remove(img)} disabled={busy} aria-label={t('Remove photo')}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        {images.length < MAX_PHOTOS && (
          <label className="flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-brand-400">
            {busy ? <Spinner /> : <Upload className="h-6 w-6" />}<span className="mt-1">{t(busy ? 'Uploading...' : 'Add photos')}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
          </label>
        )}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        {!product.active && images.length > 0 && <button className="btn-primary" onClick={async () => { await onPublish(product, true); onClose(); }}><Eye className="h-4 w-4" />{t('Publish now')}</button>}
        <button className="btn-secondary" onClick={onClose}>{t('Done')}</button>
      </div>
    </Modal>
  );
}
