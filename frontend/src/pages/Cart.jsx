import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2 } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../components/Toast';
import { ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, PageHeader, Spinner } from '../components/ui';
import { PAYMENT_METHODS, label, money, num } from '../utils/format';
import { t } from '../i18n';

/** Buyer cart & checkout (/buyer/cart). Items from different farmers become separate orders. */
export default function Cart() {
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ deliveryAddress: user.location || '', buyerPhone: user.phone || '', paymentMethod: 'MOBILE_MONEY', message: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const byFarmer = cart.items.reduce((acc, i) => { (acc[i.farmerName] = acc[i.farmerName] || []).push(i); return acc; }, {});
  const invalid = cart.items.some((i) => !(Number(i.quantity) > 0) || Number(i.quantity) > Number(i.max));

  const checkout = async () => {
    const e = {};
    if (!form.deliveryAddress.trim()) e.deliveryAddress = 'Delivery address is required';
    setErrors(e);
    if (Object.keys(e).length || invalid) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/orders/checkout', { ...form, items: cart.items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity) })) });
      cart.reload(); // ordered products were removed from the cart by the server
      toast(`${data.length} order${data.length > 1 ? 's' : ''} placed. The farmer${data.length > 1 ? 's' : ''} will confirm soon.`);
      navigate('/buyer/orders');
    } catch (err) {
      setError(errorMessage(err));
      setErrors(fieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  if (cart.count === 0) {
    return (
      <div>
        <PageHeader icon={ShoppingCart} title={t('Cart')} />
        <div className="card"><EmptyState title={t('Your cart is empty')} text="Browse the marketplace and add products." action={<Link to="/buyer/marketplace" className="btn-primary">{t('Go to marketplace')}</Link>} /></div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader icon={ShoppingCart} title={t('Cart')} subtitle={`${cart.count} product${cart.count > 1 ? 's' : ''} from ${Object.keys(byFarmer).length} farmer${Object.keys(byFarmer).length > 1 ? 's' : ''}`}
        actions={<button className="btn-secondary" onClick={() => setConfirmClear(true)}><Trash2 className="h-4 w-4" />{t('Empty cart')}</button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {Object.entries(byFarmer).map(([farmer, items]) => (
            <div key={farmer} className="card overflow-hidden">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700">{t('Sold by')}{' '}{farmer}</div>
              <ul className="divide-y divide-slate-100">
                {items.map((i) => {
                  const bad = !(Number(i.quantity) > 0) || Number(i.quantity) > Number(i.max);
                  return (
                    <li key={i.productId} className="flex flex-wrap items-center gap-3 p-4">
                      <div className="min-w-0 flex-1"><p className="font-medium text-slate-800">{i.name}</p><p className="text-xs text-slate-500">{money(i.pricePerUnit)} / {t(i.unit)} · max {num(i.max)} {t(i.unit)}</p></div>
                      <div>
                        <input type="number" min="0.01" max={i.max} step="any" className={`input w-28 text-center ${bad ? 'input-error' : ''}`} value={i.quantity}
                          onChange={(e) => cart.update(i.productId, e.target.value)} aria-label={`Quantity of ${i.name}`} />
                        {bad && <p className="mt-1 text-xs text-red-600">1 – {num(i.max)}</p>}
                      </div>
                      <p className="w-32 text-right font-semibold">{money(Number(i.pricePerUnit) * Number(i.quantity || 0))}</p>
                      <button className="btn-ghost text-red-600" onClick={() => cart.remove(i.productId)} aria-label={`Remove ${i.name}`}><Trash2 className="h-4 w-4" /></button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="card h-fit space-y-4 p-5">
          <h3 className="font-semibold">{t('Checkout')}</h3>
          <ErrorAlert message={error} />
          <div>
            <label className="label" htmlFor="addr">{t('Delivery address')}{' '}<span className="text-red-500">*</span></label>
            <input id="addr" className={`input ${errors.deliveryAddress ? 'input-error' : ''}`} value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} />
            {errors.deliveryAddress && <p className="mt-1 text-xs text-red-600">{errors.deliveryAddress}</p>}
          </div>
          <div><label className="label" htmlFor="ph">{t('Contact phone')}</label><input id="ph" className="input" value={form.buyerPhone} onChange={(e) => setForm({ ...form, buyerPhone: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="pm">{t('Payment method')}</label>
            <select id="pm" className="input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{label(m)}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">{t(form.paymentMethod === 'CASH_ON_DELIVERY' ? 'Pay the farmer when the order is delivered.' : 'You pay online after the farmer accepts the order.')}</p>
          </div>
          <div><label className="label" htmlFor="msg">{t('Message to farmer(s)')}</label><textarea id="msg" rows={2} className="input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-4"><span className="text-slate-600">{t('Total')}</span><span className="text-xl font-semibold text-slate-900">{money(cart.total)}</span></div>
          {Object.keys(byFarmer).length > 1 && <InfoAlert>{t('Your cart contains products from several farmers, so one order will be created per farmer.')}</InfoAlert>}
          <button className="btn-primary w-full py-2.5" disabled={busy || invalid} onClick={checkout}>{busy && <Spinner className="h-4 w-4 text-white" />}{t('Place order')}</button>
        </div>
      </div>
      <ConfirmDialog open={confirmClear} title={t('Empty cart?')} message="All products will be removed from your cart." confirmText="Empty cart"
        onConfirm={() => { cart.clear(); setConfirmClear(false); }} onClose={() => setConfirmClear(false)} />
    </div>
  );
}
