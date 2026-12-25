import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function BulkOrderModal() {
  const { isBulkModalOpen, setIsBulkModalOpen, showToast } = useStore();
  const [refId, setRefId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    companyName: '',
    name: '',
    email: '',
    phone: '',
    subject: 'Corporate Diwali Gifting',
    quantity: 50,
    budget: '₹1,000 – ₹2,000',
    deliveryDate: '',
    message: '',
  });

  useEffect(() => {
    if (!isBulkModalOpen) {
      setRefId(null);
      setError(null);
    }
  }, [isBulkModalOpen]);

  if (!isBulkModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ inquiry: { referenceId: string } }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          type: 'bulk',
          message: form.message.trim() || `Bulk order request for ${form.quantity} hampers (${form.subject}).`,
        }),
      });
      setRefId(res.inquiry.referenceId);
      showToast('Bulk inquiry saved to database');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit inquiry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-[#231916]/60 backdrop-blur-[2px]" onClick={() => setIsBulkModalOpen(false)} />
      <div className="animate-modal-in relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[#FFFCF7] border border-[#E5D7BF] shadow-2xl p-6 sm:p-8">
        <button type="button" onClick={() => setIsBulkModalOpen(false)} className="absolute right-4 top-4 p-1.5 cursor-pointer">
          <X className="h-5 w-5" />
        </button>

        {refId ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
            <h2 className="font-display text-2xl font-semibold text-[#231916]">Bulk Request Saved</h2>
            <p className="text-sm text-[#453732]">Reference ID: <strong>{refId}</strong>. Our admin team can view and manage this request right away.</p>
            <button type="button" onClick={() => setIsBulkModalOpen(false)} className="rounded-md bg-[#7A1215] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <h2 className="font-display text-2xl font-semibold text-[#231916]">Corporate &amp; Bulk Order Inquiry</h2>
            {error && <p className="rounded bg-[#FBF1F1] p-2 text-xs text-[#7A1215]">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contact Name *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
              <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Company / Event Name" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
              <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" min={10} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} placeholder="Quantity" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm tabular-nums" />
              <select value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm">
                <option>Under ₹1,000</option>
                <option>₹1,000 – ₹2,000</option>
                <option>₹2,000 – ₹3,500</option>
                <option>₹3,500+</option>
              </select>
            </div>
            <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
            <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Customization, branding, sweet/savory preferences..." className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
            <button type="submit" disabled={busy} className="w-full rounded-md bg-[#7A1215] py-3 text-sm font-semibold text-white cursor-pointer">
              {busy ? 'Submitting...' : 'Submit Bulk Inquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
