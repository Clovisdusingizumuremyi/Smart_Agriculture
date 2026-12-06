import { Link } from 'react-router-dom';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  AlertTriangle, Bug, ClipboardList, Droplets, Gauge, LayoutDashboard, Map, Package, ShoppingCart, Sprout, Store, TrendingUp, Users, Wallet, Wheat,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApi } from '../utils/useApi';
import { Badge, EmptyState, ErrorAlert, Loading, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { CHART_COLORS, date, dateTime, label, money, num } from '../utils/format';

const toSeries = (obj = {}) => Object.entries(obj).map(([name, value]) => ({ name: label(name), value }));

function ChartCard({ title, children, action }) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-slate-800">{title}</h3>{action}</div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi('/dashboard');
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';

  if (loading) return <Loading />;
  if (error) return <ErrorAlert message={error} onRetry={reload} />;
  const d = data;

  return (
    <div>
      <PageHeader icon={LayoutDashboard} title={`${greeting}, ${user.fullName.split(' ')[0]}`} subtitle={`${label(user.role)} dashboard · ${new Date().toDateString()}`} />
      {user.role === 'BUYER' ? <BuyerDashboard d={d} /> : <OpsDashboard d={d} role={user.role} />}
    </div>
  );
}

function BuyerDashboard({ d }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Products available" value={d.availableProducts} icon={Store} />
        <StatCard label="My purchase requests" value={d.myOrders} icon={ShoppingCart} tone="blue" />
        <StatCard label="Total purchased" value={money(d.totalSpent)} icon={Wallet} tone="amber" />
      </div>
      <ChartCard title="Fresh on the marketplace" action={<Link to="/marketplace" className="text-sm font-medium text-brand-700">Browse all →</Link>}>
        {d.recentProducts.length === 0 ? <EmptyState title="No products listed yet" /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {d.recentProducts.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 p-4">
                <p className="font-medium text-slate-800">{p.name}</p>
                <p className="text-sm text-slate-500">{p.farmer.fullName} · {p.location}</p>
                <p className="mt-2 font-semibold text-brand-700">{money(p.pricePerUnit)} / {p.unit}</p>
                <p className="text-xs text-slate-500">{num(p.quantityAvailable)} {p.unit} available</p>
              </div>
            ))}
          </div>
        )}
      </ChartCard>
      <ChartCard title="My orders by status">
        {Object.keys(d.ordersByStatus).length === 0 ? <EmptyState title="No orders yet" /> : (
          <div className="flex flex-wrap gap-3">{Object.entries(d.ordersByStatus).map(([s, c]) => <div key={s} className="rounded-lg bg-slate-50 px-4 py-3"><Badge value={s} /> <span className="ml-2 font-semibold">{c}</span></div>)}</div>
        )}
      </ChartCard>
    </div>
  );
}

