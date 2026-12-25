import { useState } from 'react';
import { Bell, Check, Download, ImagePlus, Plus, Trash2, UserPlus } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  ContactMessageRecord,
  formatINR,
  NotificationRecord,
  SiteSettings,
  UserProfile,
} from '../../types';
import { downloadAuthedFile, uploadImageFile } from './adminUtils';

// ---------- REPORTS & ANALYTICS ----------
export interface ReportPayload {
  salesSummary: {
    daily: number;
    weekly: number;
    monthly: number;
    annual: number;
    totalOrders: number;
    avgOrderValue: number;
  };
  categoryPerformance: { category: string; units: number; revenue: number }[];
  productPerformance: { name: string; sku: string; category: string; units: number; revenue: number }[];
}

export function AdminReportsTab({
  reports,
  showToast,
}: {
  reports: ReportPayload | null;
  showToast: (m: string) => void;
}) {
  const exportCsv = async (type: 'orders' | 'products' | 'customers' | 'inventory') => {
    try {
      await downloadAuthedFile(`/api/admin/reports/export?type=${type}`, `haldirams-${type}.csv`);
      showToast(`Exported ${type} CSV (Excel-ready)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#231916]">Reports &amp; Analytics</h2>
            <p className="text-xs text-[#6B574C]">Download Excel-compatible CSV exports directly from your live database.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['orders', 'products', 'customers', 'inventory'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => exportCsv(t)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#7A1215] px-3 py-2 text-xs font-semibold capitalize text-[#7A1215] hover:bg-[#7A1215] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> {t} CSV
              </button>
            ))}
          </div>
        </div>

        {reports && (
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            {[
              ['Daily Sales', formatINR(reports.salesSummary.daily)],
              ['Weekly Sales', formatINR(reports.salesSummary.weekly)],
              ['Monthly Sales', formatINR(reports.salesSummary.monthly)],
              ['Annual Sales', formatINR(reports.salesSummary.annual)],
              ['Total Orders', reports.salesSummary.totalOrders],
              ['Avg Order Value', formatINR(reports.salesSummary.avgOrderValue)],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-lg border border-[#E8DAC5] bg-[#FAF5EC] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7B6559]">{label}</p>
                <p className="mt-1 font-serif text-xl font-semibold tabular-nums text-[#231916]">{val}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {reports && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
            <h3 className="font-serif text-xl font-semibold text-[#231916]">Category Performance</h3>
            {reports.categoryPerformance.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B574C]">No sales recorded yet.</p>
            ) : (
              <table className="mt-3 w-full text-left text-xs">
                <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
                  <tr><th className="py-2">Category</th><th className="py-2">Units</th><th className="py-2 text-right">Revenue</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F0E5D5]">
                  {reports.categoryPerformance.map((c) => (
                    <tr key={c.category}>
                      <td className="py-2 capitalize font-medium">{c.category}</td>
                      <td className="py-2 tabular-nums">{c.units}</td>
                      <td className="py-2 text-right font-semibold tabular-nums text-[#7A1215]">{formatINR(c.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
            <h3 className="font-serif text-xl font-semibold text-[#231916]">Product Performance</h3>
            {reports.productPerformance.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B574C]">No sales recorded yet.</p>
            ) : (
              <table className="mt-3 w-full text-left text-xs">
                <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
                  <tr><th className="py-2">Product</th><th className="py-2">Units</th><th className="py-2 text-right">Revenue</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F0E5D5]">
                  {reports.productPerformance.map((p) => (
                    <tr key={p.sku + p.name}>
                      <td className="py-2 font-medium">{p.name}</td>
                      <td className="py-2 tabular-nums">{p.units}</td>
                      <td className="py-2 text-right font-semibold tabular-nums text-[#7A1215]">{formatINR(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- WEBSITE CONTENT (ABOUT, POLICIES, FAQ, SOCIALS) ----------
export function AdminContentTab({
  settings,
  onSaveSettings,
}: {
  settings: SiteSettings;
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    aboutTitle: settings.aboutTitle,
    aboutIntro: settings.aboutIntro,
    mission: settings.mission,
    vision: settings.vision,
    footerNote: settings.footerNote,
    privacyPolicy: settings.privacyPolicy ?? '',
    termsConditions: settings.termsConditions ?? '',
    shippingPolicy: settings.shippingPolicy ?? '',
    returnPolicy: settings.returnPolicy ?? '',
    socialLinks: {
      facebook: settings.socialLinks?.facebook ?? '',
      instagram: settings.socialLinks?.instagram ?? '',
      youtube: settings.socialLinks?.youtube ?? '',
      twitter: settings.socialLinks?.twitter ?? '',
    },
    faqs: settings.faqs ? [...settings.faqs] : [],
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSettings(form);
      }}
      className="space-y-6"
    >
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#F0E5D5] pb-3">
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">Website Content &amp; Policies</h2>
          <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-5 py-2 font-bold uppercase tracking-wider text-white">Save All Content</button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div><label className="mb-1 block font-semibold">About Us Title</label><input value={form.aboutTitle} onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Footer Note</label><input value={form.footerNote} onChange={(e) => setForm({ ...form, footerNote: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div className="md:col-span-2"><label className="mb-1 block font-semibold">About Us Introduction</label><textarea rows={2} value={form.aboutIntro} onChange={(e) => setForm({ ...form, aboutIntro: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Mission</label><textarea rows={2} value={form.mission} onChange={(e) => setForm({ ...form, mission: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Vision</label><textarea rows={2} value={form.vision} onChange={(e) => setForm({ ...form, vision: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Privacy Policy</label><textarea rows={3} value={form.privacyPolicy} onChange={(e) => setForm({ ...form, privacyPolicy: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Terms &amp; Conditions</label><textarea rows={3} value={form.termsConditions} onChange={(e) => setForm({ ...form, termsConditions: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Shipping Policy</label><textarea rows={3} value={form.shippingPolicy} onChange={(e) => setForm({ ...form, shippingPolicy: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Return &amp; Refund Policy</label><textarea rows={3} value={form.returnPolicy} onChange={(e) => setForm({ ...form, returnPolicy: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
        </div>

        <div className="border-t border-[#F0E5D5] pt-4">
          <h3 className="mb-2 font-serif text-lg font-semibold text-[#231916]">Social Media Links</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input value={form.socialLinks.instagram} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, instagram: e.target.value } })} placeholder="Instagram URL" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
            <input value={form.socialLinks.facebook} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, facebook: e.target.value } })} placeholder="Facebook URL" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
            <input value={form.socialLinks.youtube} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, youtube: e.target.value } })} placeholder="YouTube URL" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
            <input value={form.socialLinks.twitter} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, twitter: e.target.value } })} placeholder="X / Twitter URL" className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
          </div>
        </div>

        <div className="border-t border-[#F0E5D5] pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#231916]">FAQs</h3>
            <button type="button" onClick={() => setForm({ ...form, faqs: [...form.faqs, { id: `faq-${Date.now()}`, question: '', answer: '' }] })} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#7A1215]">
              <Plus className="h-3.5 w-3.5" /> Add FAQ
            </button>
          </div>
          {form.faqs.map((f, idx) => (
            <div key={f.id} className="rounded-lg border border-[#E8DAC5] bg-[#FFFCF7] p-3 space-y-2">
              <div className="flex gap-2">
                <input value={f.question} onChange={(e) => { const n = [...form.faqs]; n[idx] = { ...f, question: e.target.value }; setForm({ ...form, faqs: n }); }} placeholder="Question" className="flex-1 rounded border border-[#DFCBB2] bg-white px-2.5 py-1.5" />
                <button type="button" onClick={() => setForm({ ...form, faqs: form.faqs.filter((_, i) => i !== idx) })} className="cursor-pointer text-[#A4161A]"><Trash2 className="h-4 w-4" /></button>
              </div>
              <textarea rows={2} value={f.answer} onChange={(e) => { const n = [...form.faqs]; n[idx] = { ...f, answer: e.target.value }; setForm({ ...form, faqs: n }); }} placeholder="Answer" className="w-full rounded border border-[#DFCBB2] bg-white px-2.5 py-1.5" />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

// ---------- NOTIFICATIONS & INQUIRIES ----------
export function AdminNotificationsTab({
  notifications,
  messages,
  onChanged,
  showToast,
}: {
  notifications: NotificationRecord[];
  messages: ContactMessageRecord[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#F0E5D5] pb-3">
          <h2 className="inline-flex items-center gap-2 font-serif text-xl font-semibold text-[#231916]">
            <Bell className="h-5 w-5 text-[#C9942A]" /> Alerts ({notifications.length})
          </h2>
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/api/admin/notifications/read-all', { method: 'PATCH' });
              showToast('All alerts marked read');
              await onChanged();
            }}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#7A1215]"
          >
            <Check className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>
        {notifications.length === 0 ? (
          <p className="mt-4 text-xs text-[#6B574C]">New orders, low stock alerts, customer enquiries, and reviews will appear here in real time.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#F0E5D5] max-h-96 overflow-y-auto">
            {notifications.map((n) => (
              <li key={n.id} className={`py-3 text-xs ${n.read ? 'opacity-65' : 'font-medium'}`}>
                <div className="flex justify-between gap-2">
                  <span className="text-[#7A1215] uppercase text-[10px] font-bold">{n.type}</span>
                  <span className="text-[#8E7D75]">{new Date(n.createdAt).toLocaleString('en-IN')}</span>
                </div>
                <p className="mt-0.5 text-[#231916]">{n.title}</p>
                <p className="text-[#5C4A40]">{n.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h2 className="border-b border-[#F0E5D5] pb-3 font-serif text-xl font-semibold text-[#231916]">
          Customer &amp; Bulk Enquiries ({messages.length})
        </h2>
        {messages.length === 0 ? (
          <p className="mt-4 text-xs text-[#6B574C]">No inquiries received yet.</p>
        ) : (
          <div className="mt-3 space-y-3 max-h-96 overflow-y-auto">
            {messages.map((m) => (
              <div key={m.id} className="rounded-lg border border-[#E8DAC5] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#7A1215]">{m.referenceId} ({m.type})</span>
                  <select
                    value={m.status}
                    onChange={async (e) => {
                      await apiFetch(`/api/admin/messages/${m.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                      await onChanged();
                    }}
                    className="rounded border border-[#DFCBB2] px-2 py-0.5"
                  >
                    <option value="New">New</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
                <p className="font-semibold text-[#231916]">{m.name} · {m.email} · {m.phone}</p>
                <p className="text-[#52423A]">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- SETTINGS, STAFF RBAC, PASSWORD & BACKUP ----------
export function AdminSettingsTab({
  settings,
  staff,
  onSaveSettings,
  onChanged,
  showToast,
}: {
  settings: SiteSettings;
  staff: UserProfile[];
  onSaveSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [form, setForm] = useState({
    brandName: settings.brandName,
    logoUrl: settings.logoUrl ?? '',
    faviconUrl: settings.faviconUrl ?? '',
    promoBarText: settings.promoBarText,
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    contactAddress: settings.contactAddress,
    supportHours: settings.supportHours,
    taxPercent: settings.taxPercent ?? 0,
  });

  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', staffTitle: 'Store Manager' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });

  const uploadBrandAsset = async (field: 'logoUrl' | 'faviconUrl', file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setForm({ ...form, [field]: url });
      showToast('Asset uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSettings({ ...form, taxPercent: Number(form.taxPercent) });
        }}
        className="rounded-xl border border-[#E8DAC5] bg-white p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[#F0E5D5] pb-3">
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">Store &amp; Tax Settings</h2>
          <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-5 py-2 font-bold uppercase tracking-wider text-white">Save Settings</button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div><label className="mb-1 block font-semibold">Website Brand Name</label><input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">GST / Tax Rate (%)</label><input type="number" min={0} max={28} step={0.5} value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div>
            <label className="mb-1 block font-semibold">Logo Image URL</label>
            <div className="flex gap-2">
              <input value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className="flex-1 rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
              <label className="inline-flex cursor-pointer items-center rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-2 text-[#7A1215]"><ImagePlus className="h-4 w-4" /><input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadBrandAsset('logoUrl', e.target.files?.[0])} /></label>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Favicon Image URL</label>
            <div className="flex gap-2">
              <input value={form.faviconUrl} onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })} className="flex-1 rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
              <label className="inline-flex cursor-pointer items-center rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-2 text-[#7A1215]"><ImagePlus className="h-4 w-4" /><input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadBrandAsset('faviconUrl', e.target.files?.[0])} /></label>
            </div>
          </div>
          <div className="md:col-span-2"><label className="mb-1 block font-semibold">Announcement Promo Bar</label><input value={form.promoBarText} onChange={(e) => setForm({ ...form, promoBarText: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Contact Email</label><input value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Contact Phone</label><input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Business Address</label><input value={form.contactAddress} onChange={(e) => setForm({ ...form, contactAddress: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
          <div><label className="mb-1 block font-semibold">Support Hours</label><input value={form.supportHours} onChange={(e) => setForm({ ...form, supportHours: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" /></div>
        </div>
      </form>

      {/* Staff Management + Password Change + Backup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-4 text-xs">
          <h3 className="font-serif text-xl font-semibold text-[#231916]">Staff &amp; Admin Roles ({staff.length})</h3>
          <ul className="divide-y divide-[#F0E5D5]">
            {staff.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-[#231916]">{m.name} · <span className="text-[#8C6414]">{m.staffTitle || 'Admin'}</span></p>
                  <p className="text-[#6B574C]">{m.email}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">{m.active ? 'Active' : 'Disabled'}</span>
              </li>
            ))}
          </ul>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch('/api/admin/staff', { method: 'POST', body: JSON.stringify(newStaff) });
                setNewStaff({ name: '', email: '', password: '', staffTitle: 'Store Manager' });
                showToast('Staff member added');
                await onChanged();
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Unable to add staff.');
              }
            }}
            className="border-t border-[#F0E5D5] pt-3 space-y-2"
          >
            <p className="inline-flex items-center gap-1.5 font-semibold"><UserPlus className="h-3.5 w-3.5 text-[#7A1215]" /> Add Staff Account</p>
            <div className="grid grid-cols-2 gap-2">
              <input required value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} placeholder="Name" className="rounded border border-[#DFCBB2] px-2.5 py-1.5" />
              <input value={newStaff.staffTitle} onChange={(e) => setNewStaff({ ...newStaff, staffTitle: e.target.value })} placeholder="Role Title" className="rounded border border-[#DFCBB2] px-2.5 py-1.5" />
              <input required type="email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} placeholder="Email" className="rounded border border-[#DFCBB2] px-2.5 py-1.5" />
              <input required type="password" minLength={8} value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} placeholder="Password (8+)" className="rounded border border-[#DFCBB2] px-2.5 py-1.5" />
            </div>
            <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-4 py-1.5 font-semibold text-white">Add Staff</button>
          </form>
        </div>

        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify(pw) });
                setPw({ currentPassword: '', newPassword: '' });
                showToast('Password updated successfully');
              } catch (err) {
                showToast(err instanceof Error ? err.message : 'Password change failed.');
              }
            }}
            className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-3 text-xs"
          >
            <h3 className="font-serif text-xl font-semibold text-[#231916]">Change Admin Password</h3>
            <input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} placeholder="Current password" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
            <input type="password" required minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} placeholder="New password (min 8 characters)" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2" />
            <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-5 py-2 font-bold text-white">Update Password</button>
          </form>

          <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 text-xs">
            <h3 className="font-serif text-xl font-semibold text-[#231916]">Database Backup</h3>
            <p className="mt-1 text-[#6B574C]">Exports products, categories, navigation, homepage layout, orders, coupons, reviews, and customers (password hashes stripped).</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await downloadAuthedFile('/api/admin/backup', `haldirams-backup-${new Date().toISOString().slice(0, 10)}.json`);
                  showToast('Database backup downloaded');
                } catch {
                  showToast('Backup download failed');
                }
              }}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#C9942A] px-4 py-2 font-bold text-[#231916]"
            >
              <Download className="h-4 w-4" /> Download JSON Backup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
