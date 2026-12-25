import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatINR, OrderRecord } from '../types';

export default function AccountPage() {
  const { user, logout, setIsAuthOpen, navigate, showToast, refreshBootstrap } = useStore();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Guest / quick order tracking
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  // Change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const loadMyOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await apiFetch<{ orders: OrderRecord[] }>('/api/my-orders');
      setOrders(res.orders);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    loadMyOrders();
  }, [loadMyOrders]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = trackId.trim().toUpperCase();
    if (!id) return;
    setTracking(true);
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await apiFetch<{ order: OrderRecord }>(`/api/orders/track/${encodeURIComponent(id)}`);
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setTracking(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' });
      showToast(`Order ${orderId} cancelled`);
      await loadMyOrders();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg('');
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwMsg('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-[#FFFCF7]">
      <section className="bg-[#4A0A0C] py-12 text-white">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
              Customer Portal
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
              My Account & Orders
            </h1>
          </div>
          {user && (
            <div className="flex items-center gap-3">
              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C9942A] px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#231916]"
                >
                  <ShieldCheck className="h-4 w-4" /> Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-white/40 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-white hover:text-[#4A0A0C]"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {/* Public Order Tracker */}
        <section className="border border-[#E8DAC5] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#7A1215]" />
            <h2 className="font-serif text-2xl font-semibold text-[#231916]">Track Any Order</h2>
          </div>
          <p className="mt-1 text-sm text-[#6B574C]">
            Enter your unique Haldiram’s Order ID (for example <span className="font-mono">HLD-...</span>) to check live status.
          </p>
          <form onSubmit={handleTrack} className="mt-4 flex max-w-md gap-2">
            <input
              value={trackId}
              onChange={(e) => setTrackId(e.target.value)}
              placeholder="Enter Order ID"
              className="flex-1 border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2.5 text-sm uppercase outline-none focus:border-[#7A1215]"
            />
            <button
              type="submit"
              disabled={tracking}
              className="inline-flex cursor-pointer items-center gap-1.5 bg-[#7A1215] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
            >
              <Search className="h-3.5 w-3.5" /> {tracking ? '...' : 'Track'}
            </button>
          </form>
          {trackError && <p className="mt-3 text-xs font-medium text-[#A4161A]">{trackError}</p>}
          {trackedOrder && (
            <div className="mt-5 border border-[#E8DAC5] bg-[#FAF5EC] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-bold text-[#7A1215]">
                    {trackedOrder.orderId}
                  </p>
                  <p className="text-xs text-[#6B574C]">
                    Placed {new Date(trackedOrder.createdAt).toLocaleDateString('en-IN')} ·{' '}
                    {trackedOrder.city}, {trackedOrder.state}
                  </p>
                </div>
                <span className="bg-[#7A1215] px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-white">
                  {trackedOrder.orderStatus}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-6 border-t border-[#E8DAC5] pt-3 text-xs text-[#3F3029]">
                <span>Payment: <strong>{trackedOrder.paymentStatus}</strong></span>
                <span>Total: <strong>{formatINR(trackedOrder.total)}</strong></span>
                {trackedOrder.shippingPartner && (
                  <span>Courier: <strong>{trackedOrder.shippingPartner}</strong></span>
                )}
                {trackedOrder.trackingNumber && (
                  <span>Tracking #: <strong className="font-mono text-[#7A1215]">{trackedOrder.trackingNumber}</strong></span>
                )}
                {trackedOrder.estimatedDelivery && (
                  <span>ETA: <strong>{trackedOrder.estimatedDelivery}</strong></span>
                )}
                {trackedOrder.refundStatus !== 'None' && (
                  <span>Refund: <strong>{trackedOrder.refundStatus}</strong></span>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Account Profile + Order History */}
        {!user ? (
          <section className="border border-dashed border-[#DFCBB2] bg-white px-6 py-12 text-center">
            <UserIcon className="mx-auto h-9 w-9 text-[#C9942A]" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#231916]">
              Sign In to View Order History
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6B574C]">
              Create a customer account to sync your cart and wishlist across devices, view past orders, and manage cancellations.
            </p>
            <button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="mt-6 cursor-pointer bg-[#7A1215] px-7 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
            >
              Sign In / Create Account
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_1fr]">
            <section className="border border-[#E8DAC5] bg-white p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#231916]">My Orders</h2>
              {loadingOrders ? (
                <p className="mt-4 text-sm text-[#6B574C]">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <p className="mt-4 text-sm text-[#6B574C]">
                  You haven’t placed any orders under this account yet.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {orders.map((order) => (
                    <article key={order.orderId} className="border border-[#E8DAC5] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E5D5] pb-3">
                        <div>
                          <p className="font-mono text-sm font-bold text-[#7A1215]">
                            {order.orderId}
                          </p>
                          <p className="text-xs text-[#6B574C]">
                            {new Date(order.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="border border-[#7A1215]/30 bg-[#FAF5EC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#7A1215]">
                            {order.orderStatus}
                          </span>
                          {(order.orderStatus === 'Confirmed' || order.orderStatus === 'Preparing') && (
                            <button
                              type="button"
                              onClick={() => handleCancelOrder(order.orderId)}
                              className="inline-flex cursor-pointer items-center gap-1 border border-[#A4161A]/40 px-2.5 py-1 text-[11px] font-semibold text-[#A4161A] hover:bg-[#A4161A] hover:text-white"
                            >
                              <XCircle className="h-3 w-3" /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                      <ul className="mt-3 space-y-1 text-xs text-[#3F3029]">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex justify-between gap-2">
                            <span>
                              {item.name} ({item.variantLabel}) × {item.quantity}
                            </span>
                            <span className="tabular-nums font-medium">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[#F0E5D5] pt-2 text-xs font-semibold text-[#231916]">
                        <span>
                          Payment: {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                          {order.refundStatus !== 'None' ? ` · Refund: ${order.refundStatus}` : ''}
                        </span>
                        <span className="tabular-nums text-[#7A1215]">
                          Total: {formatINR(order.total)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Profile & Password */}
            <section className="space-y-6">
              <div className="border border-[#E8DAC5] bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-[#231916]">Profile</h2>
                <div className="mt-3 space-y-1 text-sm text-[#4A3830]">
                  <p><strong>{user.name}</strong></p>
                  <p>{user.email}</p>
                  {user.phone && <p>{user.phone}</p>}
                  <p className="text-xs uppercase tracking-[0.14em] text-[#7A1215]">
                    Role: {user.role}
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="border border-[#E8DAC5] bg-white p-6">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#7A1215]" />
                  <h2 className="font-serif text-xl font-semibold text-[#231916]">
                    Change Password
                  </h2>
                </div>
                <div className="mt-4 space-y-3">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm outline-none focus:border-[#7A1215]"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 characters)"
                    className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm outline-none focus:border-[#7A1215]"
                  />
                  {pwMsg && <p className="text-xs font-medium text-[#7A1215]">{pwMsg}</p>}
                  <button
                    type="submit"
                    disabled={pwBusy}
                    className="w-full cursor-pointer bg-[#7A1215] py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
                  >
                    {pwBusy ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