function OpsDashboard({ d, role }) {
  const fin = d.finance;
  const showFinance = !!fin;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {role === 'ADMIN' && <StatCard label="Registered users" value={d.totalUsers} icon={Users} tone="violet" hint={`${d.totalFarmers} farmers`} />}
        <StatCard label="Farms" value={d.totalFarms} icon={Map} hint={`${d.totalFields} fields`} />
        <StatCard label="Cultivated land" value={`${num(d.cultivatedHectares)} ha`} icon={Sprout} tone="green" />
        <StatCard label="Active plantings" value={d.activePlantings} icon={Sprout} tone="blue" hint={`${d.registeredCrops} crops in catalogue`} />
        <StatCard label="Total harvest" value={`${num(d.totalHarvestKg, 0)} kg`} icon={Wheat} tone="amber" />
        <StatCard label="Open disease reports" value={d.openDiseaseReports} icon={Bug} tone={d.openDiseaseReports ? 'red' : 'slate'} />
        <StatCard label="Water used" value={`${num(d.irrigation.totalWaterLiters / 1000)} m³`} icon={Droplets} tone="blue" hint={`${d.irrigation.pendingSchedules} pending schedules`} />
        {role !== 'AGRI_OFFICER' && <StatCard label="Open tasks" value={d.openTasks} icon={ClipboardList} tone="slate" />}
        {showFinance && <StatCard label="Revenue (12 mo)" value={money(fin.totalRevenue)} icon={TrendingUp} tone="green" />}
        {showFinance && <StatCard label="Expenses (12 mo)" value={money(fin.totalExpenses)} icon={Wallet} tone="amber" />}
        {showFinance && <StatCard label="Estimated profit" value={money(fin.profit)} icon={TrendingUp} tone={fin.profit >= 0 ? 'green' : 'red'} hint="Revenue − Expenses" />}
      </div>

      {d.lowStockInputs?.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <div><span className="font-medium">Low stock:</span> {d.lowStockInputs.map((i) => `${i.name} (${num(i.stockQuantity)} ${i.unit})`).join(', ')}. <Link to="/inputs" className="font-medium underline">Restock</Link></div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {showFinance ? (
          <div className="xl:col-span-2">
            <ChartCard title="Revenue vs expenses (monthly)" action={<Link to="/finance" className="text-sm font-medium text-brand-700">Details →</Link>}>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={fin.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1e6).toFixed(1)}M`} />
                  <Tooltip formatter={(v) => money(v)} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#16a34a" fill="#16a34a" fillOpacity={0.15} />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        ) : (
          <div className="xl:col-span-2">
            <ChartCard title="Harvest by crop (kg)">
              {d.harvestByCrop.length === 0 ? <EmptyState title="No harvests recorded" /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={d.harvestByCrop}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="crop" /><YAxis /><Tooltip formatter={(v) => `${num(v)} kg`} /><Bar dataKey="kg" fill="#16a34a" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>
        )}
        <ChartCard title="Active crops by growth stage">
          {Object.keys(d.plantingsByStage).length === 0 ? <EmptyState title="No active plantings" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={toSeries(d.plantingsByStage)} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {toSeries(d.plantingsByStage).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Soil moisture (latest)" action={<Link to="/soil" className="text-sm font-medium text-brand-700">Monitor →</Link>}>
          {d.sensors.length === 0 ? <EmptyState title="No sensors registered" /> : (
            <div className="space-y-4">
              {d.sensors.map((s) => (
                <div key={s.id}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-slate-700"><Gauge className="mr-1 inline h-4 w-4" />{s.field}</span>
                    <span className={s.moisture != null && s.moisture < s.threshold ? 'font-semibold text-red-600' : 'text-slate-600'}>{s.moisture != null ? `${num(s.moisture)}%` : 'No data'}</span></div>
                  <ProgressBar value={s.moisture ?? 0} />
                  <p className="mt-1 text-xs text-slate-400">Threshold {s.threshold}% · {dateTime(s.lastReadingAt)}</p>
                </div>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Upcoming harvests (30 days)" action={<Link to="/crops" className="text-sm font-medium text-brand-700">Crops →</Link>}>
          {d.upcomingHarvests.length === 0 ? <EmptyState title="Nothing due soon" /> : (
            <ul className="divide-y divide-slate-100">
              {d.upcomingHarvests.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div><p className="font-medium text-slate-800">{p.crop.name} {p.variety ? `(${p.variety.name})` : ''}</p><p className="text-xs text-slate-500">{p.field.farm.name} / {p.field.name}</p></div>
                  <span className="text-slate-600">{date(p.expectedHarvestDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard title="Recent pest & disease reports" action={<Link to="/diseases" className="text-sm font-medium text-brand-700">All →</Link>}>
          {d.recentDiseaseReports.length === 0 ? <EmptyState title="No reports" /> : (
            <ul className="divide-y divide-slate-100">
              {d.recentDiseaseReports.map((r) => (
                <li key={r.id} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2"><p className="truncate font-medium text-slate-800">{r.title}</p><Badge value={r.status} /></div>
                  <p className="text-xs text-slate-500">{r.field.farm.name} / {r.field.name} · <Badge value={r.severity} /></p>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      {(d.myTasks?.length > 0 || d.inputStock) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {d.myTasks?.length > 0 && (
            <ChartCard title="My open tasks" action={<Link to="/tasks" className="text-sm font-medium text-brand-700">Tasks →</Link>}>
              <ul className="divide-y divide-slate-100">
                {d.myTasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div><p className="font-medium text-slate-800">{t.title}</p><p className="text-xs text-slate-500">{t.farm.name}{t.dueDate && ` · due ${date(t.dueDate)}`}</p></div>
                    <Badge value={t.status} />
                  </li>
                ))}
              </ul>
            </ChartCard>
          )}
          {d.inputStock && (
            <ChartCard title="Fertilizer & pesticide stock" action={<Link to="/inputs" className="text-sm font-medium text-brand-700"><Package className="inline h-4 w-4" /> Store →</Link>}>
              {d.inputStock.length === 0 ? <EmptyState title="No inputs registered" /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={d.inputStock} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                    <Tooltip /><Legend />
                    <Bar dataKey="stock" name="In stock" fill="#16a34a" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="reorderLevel" name="Reorder level" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          )}
        </div>
      )}

      {role === 'ADMIN' && (
        <ChartCard title="Users by role">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={toSeries(d.usersByRole)}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" name="Users" fill="#8b5cf6" radius={[4, 4, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}
