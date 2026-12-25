import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../types';
import { apiFetch } from '../lib/api';
import { OrderRecord } from '../types';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cartInitialView,
    setCartInitialView,
    cart,
    cartSubtotal,
    couponCode,
    couponDiscount,
    couponError,
    taxAmount,
    shippingFee,
    cartTotal,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    placeOrder,
    settings,
    user,
    razorpayConfigured,
    navigate,
  } = useStore();

  const [view, setView] = useState<'bag' | 'checkout' | 'confirmation'>('bag');
  const [couponInput, setCouponInput] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [pinStatus, setPinStatus] = useState<{ serviceable: boolean; message: string } | null>(null);

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    paymentMethod: 'cod' as 'cod' | 'upi' | 'card' | 'netbanking',
  });

  const checkPin = async (pin: string) => {
    if (!/^\d{6}$/.test(pin)) {
      setPinStatus(null);
      return;
    }
    try {
      const res = await apiFetch<{ serviceable: boolean; message: string }>(`/api/shipping/check-pin/${pin}`);
      setPinStatus({ serviceable: res.serviceable, message: res.message });
    } catch {
      setPinStatus(null);
    }
  };

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name,
        email: prev.email || user.email,
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isCartOpen) {
      if (view === 'confirmation') setView('bag');
      return;
    }
    if (cartInitialView === 'checkout' && cart.length > 0) {
      setView('checkout');
      setCartInitialView('bag');
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isCartOpen, setIsCartOpen, cartInitialView, setCartInitialView, cart.length, view]);

  if (!isCartOpen) return null;

  const remaining = Math.max(0, settings.freeShippingThreshold - (cartSubtotal - couponDiscount));
  const progress = Math.min(
    100,
    Math.round(((cartSubtotal - couponDiscount) / Math.max(1, settings.freeShippingThreshold)) * 100),
  );

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await applyCoupon(couponInput)) setCouponInput('');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      let paymentReference: string | undefined;
      if (form.paymentMethod !== 'cod') {
        const payInit = await apiFetch<{ mode: string; order?: { id: string } }>('/api/payments/create-order', {
          method: 'POST',
          body: JSON.stringify({ amount: cartTotal }),
        });
        paymentReference = payInit.order?.id ?? `${form.paymentMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`;
        await apiFetch('/api/payments/verify', {
          method: 'POST',
          body: JSON.stringify({
            razorpay_order_id: paymentReference,
            razorpay_payment_id: `PAY-${Date.now()}`,
            razorpay_signature: 'test-mode',
          }),
        });
      }
      const order = await placeOrder({ ...form, paymentReference });
      setConfirmedOrder(order);
      setView('confirmation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="absolute inset-0 bg-[#231916]/55 backdrop-blur-[2px]" onClick={() => setIsCartOpen(false)} />

      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col bg-[#FFFCF7] border-l border-[#E5D7BF] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5D7BF]">
          <div className="flex items-center gap-2">
            {view === 'checkout' && (
              <button type="button" onClick={() => setView('bag')} className="p-1 text-[#453732] hover:text-[#7A1215] cursor-pointer">
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-xl font-semibold text-[#231916]">
              {view === 'bag' ? 'Shopping Cart' : view === 'checkout' ? 'Checkout' : 'Order Confirmed'}
            </h2>
          </div>
          <button type="button" onClick={() => setIsCartOpen(false)} className="p-1.5 rounded hover:bg-[#FAF5EC] cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {view === 'bag' && (
          <>
            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF5EC] border border-[#E5D7BF] text-[#7A1215] mb-4">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#231916]">Your cart is empty</h3>
                <p className="mt-2 text-sm text-[#6D5C55]">Add savories, bakery, beverages, ghee, dry fruits, or luxury hampers.</p>
                <button
                  type="button"
                  onClick={() => { setIsCartOpen(false); navigate('products'); }}
                  className="mt-5 rounded-md bg-[#7A1215] px-6 py-2.5 text-xs font-semibold text-[#FFF8EC] cursor-pointer"
                >
                  Explore Products
                </button>
              </div>
            ) : (
              <>
                <div className="px-6 py-3 bg-[#FAF5EC] border-b border-[#E5D7BF]">
                  <p className="text-xs text-[#453732]">
                    {remaining === 0
                      ? 'Complimentary shipping unlocked!'
                      : `Add ${formatINR(remaining)} more for complimentary shipping.`}
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#E5D7BF] overflow-hidden">
                    <div className="h-full bg-[#C9942A] transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#F1E8D8]">
                  {cart.map((item) => (
                    <div key={`${item.productId}-${item.variantLabel}`} className="flex gap-3.5 py-4 first:pt-1">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded bg-[#FAF5EC] border border-[#E5D7BF]">
                        <SafeImage src={item.image} alt={item.name} objectPosition={item.imagePosition} className="h-full w-full" />
                      </div>
                      <div className="flex flex-1 flex-col min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#231916] truncate">{item.name}</p>
                            <p className="text-xs text-[#6D5C55]">{item.variantLabel}</p>
                            {item.customization && (
                              <p className="mt-0.5 text-[11px] text-[#8C6414] truncate">
                                {item.customization.packaging} · {item.customization.wrapping}
                              </p>
                            )}
                          </div>
                          <button type="button" onClick={() => removeFromCart(item.productId, item.variantLabel)} className="p-1 text-[#8E7D75] hover:text-[#7A1215] cursor-pointer">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-auto pt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E5D7BF] rounded bg-white">
                            <button type="button" onClick={() => updateCartQty(item.productId, item.variantLabel, -1)} className="p-1.5 cursor-pointer">
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">{item.quantity}</span>
                            <button type="button" onClick={() => updateCartQty(item.productId, item.variantLabel, 1)} className="p-1.5 cursor-pointer">
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-semibold text-[#231916] tabular-nums">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E5D7BF] bg-white px-6 py-5 space-y-4">
                  <form onSubmit={handleCouponSubmit} className="space-y-1.5">
                    <label className="text-xs font-medium text-[#453732] flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-[#AD7B1B]" />
                      Discount Coupon (FESTIVE10 / WELCOME5)
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="flex-1 rounded-md border border-[#E5D7BF] bg-[#FFFCF7] px-3 py-2 text-xs"
                      />
                      <button type="submit" className="rounded-md border border-[#7A1215] px-4 py-2 text-xs font-semibold text-[#7A1215] cursor-pointer">
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="text-xs text-[#961A1E]">{couponError}</p>}
                    {couponCode && couponDiscount > 0 && (
                      <div className="flex justify-between text-xs text-emerald-800 pt-1">
                        <span>{couponCode} applied</span>
                        <button type="button" onClick={removeCoupon} className="underline cursor-pointer">Remove</button>
                      </div>
                    )}
                  </form>

                  <div className="space-y-1.5 text-sm border-t border-[#F1E8D8] pt-3">
                    <div className="flex justify-between text-[#6D5C55]">
                      <span>Subtotal</span>
                      <span className="tabular-nums">{formatINR(cartSubtotal)}</span>
                    </div>
                    {couponDiscount > 0 && (
                      <div className="flex justify-between text-emerald-800">
                        <span>Discount ({couponCode})</span>
                        <span className="tabular-nums">−{formatINR(couponDiscount)}</span>
                      </div>
                    )}
                    {taxAmount > 0 && (
                      <div className="flex justify-between text-[#6D5C55]">
                        <span>GST ({settings.taxPercent}%)</span>
                        <span className="tabular-nums">{formatINR(taxAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#6D5C55]">
                      <span>Delivery</span>
                      <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatINR(shippingFee)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold text-[#231916] pt-2 border-t border-[#F1E8D8]">
                      <span>Total</span>
                      <span className="tabular-nums">{formatINR(cartTotal)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setView('checkout')}
                    className="w-full rounded-md bg-[#7A1215] py-3 text-sm font-semibold text-[#FFF8EC] hover:bg-[#630E11] cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {view === 'checkout' && (
          <form onSubmit={handleCheckout} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3.5">
              {!razorpayConfigured && (
                <p className="text-[11px] text-[#6D5C55] bg-[#FAF5EC] border border-[#E5D7BF] rounded-md p-2.5">
                  Online payment runs in verified test mode until Razorpay keys are set in server environment variables.
                </p>
              )}
              {error && (
                <p className="text-xs text-[#7A1215] bg-[#FBF1F1] border border-[#7A1215]/30 rounded p-2.5">
                  {error}
                </p>
              )}

              <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Full Name *" className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2.5">
                <input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Mobile Number *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
              </div>
              <textarea required rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Complete Delivery Address *" className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs" />
                <input required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State *" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs" />
                <input
                  required
                  value={form.pinCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setForm({ ...form, pinCode: val });
                    checkPin(val);
                  }}
                  placeholder="PIN *"
                  className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs"
                />
              </div>
              {pinStatus && (
                <p className={`text-[11px] font-medium ${pinStatus.serviceable ? 'text-emerald-800' : 'text-[#A4161A]'}`}>
                  {pinStatus.message}
                </p>
              )}

              <div>
                <p className="text-xs font-medium text-[#453732] mb-2">Payment Method</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['cod', 'Cash on Delivery', settings.codEnabled !== false],
                      ['upi', 'UPI', settings.upiEnabled !== false],
                      ['card', 'Credit / Debit Card', settings.cardEnabled !== false],
                      ['netbanking', 'Net Banking', settings.netbankingEnabled !== false],
                    ] as const
                  )
                    .filter(([, , enabled]) => enabled)
                    .map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setForm({ ...form, paymentMethod: id })}
                        className={`rounded-md border py-2 text-xs font-semibold cursor-pointer ${
                          form.paymentMethod === id
                            ? 'border-[#7A1215] bg-[#FBF1F1] text-[#7A1215]'
                            : 'border-[#E5D7BF] bg-white text-[#453732]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5D7BF] bg-white px-6 py-4 space-y-3">
              <div className="flex justify-between font-semibold text-[#231916]">
                <span>Final Total</span>
                <span className="tabular-nums">{formatINR(cartTotal)}</span>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-[#7A1215] py-3 text-sm font-semibold text-[#FFF8EC] hover:bg-[#630E11] disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </form>
        )}

        {view === 'confirmation' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
            <h3 className="font-display text-2xl font-semibold text-[#231916]">
              Order #{confirmedOrder.orderId} Confirmed
            </h3>
            <p className="text-sm text-[#6D5C55]">
              Saved to the database! Track anytime from your Account page using Order ID <strong>{confirmedOrder.orderId}</strong>.
            </p>
            <div className="rounded-lg border border-[#E5D7BF] bg-white p-4 text-left text-xs space-y-2">
              <p className="font-semibold text-[#231916]">
                {confirmedOrder.customerName} · {confirmedOrder.city}, {confirmedOrder.state} {confirmedOrder.pinCode}
              </p>
              <p className="text-[#6D5C55]">Payment: {confirmedOrder.paymentMethod.toUpperCase()} ({confirmedOrder.paymentStatus})</p>
              <div className="border-t border-[#F1E8D8] pt-2 space-y-1">
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{item.quantity} × {item.name}</span>
                    <span className="tabular-nums font-medium">{formatINR(item.unitPrice * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#F1E8D8] pt-2 flex justify-between font-semibold text-sm">
                <span>Total Paid / Due</span>
                <span className="tabular-nums">{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setIsCartOpen(false); navigate('account'); }}
              className="w-full rounded-md bg-[#7A1215] py-3 text-sm font-semibold text-[#FFF8EC] cursor-pointer"
            >
              Track Order in Account
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
