import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
  XCircle,
} from 'lucide-react';
import { formatINR } from '../../types';
import SafeImage from '../SafeImage';
import { DashboardData } from './adminUtils';

interface Props {
  dashboard: DashboardData | null;
  onNavigateTab: (tab: string) => void;
}

export function AdminDashboardTab({ dashboard, onNavigateTab }: Props) {
  const [chartPeriod, setChartPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  if (!dashboard) {
    return (
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-10 text-center text-sm text-[#6B574C]">
        Loading live database analytics...
      </div>
    );
  }

  const series = dashboard.charts?.[chartPeriod] ?? [];
  const maxVal = Math.max(100, ...series.map((s) => s.value));
  const maxCatRev = Math.max(1, ...Object.values(dashboard.revenueByCategory));

  const kpis = [
    { label: 'Total Revenue', val: formatINR(dashboard.stats.totalRevenue), icon: IndianRupee, tone: 'text-[#7A1215] bg-[#FAF0F0]' },
    { label: 'Total Orders', val: dashboard.stats.totalOrders, icon: ShoppingBag, tone: 'text-[#8C6414] bg-[#FCF6E8]' },
    { label: 'Total Products', val: dashboard.stats.totalProducts, icon: Package, tone: 'text-[#231916] bg-[#F3EFE8]' },
    { label: 'Total Customers', val: dashboard.stats.totalCustomers, icon: Users, tone: 'text-[#1F5673] bg-[#EEF5F8]' },
    { label: 'Pending Orders', val: dashboard.stats.pendingOrders, icon: Clock, tone: 'text-[#AD6A00] bg-[#FEF6E6]' },
    { label: 'Completed', val: dashboard.stats.completedOrders, icon: CheckCircle2, tone: 'text-emerald-800 bg-emerald-50' },
    { label: 'Cancelled / Returned', val: dashboard.stats.cancelledOrders, icon: XCircle, tone: 'text-[#A4161A] bg-[#FBF1F1]' },
    { label: 'Low Stock Alerts', val: dashboard.stats.lowStockCount, icon: AlertTriangle, tone: 'text-[#A4161A] bg-[#FEF1EE]' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-xl border border-[#E8DAC5] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7B6559]">
                  {k.label}
                </p>
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${k.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-serif text-2xl font-semibold tabular-nums text-[#231916]">
                {k.val}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#231916]">Sales Revenue</h2>
              <p className="text-xs text-[#6B574C]">Live totals calculated from persisted database orders</p>
            </div>
            <div className="flex gap-1 rounded-lg border border-[#E8DAC5] bg-[#FAF5EC] p-1">
              {(['daily', 'weekly', 'monthly'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setChartPeriod(period)}
                  className={`cursor-pointer rounded px-3 py-1 text-xs font-semibold capitalize ${
                    chartPeriod === period ? 'bg-[#7A1215] text-white' : 'text-[#5C4A40]'
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex h-48 items-end gap-3 border-b border-l border-[#E8DAC5] px-4 pb-2 pt-4">
            {series.map((pt) => {
              const pct = Math.max(4, Math.round((pt.value / maxVal) * 100));
              return (
                <div key={pt.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-medium tabular-nums text-[#6B574C]">
                    {pt.value > 0 ? formatINR(pt.value) : '₹0'}
                  </span>
                  <div className="w-full flex items-end h-32">
                    <div
                      className="w-full rounded-t bg-gradient-to-t from-[#7A1215] to-[#C9942A] transition-all duration-300"
                      style={{ height: `${pt.value > 0 ? pct : 3}%`, opacity: pt.value > 0 ? 1 : 0.25 }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#52423A]">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-[#231916]">Revenue by Category</h2>
          {Object.keys(dashboard.revenueByCategory).length === 0 ? (
            <p className="mt-6 text-xs text-[#6B574C]">
              No completed orders yet. Real category performance appears automatically after checkout.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {Object.entries(dashboard.revenueByCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, rev]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="capitalize text-[#231916]">{cat}</span>
                      <span className="tabular-nums text-[#7A1215]">{formatINR(rev)}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-[#F2E9DB]">
                      <div
                        className="h-2 rounded-full bg-[#C9942A]"
                        style={{ width: `${Math.max(4, (rev / maxCatRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#231916]">Best Selling</h2>
            <button type="button" onClick={() => onNavigateTab('reports')} className="cursor-pointer text-xs font-semibold text-[#7A1215] hover:underline">
              Reports
            </button>
          </div>
          {dashboard.bestSelling.length === 0 ? (
            <p className="mt-4 text-xs text-[#6B574C]">No sales recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F0E5D5]">
              {dashboard.bestSelling.map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-2.5 text-xs">
                  <SafeImage src={b.image} alt={b.name} className="h-9 w-9 rounded object-cover border border-[#E8DAC5]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#231916]">{b.name}</p>
                    <p className="text-[#6B574C]">{b.units} sold</p>
                  </div>
                  <span className="font-semibold tabular-nums text-[#7A1215]">{formatINR(b.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#231916]">Low Stock Alerts</h2>
            <button type="button" onClick={() => onNavigateTab('inventory')} className="cursor-pointer text-xs font-semibold text-[#7A1215] hover:underline">
              Manage
            </button>
          </div>
          {dashboard.lowStockProducts.length === 0 ? (
            <p className="mt-4 text-xs text-[#6B574C]">All SKU variants have healthy stock (&gt;10 units).</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F0E5D5] text-xs">
              {dashboard.lowStockProducts.map((p) => (
                <li key={p.id} className="flex justify-between gap-2 py-2.5">
                  <span className="truncate font-medium text-[#231916]">{p.name}</span>
                  <span className="shrink-0 font-semibold text-[#A4161A]">
                    {p.variants.filter((v) => v.stock <= 10).map((v) => `${v.label}: ${v.stock}`).join(', ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#231916]">Recent Orders</h2>
            <button type="button" onClick={() => onNavigateTab('orders')} className="cursor-pointer text-xs font-semibold text-[#7A1215] hover:underline">
              View All
            </button>
          </div>
          {dashboard.recentOrders.length === 0 ? (
            <p className="mt-4 text-xs text-[#6B574C]">No orders placed yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#F0E5D5] text-xs">
              {dashboard.recentOrders.map((o) => (
                <li key={o.orderId} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-mono font-bold text-[#7A1215]">{o.orderId}</p>
                    <p className="text-[#6B574C]">{o.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatINR(o.total)}</p>
                    <p className="text-[11px] text-[#6B574C]">{o.orderStatus}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
