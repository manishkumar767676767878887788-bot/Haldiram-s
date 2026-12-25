import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export default function ContactPage() {
  const { settings, setIsBulkModalOpen } = useStore();

  const [type, setType] = useState<'general' | 'business' | 'bulk'>('general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refId, setRefId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ inquiry: { referenceId: string } }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          type,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim() || `${type.toUpperCase()} Inquiry`,
          companyName: companyName.trim() || undefined,
          quantity: quantity ? Number(quantity) : undefined,
          message: message.trim(),
        }),
      });
      setRefId(res.inquiry.referenceId);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setCompanyName('');
      setQuantity('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#FFFCF7]">
      <section className="bg-[#4A0A0C] py-14 text-white">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
            We Are Here to Help
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">Contact Us</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#F5E8D5]/90">
            Reach out for order support, distribution partnerships, wedding return gifts, or corporate bulk orders.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
        {/* Support Details */}
        <div className="space-y-6">
          <div className="border border-[#E8DAC5] bg-white p-6">
            <h2 className="font-serif text-2xl font-semibold text-[#231916]">Customer Support</h2>
            <div className="mt-5 space-y-4 text-sm text-[#4A3830]">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1215]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">Email</p>
                  <p>{settings.contactEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1215]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">Phone</p>
                  <p>{settings.contactPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1215]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">Address</p>
                  <p>{settings.contactAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1215]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">Hours</p>
                  <p>{settings.supportHours}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="border border-[#C9942A]/50 bg-[#FAF5EC] p-6">
            <h3 className="font-serif text-xl font-semibold text-[#231916]">
              Corporate & Wedding Bulk Gifting
            </h3>
            <p className="mt-2 text-sm text-[#5C4A40]">
              Need 25+ custom-branded gift hampers with logo sleeves and multi-location shipping?
            </p>
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="mt-4 cursor-pointer bg-[#7A1215] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
            >
              Open Bulk Order Form
            </button>
          </div>
        </div>

        {/* Contact Form */}
        <div className="border border-[#E8DAC5] bg-white p-7 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">Send Us a Message</h2>

          {refId ? (
            <div className="mt-6 border border-[#2D6A4F]/30 bg-[#EDF7F1] p-6 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#2D6A4F]" />
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#231916]">
                Inquiry Received
              </h3>
              <p className="mt-1 text-sm text-[#4A3830]">
                Reference ID: <strong className="font-mono text-[#7A1215]">{refId}</strong>
              </p>
              <p className="mt-2 text-xs text-[#5C4A40]">
                Your message is saved securely and visible to our support team. We will respond within one business day.
              </p>
              <button
                type="button"
                onClick={() => setRefId('')}
                className="mt-5 cursor-pointer border border-[#7A1215] px-5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['general', 'General'],
                    ['business', 'Business'],
                    ['bulk', 'Bulk Orders'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setType(val)}
                    className={`cursor-pointer border py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                      type === val
                        ? 'border-[#7A1215] bg-[#7A1215] text-white'
                        : 'border-[#DFCBB2] bg-[#FFFCF7] text-[#4A3830] hover:border-[#7A1215]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Phone *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Subject</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Order query, feedback, etc."
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                  />
                </div>
              </div>

              {type !== 'general' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Company Name</label>
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                    />
                  </div>
                  {type === 'bulk' && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Estimated Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#7A1215]"
                />
              </div>

              {error && <p className="text-xs font-medium text-[#A4161A]">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#7A1215] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {busy ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
