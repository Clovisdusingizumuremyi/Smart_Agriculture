import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard, Package, ShoppingCart, Store, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useApi } from '../utils/useApi';
import { Badge, EmptyState, ErrorAlert, Loading, StatCard } from '../components/ui';
import { dateTime, money, num } from '../utils/format';
import { ProductCard } from './BuyerMarketplace';
import { t } from '../i18n';

/** Buyer home (/buyer/dashboard). */
export default function BuyerHome() {
  const { user } = useAuth();
  const cart = useCart();
  const { data: d, loading, error, reload } = useApi('/dashboard');
  if (loading) return <Loading />;
  if (error) return <ErrorAlert message={error} onRetry={reload} />;

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 to-emerald-600 p-6 text-white sm:p-8">
        <p className="text-sm text-brand-100">{t('Welcome back')}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{user.fullName}</h1>
        <p className="mt-2 max-w-xl text-brand-50/90">{t('Fresh produce directly from farmers.')}{' '}{t('{n} products are available today.', { n: d.availableProducts })}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/buyer/marketplace" className="btn bg-white text-brand-800 hover:bg-brand-50"><Store className="h-4 w-4" />{t('Browse marketplace')}</Link>
          {cart.count > 0 && <Link to="/buyer/cart" className="btn border border-white/40 text-white hover:bg-white/10"><ShoppingCart className="h-4 w-4" />{t('Cart (')}{cart.count})</Link>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Products available" value={d.availableProducts} icon={Store} />
        <StatCard label="Active orders" value={d.activeOrders} icon={Package} tone="blue" />
        <StatCard label="Awaiting payment" value={d.awaitingPayment} icon={CreditCard} tone={d.awaitingPayment ? 'amber' : 'slate'} />
        <StatCard label="Total purchased" value={money(d.totalSpent)} icon={Wallet} tone="violet" />
      </div>

      {d.awaitingPayment > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>{d.awaitingPayment} accepted order(s) are waiting for your payment.</span>
          <Link to="/buyer/orders" className="btn-primary btn-sm">{t('Pay now')}</Link>
        </div>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">{t('Fresh on the marketplace')}</h2><Link to="/buyer/marketplace" className="flex items-center gap-1 text-sm font-medium text-brand-700">{t('See all')}{' '}<ArrowRight className="h-4 w-4" /></Link></div>
        {d.recentProducts.length === 0 ? <div className="card"><EmptyState title={t('No products listed yet')} /></div> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{d.recentProducts.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">{t('Recent orders')}</h2><Link to="/buyer/orders" className="flex items-center gap-1 text-sm font-medium text-brand-700">{t('Purchase history')}{' '}<ArrowRight className="h-4 w-4" /></Link></div>
        {d.recentOrders.length === 0 ? <div className="card"><EmptyState title={t('No orders yet')} text="Add products to your cart and place your first order." /></div> : (
          <div className="card divide-y divide-slate-100">
            {d.recentOrders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div><p className="font-medium text-slate-800">{t('Order #')}{o.id} · {o.farmer.fullName}</p><p className="text-xs text-slate-500">{o.items.map((i) => `${num(i.quantity)} ${t(i.unit)} ${i.productName}`).join(', ')} · {dateTime(o.createdAt)}</p></div>
                <div className="flex items-center gap-2"><span className="font-semibold">{money(o.totalAmount)}</span><Badge value={o.status} /></div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
