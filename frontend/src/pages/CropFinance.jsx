import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, Droplets, Package, Plus, Receipt, Sprout, Trash2, Wallet, Wheat } from 'lucide-react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useApi } from '../utils/useApi';
import { usePath } from '../utils/paths';
import { useCrud } from '../components/useCrud';
import FormModal from '../components/FormModal';
import { Badge, ConfirmDialog, EmptyState, ErrorAlert, InfoAlert, Loading, PageHeader, StatCard } from '../components/ui';
import { CHART_COLORS, date, label, money, num, today } from '../utils/format';
import { t } from '../i18n';

/** Costs recorded by hand for a crop. Fertilizer/pesticide use and irrigation are added automatically. */
const CROP_COST_CATEGORIES = ['SEEDS', 'LABOR', 'TRANSPORT', 'EQUIPMENT', 'FERTILIZER', 'PESTICIDE', 'IRRIGATION', 'OTHER'];
const SOURCE = {
  EXPENSE: { label: 'Recorded by you', tone: 'slate', icon: Receipt },
  INPUT: { label: 'Fertilizer / pesticide used', tone: 'green', icon: Package },
  IRRIGATION: { label: 'Irrigation', tone: 'blue', icon: Droplets },
};

/**
 * Profit or loss of one crop planting (/farmer/crops/:id/finance): every cost from planting to harvest,
 * every sale of the harvest, and the result.
 */
