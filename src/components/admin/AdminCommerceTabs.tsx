import { useState } from 'react';
import { FileText, Star, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  CouponRecord,
  formatINR,
  ORDER_STATUS_LIST,
  OrderRecord,
  OrderStatus,
  ReviewRecord,
  SiteSettings,
  UserProfile,
} from '../../types';
import { downloadInvoiceHtml } from './adminUtils';

// ---------- ORDERS ----------
export function AdminOrdersTab({
  orders,
  settings,
  onChanged,
  showToast,
}: {
  orders: OrderRecord[];
  settings: SiteSettings;
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [trackingDraft, setTrackingDraft] = useState<Record<string, { num: string; partner: string }>>({});

  const visible = orders.filter((o) => {
    if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${o.orderId} ${o.customerName} ${o.email} ${o.phone} ${o.city}`.toLowerCase().includes(q);
  });

  const patchOrder = async (orderId: string, body: Record<string, unknown>) => {
    try {
      await apiFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      showToast(`Order ${orderId} updated`);
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  return (
    <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-4">
        <h2 className="font-serif text-2xl font-semibold text-[#231916]">Order Management ({visible.length})</h2>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Order ID, name, phone..." className="rounded-lg border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs">
            <option value="all">All Statuses</option>
            {ORDER_STATUS_LIST.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#6B574C]">No orders match this filter yet.</p>
      ) : (
        <div className="space-y-4">
          {visible.map((o) => {
            const tr = trackingDraft[o.orderId] ?? { num: o.trackingNumber ?? '', partner: o.shippingPartner ?? settings.deliveryPartner ?? '' };
            return (
              <div key={o.orderId} className="rounded-lg border border-[#E8DAC5] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F0E5D5] pb-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#7A1215]">{o.orderId}</p>
                    <p className="text-xs font-semibold text-[#231916]">{o.customerName} · {o.phone} · {o.email}</p>
                    <p className="text-xs text-[#6B574C]">{o.address}, {o.city}, {o.state} – {o.pinCode}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={o.orderStatus}
                      onChange={(e) => patchOrder(o.orderId, { orderStatus: e.target.value as OrderStatus })}
                      className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {ORDER_STATUS_LIST.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <select
                      value={o.paymentStatus}
                      onChange={(e) => patchOrder(o.orderId, { paymentStatus: e.target.value })}
                      className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-2.5 py-1.5 text-xs"
                    >
                      <option value="Pending">Pay: Pending</option>
                      <option value="Paid">Pay: Paid</option>
                      <option value="Refunded">Pay: Refunded</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => downloadInvoiceHtml(o, settings)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#7A1215] px-3 py-1.5 text-xs font-semibold text-[#7A1215] hover:bg-[#7A1215] hover:text-white"
                    >
                      <FileText className="h-3.5 w-3.5" /> Invoice
                    </button>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-[#3F3029]">
                  {o.items.map((item, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>{item.name} ({item.variantLabel}) × {item.quantity}{item.customization?.packaging ? ` · ${item.customization.packaging}` : ''}</span>
                      <span className="tabular-nums font-medium">{formatINR(item.unitPrice * item.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E5D5] pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <input value={tr.partner} onChange={(e) => setTrackingDraft({ ...trackingDraft, [o.orderId]: { ...tr, partner: e.target.value } })} placeholder="Courier Partner" className="rounded border border-[#DFCBB2] px-2 py-1 text-xs w-36" />
                    <input value={tr.num} onChange={(e) => setTrackingDraft({ ...trackingDraft, [o.orderId]: { ...tr, num: e.target.value } })} placeholder="Tracking #" className="rounded border border-[#DFCBB2] px-2 py-1 text-xs w-36 font-mono" />
                    <button type="button" onClick={() => patchOrder(o.orderId, { trackingNumber: tr.num, shippingPartner: tr.partner })} className="cursor-pointer rounded bg-[#7A1215] px-2.5 py-1 text-[11px] font-semibold text-white">
                      Save Tracking
                    </button>
                  </div>
                  <p className="font-bold tabular-nums text-[#7A1215]">
                    Total: {formatINR(o.total)} ({o.paymentMethod.toUpperCase()})
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- CUSTOMERS ----------
export function AdminCustomersTab({
  customers,
  onChanged,
  showToast,
}: {
  customers: (UserProfile & { orders?: OrderRecord[] })[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<(UserProfile & { orders?: OrderRecord[] }) | null>(null);

  const visible = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.name} ${c.email} ${c.phone ?? ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-3">
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">Customers ({visible.length})</h2>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer..." className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-1.5 text-xs" />
        </div>
        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6B574C]">No registered customers yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
                <tr><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Contact</th><th className="py-2 pr-3">Orders</th><th className="py-2 pr-3">Spent</th><th className="py-2">Account</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F0E5D5]">
                {visible.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF5EC]/50 cursor-pointer" onClick={() => setSelected(c)}>
                    <td className="py-2.5 pr-3 font-semibold text-[#231916]">{c.name}</td>
                    <td className="py-2.5 pr-3">{c.email}<br /><span className="text-[#6B574C]">{c.phone || '—'}</span></td>
                    <td className="py-2.5 pr-3 tabular-nums">{c.orderCount ?? 0}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-semibold">{formatINR(c.totalSpent ?? 0)}</td>
                    <td className="py-2.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/customers/${c.id}`, { method: 'PATCH', body: JSON.stringify({ active: !c.active }) });
                          showToast(`Customer ${c.active ? 'disabled' : 'reactivated'}`);
                          await onChanged();
                        }}
                        className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${c.active ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800' : 'border-[#A4161A]/30 bg-[#FBF1F1] text-[#A4161A]'}`}
                      >
                        {c.active ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 h-fit">
        <h3 className="font-serif text-xl font-semibold text-[#231916]">Customer Profile</h3>
        {!selected ? (
          <p className="mt-4 text-xs text-[#6B574C]">Select any customer row to inspect contact info, address, and order history.</p>
        ) : (
          <div className="mt-4 space-y-3 text-xs">
            <p className="text-base font-semibold text-[#231916]">{selected.name}</p>
            <p><strong>Email:</strong> {selected.email}</p>
            <p><strong>Phone:</strong> {selected.phone || 'Not provided'}</p>
            <p><strong>Address:</strong> {selected.address || 'Not saved yet'}</p>
            <p><strong>Total Purchases:</strong> {formatINR(selected.totalSpent ?? 0)} ({selected.orderCount ?? 0} orders)</p>
            <div className="border-t border-[#F0E5D5] pt-3">
              <p className="font-semibold mb-2">Order History</p>
              {(selected.orders ?? []).length === 0 ? (
                <p className="text-[#6B574C]">No orders placed yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {selected.orders!.map((o) => (
                    <li key={o.orderId} className="flex justify-between">
                      <span className="font-mono text-[#7A1215]">{o.orderId} · {o.orderStatus}</span>
                      <span className="font-semibold tabular-nums">{formatINR(o.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- COUPONS ----------
export function AdminCouponsTab({
  coupons,
  onChanged,
  showToast,
}: {
  coupons: CouponRecord[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [form, setForm] = useState({
    code: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: 10,
    maxDiscount: 500,
    minOrderValue: 500,
    usageLimit: 500,
    expiresAt: '2027-12-31',
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/coupons', { method: 'POST', body: JSON.stringify(form) });
      setForm({ code: '', discountType: 'percent', discountValue: 10, maxDiscount: 500, minOrderValue: 500, usageLimit: 500, expiresAt: '2027-12-31' });
      showToast('Coupon created & live at checkout');
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create coupon.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h2 className="font-serif text-2xl font-semibold text-[#231916]">Coupons ({coupons.length})</h2>
        <div className="mt-4 divide-y divide-[#F0E5D5]">
          {coupons.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <p className="font-mono text-sm font-bold text-[#7A1215]">{c.code}</p>
                <p className="text-[#6B574C]">
                  {c.discountType === 'fixed' ? `Flat ${formatINR(c.discountValue ?? 0)} off` : `${c.discountValue ?? c.discountPercent}% off${c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ''}`} · Min {formatINR(c.minOrderValue)} · Used {c.usedCount ?? 0}{c.usageLimit ? `/${c.usageLimit}` : ''} · Exp {c.expiresAt}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ active: !c.active }) });
                    await onChanged();
                  }}
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-semibold ${c.active ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800' : 'border-[#DFCBB2] text-[#6B574C]'}`}
                >
                  {c.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
                    showToast('Coupon deleted');
                    await onChanged();
                  }}
                  className="cursor-pointer p-1 text-[#A4161A]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={create} className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-3 h-fit text-xs">
        <h3 className="font-serif text-xl font-semibold text-[#231916]">Create Coupon</h3>
        <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="Code (e.g. DIWALI200)" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm uppercase" />
        <div className="grid grid-cols-2 gap-2">
          <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as 'percent' | 'fixed' })} className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2">
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
          <input type="number" min={1} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })} placeholder="Value" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min={0} value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })} placeholder="Min Order ₹" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
          <input type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} placeholder="Max Discount ₹" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min={0} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} placeholder="Usage Limit" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
          <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
        </div>
        <button type="submit" className="w-full cursor-pointer rounded bg-[#7A1215] py-2.5 font-bold uppercase tracking-wider text-white">Create Coupon</button>
      </form>
    </div>
  );
}

// ---------- REVIEWS MODERATION ----------
export function AdminReviewsTab({
  reviews,
  onChanged,
  showToast,
}: {
  reviews: ReviewRecord[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const update = async (id: string, body: Record<string, unknown>) => {
    await apiFetch(`/api/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(body) });
    showToast('Review updated');
    await onChanged();
  };

  return (
    <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
      <h2 className="font-serif text-2xl font-semibold text-[#231916]">Customer Review Moderation ({reviews.length})</h2>
      <p className="text-xs text-[#6B574C]">Approve genuine reviews, reject spam, or reply directly on the storefront.</p>
      {reviews.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#6B574C]">No customer reviews submitted yet.</p>
      ) : (
        <div className="mt-4 divide-y divide-[#F0E5D5]">
          {reviews.map((r) => (
            <div key={r.id} className="py-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#231916]">{r.authorName} ({r.city})</span>
                  <span className="inline-flex items-center gap-0.5 text-[#C9942A] font-bold">
                    <Star className="h-3.5 w-3.5 fill-current" /> {r.rating}
                  </span>
                  <span className="text-[#7A1215]">{r.productName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <select value={r.status ?? 'Approved'} onChange={(e) => update(r.id, { status: e.target.value })} className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-2 py-1">
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
                      showToast('Review deleted');
                      await onChanged();
                    }}
                    className="cursor-pointer p-1 text-[#A4161A]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-[#3F3029]">{r.comment}</p>
              <div className="flex gap-2">
                <input value={replyDrafts[r.id] ?? r.adminReply ?? ''} onChange={(e) => setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })} placeholder="Write store reply..." className="flex-1 rounded border border-[#DFCBB2] px-2.5 py-1.5" />
                <button type="button" onClick={() => update(r.id, { adminReply: replyDrafts[r.id] ?? r.adminReply ?? '' })} className="cursor-pointer rounded bg-[#7A1215] px-3 py-1.5 font-semibold text-white">Reply</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- PAYMENTS & REFUNDS ----------
export function AdminPaymentsTab({
  orders,
  settings,
  razorpayConfigured,
  onSaveSettings,
  onChanged,
  showToast,
}: {
  orders: OrderRecord[];
  settings: SiteSettings;
  razorpayConfigured: boolean;
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const paidTotal = orders.filter((o) => o.paymentStatus === 'Paid').reduce((s, o) => s + o.total, 0);
  const codPending = orders.filter((o) => o.paymentMethod === 'cod' && o.paymentStatus === 'Pending' && o.orderStatus !== 'Cancelled').reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase text-[#7B6559]">Razorpay Status</p>
          <p className="mt-1 font-serif text-xl font-semibold text-[#231916]">{razorpayConfigured ? 'Live Verified Mode' : 'Test Mode (Unset Keys)'}</p>
          <p className="mt-1 text-[11px] text-[#6B574C]">Secrets stay strictly in server environment variables.</p>
        </div>
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase text-[#7B6559]">Collected Online</p>
          <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-emerald-800">{formatINR(paidTotal)}</p>
        </div>
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase text-[#7B6559]">COD Pending</p>
          <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[#AD6A00]">{formatINR(codPending)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h3 className="font-serif text-xl font-semibold text-[#231916]">Enabled Checkout Payment Methods</h3>
        <div className="mt-3 flex flex-wrap gap-6 text-xs font-medium">
          {(
            [
              ['codEnabled', 'Cash on Delivery (COD)'],
              ['upiEnabled', 'UPI Payments'],
              ['cardEnabled', 'Credit / Debit Cards'],
              ['netbankingEnabled', 'Net Banking'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={settings[key] !== false}
                onChange={(e) => onSaveSettings({ [key]: e.target.checked })}
                className="accent-[#7A1215]"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h3 className="font-serif text-xl font-semibold text-[#231916]">Transactions &amp; Refunds</h3>
        {orders.length === 0 ? (
          <p className="mt-3 text-xs text-[#6B574C]">No payment transactions recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
                <tr><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Method</th><th className="py-2 pr-3">Ref</th><th className="py-2 pr-3">Amount</th><th className="py-2 pr-3">Payment</th><th className="py-2">Refund</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F0E5D5]">
                {orders.map((o) => (
                  <tr key={o.orderId}>
                    <td className="py-2 pr-3 font-mono font-bold text-[#7A1215]">{o.orderId}</td>
                    <td className="py-2 pr-3 uppercase">{o.paymentMethod}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{o.paymentReference || '—'}</td>
                    <td className="py-2 pr-3 tabular-nums font-semibold">{formatINR(o.total)}</td>
                    <td className="py-2 pr-3">{o.paymentStatus}</td>
                    <td className="py-2">
                      <select
                        value={o.refundStatus}
                        onChange={async (e) => {
                          await apiFetch(`/api/admin/orders/${encodeURIComponent(o.orderId)}`, { method: 'PATCH', body: JSON.stringify({ refundStatus: e.target.value }) });
                          showToast(`Refund status updated for ${o.orderId}`);
                          await onChanged();
                        }}
                        className="rounded border border-[#DFCBB2] px-2 py-1"
                      >
                        <option value="None">None</option>
                        <option value="Requested">Requested</option>
                        <option value="Processed">Processed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- SHIPPING ----------
export function AdminShippingTab({
  settings,
  onSaveSettings,
}: {
  settings: SiteSettings;
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    standardShippingFee: settings.standardShippingFee,
    freeShippingThreshold: settings.freeShippingThreshold,
    deliveryPartner: settings.deliveryPartner ?? 'BlueDart / Delhivery Express',
    estimatedDeliveryDays: settings.estimatedDeliveryDays ?? '3–5 business days',
    pinText: (settings.serviceablePinCodes ?? []).join(', '),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const pins = form.pinText.split(',').map((p) => p.trim()).filter((p) => /^\d{6}$/.test(p));
        onSaveSettings({
          standardShippingFee: Number(form.standardShippingFee),
          freeShippingThreshold: Number(form.freeShippingThreshold),
          deliveryPartner: form.deliveryPartner,
          estimatedDeliveryDays: form.estimatedDeliveryDays,
          serviceablePinCodes: pins,
        });
      }}
      className="rounded-xl border border-[#E8DAC5] bg-white p-6 space-y-4 max-w-2xl"
    >
      <h2 className="font-serif text-2xl font-semibold text-[#231916]">Shipping &amp; Delivery Rules</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
        <div>
          <label className="mb-1 block font-semibold">Standard Delivery Charge (₹)</label>
          <input type="number" value={form.standardShippingFee} onChange={(e) => setForm({ ...form, standardShippingFee: Number(e.target.value) })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block font-semibold">Free Shipping Above (₹)</label>
          <input type="number" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block font-semibold">Shipping Partner</label>
          <input value={form.deliveryPartner} onChange={(e) => setForm({ ...form, deliveryPartner: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block font-semibold">Estimated Delivery Time</label>
          <input value={form.estimatedDeliveryDays} onChange={(e) => setForm({ ...form, estimatedDeliveryDays: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        </div>
      </div>
      <div className="text-xs">
        <label className="mb-1 block font-semibold">Serviceable PIN Codes (comma separated; leave blank for all-India delivery)</label>
        <textarea rows={3} value={form.pinText} onChange={(e) => setForm({ ...form, pinText: e.target.value })} placeholder="e.g. 110001, 201309, 400001" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm font-mono" />
      </div>
      <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white">Save Shipping Rules</button>
    </form>
  );
}
