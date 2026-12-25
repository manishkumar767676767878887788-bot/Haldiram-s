import { apiFetch, getAuthToken } from '../../lib/api';
import { CatalogProduct, OrderRecord, SiteSettings } from '../../types';

export interface DashboardData {
  stats: {
    totalOrders: number;
    totalRevenue: number;
    totalProducts: number;
    totalCustomers: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    lowStockCount: number;
    unreadNotifications: number;
    newsletterCount: number;
  };
  lowStockProducts: CatalogProduct[];
  recentOrders: OrderRecord[];
  bestSelling: { id: string; name: string; units: number; revenue: number; image: string }[];
  revenueByCategory: Record<string, number>;
  charts: {
    daily: { label: string; value: number }[];
    weekly: { label: string; value: number }[];
    monthly: { label: string; value: number }[];
  };
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function uploadImageFile(file: File): Promise<string> {
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Image size must be 2 MB or smaller.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
  const res = await apiFetch<{ url: string }>('/api/admin/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
  return res.url;
}

export async function downloadAuthedFile(url: string, filename: string): Promise<void> {
  const token = getAuthToken();
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Download failed.');
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export function downloadInvoiceHtml(order: OrderRecord, settings: SiteSettings): void {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e5d7bf">${escapeHtml(item.name)} (${escapeHtml(item.variantLabel)})${
          item.customization?.packaging
            ? `<div style="font-size:11px;color:#666">Box: ${escapeHtml(item.customization.packaging)}${
                item.customization.wrapping ? ` · Wrap: ${escapeHtml(item.customization.wrapping)}` : ''
              }${item.customization.message ? ` · Note: "${escapeHtml(item.customization.message)}"` : ''}</div>`
            : ''
        }</td>
        <td style="padding:8px;border-bottom:1px solid #e5d7bf;text-align:center">${item.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #e5d7bf;text-align:right">₹${Math.round(item.unitPrice)}</td>
        <td style="padding:8px;border-bottom:1px solid #e5d7bf;text-align:right">₹${Math.round(item.unitPrice * item.quantity)}</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>Invoice ${escapeHtml(order.orderId)}</title></head>
<body style="font-family:Arial,sans-serif;max-width:760px;margin:32px auto;padding:24px;color:#231916;border:1px solid #e5d7bf">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #7A1215;padding-bottom:16px">
    <div>
      <h1 style="margin:0;color:#7A1215;font-size:26px">${escapeHtml(settings.brandName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#5c4a40">${escapeHtml(settings.contactAddress)}</p>
      <p style="margin:2px 0 0;font-size:12px;color:#5c4a40">${escapeHtml(settings.contactEmail)} · ${escapeHtml(settings.contactPhone)}</p>
    </div>
    <div style="text-align:right">
      <h2 style="margin:0;font-size:18px">TAX INVOICE</h2>
      <p style="margin:4px 0 0;font-family:monospace;font-weight:bold;color:#7A1215">${escapeHtml(order.orderId)}</p>
      <p style="margin:2px 0 0;font-size:12px">${escapeHtml(new Date(order.createdAt).toLocaleString('en-IN'))}</p>
    </div>
  </div>
  <div style="margin:18px 0;font-size:13px">
    <strong>Bill &amp; Ship To:</strong><br/>
    ${escapeHtml(order.customerName)}<br/>
    ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.state)} - ${escapeHtml(order.pinCode)}<br/>
    Phone: ${escapeHtml(order.phone)} · Email: ${escapeHtml(order.email)}
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:16px">
    <thead>
      <tr style="background:#FAF5EC">
        <th style="padding:8px;text-align:left;border-bottom:1px solid #c9942a">Item</th>
        <th style="padding:8px;text-align:center;border-bottom:1px solid #c9942a">Qty</th>
        <th style="padding:8px;text-align:right;border-bottom:1px solid #c9942a">Rate</th>
        <th style="padding:8px;text-align:right;border-bottom:1px solid #c9942a">Amount</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div style="margin-top:16px;text-align:right;font-size:13px;line-height:1.7">
    <div>Subtotal: ₹${Math.round(order.subtotal)}</div>
    ${order.discount > 0 ? `<div>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}: -₹${Math.round(order.discount)}</div>` : ''}
    ${order.taxAmount && order.taxAmount > 0 ? `<div>GST: ₹${Math.round(order.taxAmount)}</div>` : ''}
    <div>Shipping: ₹${Math.round(order.shippingFee)}</div>
    <div style="font-size:16px;font-weight:bold;color:#7A1215;margin-top:6px">Total: ₹${Math.round(order.total)}</div>
    <div style="font-size:12px;color:#5c4a40">Payment: ${escapeHtml(order.paymentMethod.toUpperCase())} (${escapeHtml(order.paymentStatus)}) · Status: ${escapeHtml(order.orderStatus)}</div>
    ${order.trackingNumber ? `<div style="font-size:12px;color:#5c4a40">Tracking: ${escapeHtml(order.trackingNumber)} (${escapeHtml(order.shippingPartner || '')})</div>` : ''}
  </div>
  <p style="margin-top:28px;font-size:11px;color:#7b6559;text-align:center">Thank you for shopping with ${escapeHtml(settings.brandName)}. Press Ctrl+P / Cmd+P to save as PDF.</p>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `invoice-${order.orderId}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