export default function CropFinance() {
  const { id } = useParams();
  const p = usePath();
  const st = useApi(`/plantings/${id}/finance`);
  const crud = useCrud(st.reload);
  const [sale, setSale] = useState(false);

  if (st.loading) return <Loading />;
  if (st.error) return <ErrorAlert message={st.error} onRetry={st.reload} />;
  const d = st.data;
  const loss = d.result === 'LOSS';
  const color = loss ? 'text-red-700' : d.result === 'BREAK_EVEN' ? 'text-slate-700' : 'text-brand-700';
  const pie = d.costsByCategory.map((c) => ({ name: label(c.category), value: Number(c.amount) }));

  return (
    <div>
      <Link to={p('/crops')} className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"><ArrowLeft className="h-4 w-4" />{t('Back to crops')}</Link>
      <PageHeader icon={Wallet} title={`${t(d.crop)}${d.variety ? ` (${d.variety})` : ''} · ${d.season || ''}`}
        subtitle={`${d.farm} / ${d.field} · ${t('Planted')} ${date(d.plantingDate)}`}
        actions={<>
          <button className="btn-secondary" onClick={() => setSale(true)}><Wheat className="h-4 w-4" />{t('Record sale')}</button>
          <button className="btn-primary" onClick={() => crud.setForm({ mode: 'create' })}><Plus className="h-4 w-4" />{t('Record cost')}</button>
        </>} />

      <div className="mb-6 grid gap-4 lg:grid-cols-5">
        <div className={`card flex flex-col justify-center border-2 p-6 lg:col-span-2 ${loss ? 'border-red-200 bg-red-50' : 'border-brand-200 bg-brand-50'}`}>
          <p className={`text-sm font-semibold uppercase tracking-wide ${color}`}>{t(loss ? 'Loss' : d.result === 'BREAK_EVEN' ? 'Break-even' : 'Profit')}</p>
          <p className={`mt-1 text-4xl font-bold tabular-nums ${color}`}>{money(Math.abs(Number(d.profit)))}</p>
          <p className="mt-2 text-sm text-slate-600">{t('Revenue')} {money(d.revenue)} − {t('Total costs')} {money(d.totalCost)}</p>
          {d.status === 'ACTIVE' && <p className="mt-2 text-xs text-amber-700">{t('This crop is still growing: the result will change as you record more costs and sales.')}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4 lg:col-span-3">
          <StatCard label="Total costs" value={money(d.totalCost)} icon={Receipt} tone="amber" />
          <StatCard label="Revenue" value={money(d.revenue)} icon={Wallet} />
          <StatCard label="Harvested" value={`${num(d.harvestedKg, 0)} kg`} icon={Wheat} tone="blue" hint={d.expectedYieldKg ? t('Expected {n} kg', { n: num(d.expectedYieldKg, 0) }) : undefined} />
          <StatCard label="Cost per kg" value={d.costPerKg != null ? money(d.costPerKg) : '—'} icon={Sprout} tone="violet"
            hint={d.costPerKg != null ? t('Sell above this price to make a profit') : t('Shown after harvest')} />
        </div>
      </div>

      <div className="mb-4"><InfoAlert>{t('Fertilizers and pesticides applied to this crop and irrigation costs on its field are counted automatically. Record here everything else you spend on this crop: seeds, labour (land preparation, planting, weeding, harvesting), transport, equipment hire...')}</InfoAlert></div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="border-b border-slate-200 px-5 py-4"><h3 className="font-semibold">{t('All costs from planting to harvest')}</h3></div>
          {d.costs.length === 0 ? <EmptyState title={t('No costs recorded yet')} text="Use “Record cost” to add seeds, labour, transport and other costs of this crop." /> : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50"><tr><th className="th">{t('Date')}</th><th className="th">{t('Category')}</th><th className="th">{t('Description')}</th><th className="th">{t('Source')}</th><th className="th text-right">{t('Amount')}</th><th className="th" /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {d.costs.map((c, i) => {
                    const src = SOURCE[c.source];
                    return (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="td">{date(c.date)}</td>
                        <td className="td">{label(c.category)}</td>
                        <td className="td whitespace-normal">{c.description || '—'}</td>
                        <td className="td"><Badge tone={src.tone}><src.icon className="mr-1 h-3 w-3" />{t(src.label)}</Badge></td>
                        <td className="td text-right font-medium tabular-nums">{money(c.amount)}</td>
                        <td className="td">{c.expenseId && <button className="btn-ghost text-red-600" title={t('Delete')} onClick={() => crud.setConfirm({ url: `/expenses/${c.expenseId}`, message: 'Delete this expense?' })}><Trash2 className="h-4 w-4" /></button>}</td>
                      </tr>
                    );
                  })}
                  {Number(d.marketplaceCommission) > 0 && (
                    <tr><td className="td" /><td className="td">{t('Marketplace Fee')}</td><td className="td">{t('Marketplace commission')}</td><td className="td" /><td className="td text-right font-medium">{money(d.marketplaceCommission)}</td><td /></tr>
                  )}
                </tbody>
                <tfoot><tr className="bg-slate-50"><td className="td font-semibold" colSpan={4}>{t('Total costs')}</td><td className="td text-right font-bold tabular-nums">{money(d.totalCost)}</td><td /></tr></tfoot>
              </table>
            </div>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-semibold">{t('Costs by category')}</h3>
          {pie.length === 0 ? <EmptyState title={t('No costs recorded yet')} /> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>{pie.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip formatter={(v) => money(v)} /><Legend /></PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4"><h3 className="font-semibold">{t('Sales of this crop')}</h3></div>
        {d.sales.length === 0 ? <EmptyState title={t('No sales yet')} text="Sales through the marketplace are added automatically. Record direct sales with “Record sale”." /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50"><tr><th className="th">{t('Date')}</th><th className="th">{t('Buyer')}</th><th className="th">{t('Product')}</th><th className="th">{t('Quantity')}</th><th className="th">{t('Unit price')}</th><th className="th">{t('Source')}</th><th className="th text-right">{t('Total')}</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {d.sales.map((s) => (
                  <tr key={s.id}><td className="td">{date(s.date)}</td><td className="td">{s.buyerName}</td><td className="td">{s.productName}</td><td className="td">{num(s.quantity)}</td>
                    <td className="td">{money(s.unitPrice)}</td><td className="td"><Badge tone={s.marketplace ? 'blue' : 'slate'}>{t(s.marketplace ? 'Marketplace' : 'Direct sale')}</Badge></td>
                    <td className="td text-right font-medium">{money(s.totalAmount)}</td></tr>
                ))}
              </tbody>
              <tfoot><tr className="bg-slate-50"><td className="td font-semibold" colSpan={6}>{t('Revenue')}</td><td className="td text-right font-bold">{money(d.revenue)}</td></tr></tfoot>
            </table>
          </div>
        )}
      </div>

      <FormModal open={!!crud.form} title={t('Record a cost for this crop')} url="/expenses" onClose={() => crud.setForm(null)} onSaved={st.reload}
        initial={{ expenseDate: today(), category: 'LABOR' }} transform={(v) => ({ ...v, plantingId: Number(id), season: d.season })}
        fields={[
          { name: 'category', label: 'Category', type: 'select', required: true, options: CROP_COST_CATEGORIES.map((c) => ({ value: c, label: label(c) })) },
          { name: 'amount', label: 'Amount (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'expenseDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'description', label: 'Description', placeholder: 'e.g. Weeding - 6 workers x 2 days', full: true },
        ]}>
        <p className="mb-3 text-xs text-slate-500">{t('Do not record fertilizer or pesticide that you apply through the Fertilizers & Pesticides page: it is already counted.')}</p>
      </FormModal>
      <FormModal open={sale} title={t('Record a sale of this crop')} url="/sales" onClose={() => setSale(false)} onSaved={st.reload}
        initial={{ saleDate: today(), productName: d.crop }} transform={(v) => ({ ...v, plantingId: Number(id) })}
        fields={[
          { name: 'productName', label: 'Product name', required: true },
          { name: 'buyerName', label: 'Buyer', required: true },
          { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
          { name: 'unitPrice', label: 'Unit price (RWF)', type: 'number', required: true, min: 0.01 },
          { name: 'saleDate', label: 'Date', type: 'date', required: true, max: today() },
          { name: 'notes', label: 'Notes', type: 'textarea' },
        ]} />
      <ConfirmDialog open={!!crud.confirm} message={crud.confirm?.message} busy={crud.busy} onConfirm={crud.remove} onClose={() => crud.setConfirm(null)} />
    </div>
  );
}
