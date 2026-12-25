import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  DbCategory,
  DbCoupon,
  DbNavItem,
  DbOrderItem,
  DbOrderStatus,
  DbProduct,
  DbUser,
  createSession,
  hashPassword,
  hashToken,
  loadDb,
  pushNotification,
  pushStockLog,
  safeCsvCell,
  safeImageUrl,
  sanitizeUser,
  saveDb,
  verifyPassword,
} from './server/db';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

interface AuthedRequest extends Request {
  authUser?: DbUser;
  authTokenHash?: string;
}

const PACKAGING_FEES: Record<string, number> = {
  'Crimson Velvet Keepsake Box': 0,
  'Cream Linen Chest': 120,
  'Walnut & Brass Keepsake Box': 250,
  'Burgundy & Gold Executive Box': 90,
};

const WRAPPING_FEES: Record<string, number> = {
  'Classic Satin Ribbon': 0,
  'Gold Foil & Satin Bow': 60,
  'Maroon Silk & Gold Tassel': 95,
  'Festive Marigold Wrap': 75,
};

const VALID_ORDER_STATUSES: DbOrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
  'Preparing',
  'Packed',
  'Dispatched',
];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getBearerUser(req: AuthedRequest): DbUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const rawToken = header.slice('Bearer '.length).trim();
  if (!rawToken) return null;
  const db = loadDb();
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const session = db.sessions.find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > now,
  );
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId && u.active);
  if (!user) return null;
  req.authTokenHash = tokenHash;
  return user;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = getBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = getBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Admin privileges required.' });
    return;
  }
  req.authUser = user;
  next();
}

function computeCouponDiscount(coupon: DbCoupon, subtotal: number): number {
  const type = coupon.discountType ?? 'percent';
  const value = coupon.discountValue ?? coupon.discountPercent ?? 0;
  let discount = 0;
  if (type === 'fixed') {
    discount = Math.round(value);
  } else {
    discount = Math.round((subtotal * value) / 100);
    if (coupon.maxDiscount && coupon.maxDiscount > 0) {
      discount = Math.min(discount, Math.round(coupon.maxDiscount));
    }
  }
  return Math.max(0, Math.min(discount, subtotal));
}

function restoreOrderStock(db: ReturnType<typeof loadDb>, orderItems: DbOrderItem[], orderId: string, actor: string, reason: string) {
  for (const item of orderItems) {
    const prod = db.products.find((p) => p.id === item.productId);
    const variant = prod?.variants.find((v) => v.label === item.variantLabel);
    if (prod && variant) {
      const prev = variant.stock;
      variant.stock += item.quantity;
      pushStockLog(db, {
        productId: prod.id,
        productName: prod.name,
        variantLabel: variant.label,
        sku: prod.sku,
        previousStock: prev,
        newStock: variant.stock,
        delta: item.quantity,
        reason: `${reason} (${orderId})`,
        actor,
      });
    }
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '5mb' }));

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  app.use('/uploads', express.static(UPLOADS_DIR));

  // ---------- SEO: robots.txt & dynamic sitemap.xml ----------
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /#admin\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = loadDb();
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticPages = ['', 'about', 'products', 'contact', 'faq', 'privacy', 'terms', 'shipping-policy', 'returns'];
    const urls = staticPages
      .map(
        (slug) =>
          `  <url><loc>${baseUrl}/${slug ? `#${slug}` : ''}</loc><changefreq>weekly</changefreq><priority>${slug ? '0.8' : '1.0'}</priority></url>`,
      )
      .concat(
        db.categories
          .filter((c) => c.active !== false)
          .map(
            (c) =>
              `  <url><loc>${baseUrl}/#${c.slug}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
          ),
      );
    const unique = Array.from(new Set(urls));
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${unique.join('\n')}\n</urlset>`,
      );
  });

  // ---------- PUBLIC BOOTSTRAP ----------
  app.get('/api/bootstrap', (_req, res) => {
    const db = loadDb();
    const hasAdminPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const adminExists = db.users.some((u) => u.role === 'admin');
    const { draft: _draft, ...publicHomepage } = db.homepageConfig;
    void _draft;

    res.json({
      categories: [...db.categories]
        .filter((c) => c.active !== false)
        .sort((a, b) => a.position - b.position),
      products: db.products.filter((p) => p.published),
      navItems: [...db.navItems]
        .filter((n) => n.enabled)
        .sort((a, b) => a.position - b.position),
      homepageConfig: publicHomepage,
      reviews: [...db.reviews]
        .filter((r) => (r.status ?? 'Approved') === 'Approved')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      settings: db.settings,
      adminSetupRequired: !adminExists && !hasAdminPasscode,
      hasAdminPasscode,
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    });
  });

  // ---------- SHIPPING PIN CHECK ----------
  app.get('/api/shipping/check-pin/:pin', (req, res) => {
    const pin = String(req.params.pin ?? '').trim();
    if (!/^\d{6}$/.test(pin)) {
      res.status(400).json({ serviceable: false, message: 'Enter a valid 6-digit Indian PIN code.' });
      return;
    }
    const db = loadDb();
    const list = db.settings.serviceablePinCodes ?? [];
    const serviceable = list.length === 0 || list.includes(pin);
    res.json({
      pin,
      serviceable,
      partner: db.settings.deliveryPartner || 'Standard Courier',
      estimatedDelivery: db.settings.estimatedDeliveryDays || '3–5 business days',
      message: serviceable
        ? `Delivery available in ${db.settings.estimatedDeliveryDays || '3–5 business days'}.`
        : 'Sorry, this PIN code is currently outside our delivery zone.',
    });
  });

  // ---------- AUTHENTICATION & RBAC ----------
  app.post('/api/auth/setup-admin', (req, res) => {
    const db = loadDb();
    const hasEnvPass = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (hasEnvPass) {
      res.status(403).json({ error: 'Admin passcode is managed by environment secrets.' });
      return;
    }
    if (db.users.some((u) => u.role === 'admin')) {
      res.status(403).json({ error: 'Admin account has already been claimed. Please sign in.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!name || !isValidEmail(email) || password.length < 8) {
      res.status(400).json({ error: 'Provide a valid name, email, and password (minimum 8 characters).' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const admin: DbUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: 'admin',
      staffTitle: 'Super Admin',
      permissions: ['all'],
      active: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(admin);
    pushNotification(db, 'system', 'Admin account created', `${admin.email} claimed administrator access.`);
    const token = createSession(db, admin);
    res.status(201).json({ token, user: sanitizeUser(admin) });
  });

  app.post('/api/auth/register', (req, res) => {
    const db = loadDb();
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const phone = String(req.body?.phone ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (!name || !isValidEmail(email) || password.length < 8) {
      res.status(400).json({ error: 'Provide your name, valid email, and password (8+ characters).' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const user: DbUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone,
      address,
      role: 'customer',
      active: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    const token = createSession(db, user);
    res.status(201).json({ token, user: sanitizeUser(user), wishlist: [], cart: [] });
  });

  app.post('/api/auth/login', (req, res) => {
    const db = loadDb();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const envAdminPass = process.env.ADMIN_PASSCODE?.trim();

    if (envAdminPass && req.body?.asAdmin === true) {
      const provided = Buffer.from(password);
      const expected = Buffer.from(envAdminPass);
      if (provided.length === expected.length && crypto.timingSafeEqual(provided, expected)) {
        let adminUser = db.users.find((u) => u.role === 'admin' && u.email === (email || 'admin@haldirams.com'));
        if (!adminUser) {
          const { salt, hash } = hashPassword(envAdminPass);
          adminUser = {
            id: `usr-admin-${crypto.randomUUID().slice(0, 6)}`,
            name: 'Store Administrator',
            email: email || 'admin@haldirams.com',
            role: 'admin',
            staffTitle: 'Super Admin',
            permissions: ['all'],
            active: true,
            passwordSalt: salt,
            passwordHash: hash,
            createdAt: new Date().toISOString(),
          };
          db.users.push(adminUser);
        }
        const token = createSession(db, adminUser);
        res.json({ token, user: sanitizeUser(adminUser), wishlist: [], cart: [] });
        return;
      }
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const user = db.users.find((u) => u.email === email);
    if (!user || !user.active || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (req.body?.asAdmin === true && user.role !== 'admin') {
      res.status(403).json({ error: 'This account does not have admin privileges.' });
      return;
    }
    const token = createSession(db, user);
    res.json({
      token,
      user: sanitizeUser(user),
      wishlist: db.wishlists[user.id] ?? [],
      cart: db.carts[user.id] ?? [],
    });
  });

  // Forgot & Reset Password (secure hashed one-time reset token)
  app.post('/api/auth/forgot-password', (req, res) => {
    const db = loadDb();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const user = db.users.find((u) => u.email === email && u.active);
    if (!user) {
      // Do not reveal account existence
      res.json({
        ok: true,
        message: 'If an account matches that email, a password reset code has been generated.',
      });
      return;
    }
    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db.passwordResets = db.passwordResets.filter((r) => r.email !== email && new Date(r.expiresAt).getTime() > Date.now());
    db.passwordResets.push({ tokenHash: hashToken(rawCode), email, expiresAt });
    saveDb(db);
    // In production with SMTP configured, email rawCode instead of returning it.
    res.json({
      ok: true,
      message: 'A 30-minute reset code has been generated. Configure SMTP in production to send via email.',
      previewResetCode: process.env.SMTP_HOST ? undefined : rawCode,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const db = loadDb();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const code = String(req.body?.code ?? '').trim().toUpperCase();
    const newPassword = String(req.body?.newPassword ?? '');
    if (!isValidEmail(email) || !code || newPassword.length < 8) {
      res.status(400).json({ error: 'Enter your email, reset code, and a new password (8+ characters).' });
      return;
    }
    const tokenHash = hashToken(code);
    const entry = db.passwordResets.find(
      (r) => r.email === email && r.tokenHash === tokenHash && new Date(r.expiresAt).getTime() > Date.now(),
    );
    if (!entry) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }
    const user = db.users.find((u) => u.email === email);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    db.passwordResets = db.passwordResets.filter((r) => r.email !== email);
    db.sessions = db.sessions.filter((s) => s.userId !== user.id);
    saveDb(db);
    res.json({ ok: true, message: 'Password reset successfully. Please sign in.' });
  });

  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    const user = getBearerUser(req);
    if (user && req.authTokenHash) {
      const db = loadDb();
      db.sessions = db.sessions.filter((s) => s.tokenHash !== req.authTokenHash);
      saveDb(db);
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.authUser!.id);
    if (!user || !verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    saveDb(db);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    res.json({
      user: sanitizeUser(req.authUser!),
      wishlist: db.wishlists[req.authUser!.id] ?? [],
      cart: db.carts[req.authUser!.id] ?? [],
    });
  });

  app.put('/api/user/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const raw = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    db.wishlists[req.authUser!.id] = raw.map((id: unknown) => String(id)).slice(0, 200);
    saveDb(db);
    res.json({ wishlist: db.wishlists[req.authUser!.id] });
  });

  app.put('/api/user/cart', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const raw = Array.isArray(req.body?.items) ? req.body.items : [];
    db.carts[req.authUser!.id] = raw.slice(0, 100);
    saveDb(db);
    res.json({ ok: true });
  });

  // ---------- COUPONS ----------
  app.post('/api/coupons/validate', (req, res) => {
    const db = loadDb();
    const code = String(req.body?.code ?? '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal ?? 0);
    const coupon = db.coupons.find((c) => c.code === code && c.active);
    if (!coupon) {
      res.status(404).json({ error: `Coupon "${code}" is invalid or inactive.` });
      return;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: `Coupon "${code}" has expired.` });
      return;
    }
    if (coupon.usageLimit && coupon.usageLimit > 0 && (coupon.usedCount ?? 0) >= coupon.usageLimit) {
      res.status(400).json({ error: `Coupon "${code}" has reached its usage limit.` });
      return;
    }
    if (subtotal < coupon.minOrderValue) {
      res.status(400).json({
        error: `Add ₹${(coupon.minOrderValue - subtotal).toLocaleString('en-IN')} more to use ${code}.`,
      });
      return;
    }
    const discountAmount = computeCouponDiscount(coupon, subtotal);
    res.json({
      code: coupon.code,
      discountType: coupon.discountType ?? 'percent',
      discountPercent: coupon.discountPercent,
      discountAmount,
    });
  });

  // ---------- ORDERS & AUTHORITATIVE SERVER PRICING ----------
  app.post('/api/orders', (req: AuthedRequest, res) => {
    const db = loadDb();
    const authedUser = getBearerUser(req);
    const body = req.body ?? {};
    const customerName = String(body.customerName ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const address = String(body.address ?? '').trim();
    const city = String(body.city ?? '').trim();
    const state = String(body.state ?? '').trim();
    const pinCode = String(body.pinCode ?? '').trim();
    const paymentMethod = ['cod', 'upi', 'card', 'netbanking'].includes(body.paymentMethod)
      ? body.paymentMethod
      : 'cod';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !phone || !address || !city || !pinCode || rawItems.length === 0) {
      res.status(400).json({ error: 'Complete delivery details and at least one item are required.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    // Payment method toggle check
    if (
      (paymentMethod === 'cod' && db.settings.codEnabled === false) ||
      (paymentMethod === 'upi' && db.settings.upiEnabled === false) ||
      (paymentMethod === 'card' && db.settings.cardEnabled === false) ||
      (paymentMethod === 'netbanking' && db.settings.netbankingEnabled === false)
    ) {
      res.status(400).json({ error: 'Selected payment method is currently unavailable.' });
      return;
    }
    // PIN serviceability check
    const pinList = db.settings.serviceablePinCodes ?? [];
    if (pinList.length > 0 && !pinList.includes(pinCode)) {
      res.status(400).json({ error: `PIN code ${pinCode} is currently outside our delivery area.` });
      return;
    }

    const verifiedItems: DbOrderItem[] = [];
    let subtotal = 0;

    for (const rawItem of rawItems) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(rawItem.quantity) || 1)));
      const product = db.products.find((p) => p.id === rawItem.productId && p.published);
      if (!product) {
        res.status(400).json({ error: 'One of the items in your cart is no longer available.' });
        return;
      }
      const variant =
        product.variants.find((v) => v.label === rawItem.variantLabel) ?? product.variants[0];
      if (!variant || variant.stock < qty) {
        res.status(400).json({
          error: `Insufficient stock for ${product.name} (${variant?.label ?? 'standard'}). Available: ${variant?.stock ?? 0}.`,
        });
        return;
      }

      const packaging = rawItem.customization?.packaging ? String(rawItem.customization.packaging) : undefined;
      const wrapping = rawItem.customization?.wrapping ? String(rawItem.customization.wrapping) : undefined;
      const packagingFee = packaging ? (PACKAGING_FEES[packaging] ?? 0) : 0;
      const wrappingFee = wrapping ? (WRAPPING_FEES[wrapping] ?? 0) : 0;

      const unitPrice = variant.price + packagingFee + wrappingFee;
      subtotal += unitPrice * qty;

      verifiedItems.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        variantLabel: variant.label,
        image: product.images[0] ?? '',
        unitPrice,
        mrp: variant.mrp + packagingFee + wrappingFee,
        quantity: qty,
        customization: rawItem.customization
          ? {
              packaging,
              wrapping,
              packagingFee,
              wrappingFee,
              message: rawItem.customization.message
                ? String(rawItem.customization.message).slice(0, 160)
                : undefined,
              recipientName: rawItem.customization.recipientName
                ? String(rawItem.customization.recipientName).slice(0, 80)
                : undefined,
              recipientPhone: rawItem.customization.recipientPhone
                ? String(rawItem.customization.recipientPhone).slice(0, 20)
                : undefined,
              deliveryDate: rawItem.customization.deliveryDate
                ? String(rawItem.customization.deliveryDate).slice(0, 20)
                : undefined,
            }
          : undefined,
      });
    }

    let appliedCode: string | null = null;
    let discount = 0;
    if (body.couponCode) {
      const code = String(body.couponCode).trim().toUpperCase();
      const coupon = db.coupons.find(
        (c) =>
          c.code === code &&
          c.active &&
          (!c.expiresAt || new Date(c.expiresAt).getTime() >= Date.now()) &&
          (!c.usageLimit || (c.usedCount ?? 0) < c.usageLimit) &&
          subtotal >= c.minOrderValue,
      );
      if (coupon) {
        appliedCode = coupon.code;
        discount = computeCouponDiscount(coupon, subtotal);
        coupon.usedCount = (coupon.usedCount ?? 0) + 1;
      }
    }

    const taxable = Math.max(0, subtotal - discount);
    const taxPercent = Math.max(0, Math.min(28, Number(db.settings.taxPercent ?? 0)));
    const taxAmount = Math.round((taxable * taxPercent) / 100);
    const shippingFee =
      taxable >= db.settings.freeShippingThreshold ? 0 : db.settings.standardShippingFee;
    const total = Math.max(0, taxable + taxAmount + shippingFee);

    db.orderCounter += 1;
    const orderId = `HLD-${db.orderCounter}`;

    for (const item of verifiedItems) {
      const product = db.products.find((p) => p.id === item.productId);
      if (!product) continue;
      const variant = product.variants.find((v) => v.label === item.variantLabel);
      if (variant) {
        const prev = variant.stock;
        variant.stock = Math.max(0, variant.stock - item.quantity);
        pushStockLog(db, {
          productId: product.id,
          productName: product.name,
          variantLabel: variant.label,
          sku: product.sku,
          previousStock: prev,
          newStock: variant.stock,
          delta: -item.quantity,
          reason: `Order placed (${orderId})`,
          actor: customerName,
        });
        if (variant.stock <= 10) {
          pushNotification(
            db,
            'stock',
            'Low stock alert',
            `${product.name} (${variant.label}) is down to ${variant.stock} unit(s).`,
          );
        }
      }
      product.popularity += item.quantity;
    }

    const order = {
      orderId,
      userId: authedUser?.id ?? null,
      customerName,
      email,
      phone,
      address,
      city,
      state,
      pinCode,
      paymentMethod,
      paymentStatus: (paymentMethod === 'cod' ? 'Pending' : 'Paid') as 'Pending' | 'Paid',
      paymentReference:
        paymentMethod === 'cod'
          ? undefined
          : body.paymentReference
            ? String(body.paymentReference).slice(0, 80)
            : `TEST-${Date.now().toString().slice(-6)}`,
      orderStatus: 'Confirmed' as DbOrderStatus,
      refundStatus: 'None' as const,
      shippingPartner: db.settings.deliveryPartner || 'Standard Courier',
      estimatedDelivery: db.settings.estimatedDeliveryDays || '3–5 business days',
      shippingStatus: 'Order Confirmed',
      items: verifiedItems,
      subtotal,
      discount,
      taxAmount,
      couponCode: appliedCode,
      shippingFee,
      total,
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    pushNotification(
      db,
      'order',
      `New Order ${orderId}`,
      `${customerName} placed an order worth ₹${total.toLocaleString('en-IN')} (${paymentMethod.toUpperCase()}).`,
    );
    if (authedUser) {
      db.carts[authedUser.id] = [];
      if (!authedUser.address) authedUser.address = `${address}, ${city}, ${state} - ${pinCode}`;
      if (!authedUser.phone) authedUser.phone = phone;
    }
    saveDb(db);
    res.status(201).json({ order });
  });

  // Optional Razorpay integration
  app.post('/api/payments/create-order', async (req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const amountPaise = Math.round(Number(req.body?.amount ?? 0) * 100);
    if (amountPaise <= 0) {
      res.status(400).json({ error: 'Invalid payment amount.' });
      return;
    }
    if (!keyId || !keySecret) {
      res.json({ mode: 'test', keyId: null, amountPaise });
      return;
    }
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `HLD-${Date.now()}`,
        }),
      });
      if (!rzpRes.ok) {
        res.status(502).json({ error: 'Failed to create Razorpay order.' });
        return;
      }
      const orderData = await rzpRes.json();
      res.json({ mode: 'live', keyId, order: orderData });
    } catch {
      res.status(502).json({ error: 'Payment gateway unreachable.' });
    }
  });

  app.post('/api/payments/verify', (req, res) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      res.json({ verified: true, mode: 'test' });
      return;
    }
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(String(razorpay_signature ?? ''));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
      return;
    }
    res.json({ verified: true, mode: 'live' });
  });

  app.get('/api/orders/track/:orderId', (req: AuthedRequest, res) => {
    const db = loadDb();
    const order = db.orders.find(
      (o) => o.orderId.toLowerCase() === String(req.params.orderId).toLowerCase(),
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const user = getBearerUser(req);
    const canSeeFull = user && (user.role === 'admin' || user.id === order.userId);
    res.json({
      order: canSeeFull
        ? order
        : {
            orderId: order.orderId,
            orderStatus: order.orderStatus,
            paymentStatus: order.paymentStatus,
            refundStatus: order.refundStatus,
            trackingNumber: order.trackingNumber,
            shippingPartner: order.shippingPartner,
            estimatedDelivery: order.estimatedDelivery,
            itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
            total: order.total,
            city: order.city,
            state: order.state,
            createdAt: order.createdAt,
          },
    });
  });

  app.get('/api/my-orders', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const orders = db.orders.filter(
      (o) => o.userId === req.authUser!.id || (o.email && o.email === req.authUser!.email),
    );
    res.json({ orders });
  });

  app.post('/api/orders/:orderId/cancel', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.orderId === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (req.authUser!.role !== 'admin' && order.userId !== req.authUser!.id) {
      res.status(403).json({ error: 'You cannot modify this order.' });
      return;
    }
    if (order.orderStatus === 'Delivered' || order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned') {
      res.status(400).json({ error: `Order cannot be cancelled while ${order.orderStatus}.` });
      return;
    }
    order.orderStatus = 'Cancelled';
    if (order.paymentStatus === 'Paid') order.refundStatus = 'Requested';
    restoreOrderStock(db, order.items, order.orderId, req.authUser!.name, 'Order cancelled stock restore');
    pushNotification(db, 'order', `Order ${order.orderId} cancelled`, `${req.authUser!.name} cancelled order ${order.orderId}.`);
    saveDb(db);
    res.json({ order });
  });

  // ---------- GENUINE REVIEWS ----------
  app.post('/api/reviews', (req: AuthedRequest, res) => {
    const db = loadDb();
    const user = getBearerUser(req);
    const productId = String(req.body?.productId ?? '').trim();
    const productName = String(req.body?.productName ?? '').trim();
    const authorName = String(req.body?.authorName ?? user?.name ?? '').trim();
    const city = String(req.body?.city ?? '').trim() || 'India';
    const rating = Math.max(1, Math.min(5, Math.round(Number(req.body?.rating ?? 5))));
    const comment = String(req.body?.comment ?? '').trim();

    if (!authorName || !comment || !productName) {
      res.status(400).json({ error: 'Please complete your name, product, and review comment.' });
      return;
    }
    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId,
      productName,
      userId: user?.id ?? null,
      authorName: authorName.slice(0, 80),
      city: city.slice(0, 60),
      rating,
      comment: comment.slice(0, 600),
      status: 'Approved' as const,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    pushNotification(db, 'review', `New ${rating}★ review`, `${authorName} reviewed ${productName}.`);
    saveDb(db);
    res.status(201).json({ review });
  });

  // ---------- CONTACT, BUSINESS & BULK INQUIRIES ----------
  app.post('/api/contact', (req, res) => {
    const db = loadDb();
    const body = req.body ?? {};
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const subject = String(body.subject ?? 'General Inquiry').trim();
    const message = String(body.message ?? '').trim();
    const type = ['general', 'business', 'bulk'].includes(body.type) ? body.type : 'general';

    if (!name || !isValidEmail(email) || !message) {
      res.status(400).json({ error: 'Please enter your name, a valid email, and a message.' });
      return;
    }
    const record = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      referenceId: `${type.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      type,
      name: name.slice(0, 100),
      email,
      phone: phone.slice(0, 25),
      subject: subject.slice(0, 120),
      companyName: body.companyName ? String(body.companyName).slice(0, 100) : undefined,
      quantity: body.quantity ? Number(body.quantity) : undefined,
      budget: body.budget ? String(body.budget).slice(0, 40) : undefined,
      deliveryDate: body.deliveryDate ? String(body.deliveryDate).slice(0, 20) : undefined,
      message: message.slice(0, 1500),
      status: 'New' as const,
      createdAt: new Date().toISOString(),
    };
    db.contactMessages.unshift(record);
    pushNotification(db, 'enquiry', `New ${type} enquiry`, `${name} sent "${subject}".`);
    saveDb(db);
    res.status(201).json({ inquiry: record });
  });

  // ---------- NEWSLETTER ----------
  app.post('/api/newsletter', (req, res) => {
    const db = loadDb();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!db.newsletterEmails.some((e) => e.email === email)) {
      db.newsletterEmails.unshift({ email, createdAt: new Date().toISOString() });
      saveDb(db);
    }
    res.status(201).json({ email });
  });

  // ---------- PROTECTED ADMIN API ----------
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const db = loadDb();
    const activeOrders = db.orders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const pendingOrders = db.orders.filter((o) =>
      ['Pending', 'Confirmed', 'Processing', 'Preparing', 'Packed'].includes(o.orderStatus),
    ).length;
    const completedOrders = db.orders.filter((o) => o.orderStatus === 'Delivered').length;
    const cancelledOrders = db.orders.filter((o) => o.orderStatus === 'Cancelled' || o.orderStatus === 'Returned').length;
    const lowStockProducts = db.products.filter((p) => p.variants.some((v) => v.stock <= 10));

    const revenueByCategory: Record<string, number> = {};
    const productSales: Record<string, { name: string; units: number; revenue: number; image: string }> = {};
    for (const order of activeOrders) {
      for (const item of order.items) {
        revenueByCategory[item.category] = (revenueByCategory[item.category] ?? 0) + item.unitPrice * item.quantity;
        const cur = productSales[item.productId] ?? { name: item.name, units: 0, revenue: 0, image: item.image };
        cur.units += item.quantity;
        cur.revenue += item.unitPrice * item.quantity;
        productSales[item.productId] = cur;
      }
    }

    const bestSelling = Object.entries(productSales)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    // Daily (7d), Weekly (4w), Monthly (6m) sales series
    const now = new Date();
    const dailySeries = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - idx));
      const key = d.toISOString().slice(0, 10);
      const rev = activeOrders.filter((o) => o.createdAt.slice(0, 10) === key).reduce((s, o) => s + o.total, 0);
      return { label: d.toLocaleDateString('en-IN', { weekday: 'short' }), value: rev };
    });

    const weeklySeries = Array.from({ length: 4 }, (_, idx) => {
      const end = new Date(now);
      end.setDate(now.getDate() - (3 - idx) * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 7);
      const rev = activeOrders
        .filter((o) => {
          const t = new Date(o.createdAt).getTime();
          return t >= start.getTime() && t <= end.getTime();
        })
        .reduce((s, o) => s + o.total, 0);
      return { label: `W${idx + 1}`, value: rev };
    });

    const monthlySeries = Array.from({ length: 6 }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const rev = activeOrders.filter((o) => o.createdAt.slice(0, 7) === key).reduce((s, o) => s + o.total, 0);
      return { label: d.toLocaleDateString('en-IN', { month: 'short' }), value: rev };
    });

    res.json({
      stats: {
        totalOrders: db.orders.length,
        totalRevenue,
        totalProducts: db.products.length,
        totalCustomers: db.users.filter((u) => u.role === 'customer').length,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        lowStockCount: lowStockProducts.length,
        unreadNotifications: db.notifications.filter((n) => !n.read).length,
        newsletterCount: db.newsletterEmails.length,
      },
      lowStockProducts: lowStockProducts.slice(0, 8),
      recentOrders: db.orders.slice(0, 6),
      bestSelling,
      revenueByCategory,
      charts: {
        daily: dailySeries,
        weekly: weeklySeries,
        monthly: monthlySeries,
      },
    });
  });

  // Products CRUD + Duplicate
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    res.json({ products: loadDb().products });
  });

  app.post('/api/admin/products', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    const body = req.body ?? {};
    const name = String(body.name ?? '').trim();
    const category = String(body.category ?? '').trim();
    if (!name || !category) {
      res.status(400).json({ error: 'Product name and category are required.' });
      return;
    }
    const id = `${category}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${crypto.randomUUID().slice(0, 4)}`;
    const variants = Array.isArray(body.variants) && body.variants.length > 0
      ? body.variants.map((v: Record<string, unknown>) => ({
          label: String(v.label ?? 'Standard'),
          weightGrams: Number(v.weightGrams ?? 250),
          mrp: Math.max(1, Number(v.mrp ?? 100)),
          price: Math.max(1, Number(v.price ?? v.mrp ?? 100)),
          stock: Math.max(0, Math.floor(Number(v.stock ?? 0))),
        }))
      : [{ label: '250g', weightGrams: 250, mrp: 150, price: 150, stock: 20 }];
    const images = Array.isArray(body.images) && body.images.length > 0
      ? body.images.map((img: unknown) => safeImageUrl(String(img))).filter(Boolean)
      : ['/src/assets/images/category_bikaneri_namkeen_1798218022910.jpg'];

    const product: DbProduct = {
      id,
      sku: String(body.sku ?? `HLD-${Date.now().toString().slice(-5)}`),
      name,
      category,
      subcategory: String(body.subcategory ?? 'Classic'),
      shortDescription: String(body.shortDescription ?? '').trim() || name,
      description: String(body.description ?? '').trim() || name,
      images,
      variants,
      ingredients: Array.isArray(body.ingredients) ? body.ingredients.map(String) : [],
      allergens: String(body.allergens ?? 'See pack label.'),
      nutrition: body.nutrition && typeof body.nutrition === 'object' ? {
        servingSize: String(body.nutrition.servingSize ?? ''),
        energy: String(body.nutrition.energy ?? ''),
        protein: String(body.nutrition.protein ?? ''),
        carbs: String(body.nutrition.carbs ?? ''),
        fat: String(body.nutrition.fat ?? ''),
      } : undefined,
      shelfLife: String(body.shelfLife ?? '6 months'),
      prepInstructions: body.prepInstructions ? String(body.prepInstructions) : undefined,
      prepTime: body.prepTime ? String(body.prepTime) : undefined,
      servings: body.servings ? String(body.servings) : undefined,
      isFeatured: Boolean(body.isFeatured),
      isBestSeller: Boolean(body.isBestSeller),
      isNewArrival: Boolean(body.isNewArrival ?? true),
      isTrending: Boolean(body.isTrending),
      published: body.published !== false,
      popularity: Number(body.popularity ?? 50),
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    for (const v of product.variants) {
      pushStockLog(db, {
        productId: product.id,
        productName: product.name,
        variantLabel: v.label,
        sku: product.sku,
        previousStock: 0,
        newStock: v.stock,
        delta: v.stock,
        reason: 'New product created',
        actor: req.authUser!.name,
      });
    }
    saveDb(db);
    res.status(201).json({ product });
  });

  app.post('/api/admin/products/:id/duplicate', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    const source = db.products.find((p) => p.id === req.params.id);
    if (!source) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const copy: DbProduct = {
      ...source,
      id: `${source.category}-${crypto.randomUUID().slice(0, 6)}`,
      sku: `${source.sku}-COPY`,
      name: `${source.name} (Copy)`,
      images: [...source.images],
      ingredients: [...source.ingredients],
      variants: source.variants.map((v) => ({ ...v })),
      published: false,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(copy);
    saveDb(db);
    res.status(201).json({ product: copy });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body ?? {};
    if (body.name !== undefined) product.name = String(body.name).trim();
    if (body.sku !== undefined) product.sku = String(body.sku).trim();
    if (body.category !== undefined) product.category = String(body.category).trim();
    if (body.subcategory !== undefined) product.subcategory = String(body.subcategory).trim();
    if (body.shortDescription !== undefined) product.shortDescription = String(body.shortDescription);
    if (body.description !== undefined) product.description = String(body.description);
    if (body.shelfLife !== undefined) product.shelfLife = String(body.shelfLife);
    if (body.allergens !== undefined) product.allergens = String(body.allergens);
    if (body.ingredients !== undefined && Array.isArray(body.ingredients)) {
      product.ingredients = body.ingredients.map(String);
    }
    if (body.nutrition && typeof body.nutrition === 'object') {
      product.nutrition = {
        servingSize: String(body.nutrition.servingSize ?? ''),
        energy: String(body.nutrition.energy ?? ''),
        protein: String(body.nutrition.protein ?? ''),
        carbs: String(body.nutrition.carbs ?? ''),
        fat: String(body.nutrition.fat ?? ''),
      };
    }
    if (body.images !== undefined && Array.isArray(body.images)) {
      const cleaned = body.images.map((u: unknown) => safeImageUrl(String(u))).filter(Boolean);
      if (cleaned.length > 0) product.images = cleaned;
    }
    if (body.variants !== undefined && Array.isArray(body.variants) && body.variants.length > 0) {
      const oldMap = new Map(product.variants.map((v) => [v.label, v.stock]));
      product.variants = body.variants.map((v: Record<string, unknown>) => {
        const label = String(v.label ?? 'Standard');
        const stock = Math.max(0, Math.floor(Number(v.stock ?? 0)));
        const prev = oldMap.get(label);
        if (prev !== undefined && prev !== stock) {
          pushStockLog(db, {
            productId: product.id,
            productName: product.name,
            variantLabel: label,
            sku: product.sku,
            previousStock: prev,
            newStock: stock,
            delta: stock - prev,
            reason: 'Admin product update',
            actor: req.authUser!.name,
          });
        }
        return {
          label,
          weightGrams: Number(v.weightGrams ?? 250),
          mrp: Math.max(1, Number(v.mrp ?? 100)),
          price: Math.max(1, Number(v.price ?? v.mrp ?? 100)),
          stock,
        };
      });
    }
    if (typeof body.isFeatured === 'boolean') product.isFeatured = body.isFeatured;
    if (typeof body.isBestSeller === 'boolean') product.isBestSeller = body.isBestSeller;
    if (typeof body.isNewArrival === 'boolean') product.isNewArrival = body.isNewArrival;
    if (typeof body.isTrending === 'boolean') product.isTrending = body.isTrending;
    if (typeof body.published === 'boolean') product.published = body.published;
    saveDb(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.products = db.products.filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Safe image upload
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const dataUrl = String(req.body?.dataUrl ?? '');
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
      return;
    }
    const mime = match[1];
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 2 MB or smaller.' });
      return;
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Categories CRUD (includes inactive categories for admin)
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    res.json({ categories: [...loadDb().categories].sort((a, b) => a.position - b.position) });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const db = loadDb();
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = String(req.body?.slug ?? name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    if (db.categories.some((c) => c.slug === slug)) {
      res.status(409).json({ error: 'Category slug already exists.' });
      return;
    }
    const cat: DbCategory = {
      id: slug,
      slug,
      name,
      tagline: String(req.body?.tagline ?? ''),
      description: String(req.body?.description ?? ''),
      image: safeImageUrl(String(req.body?.image ?? '')) || '/src/assets/images/hero_haldirams_feast_1798218021418.jpg',
      bannerImage: safeImageUrl(String(req.body?.bannerImage ?? '')) || '/src/assets/images/hero_haldirams_feast_1798218021418.jpg',
      position: Number(req.body?.position ?? db.categories.length + 1),
      active: req.body?.active !== false,
      subcategories: Array.isArray(req.body?.subcategories) ? req.body.subcategories.map(String) : [],
    };
    db.categories.push(cat);
    saveDb(db);
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const b = req.body ?? {};
    if (b.name !== undefined) cat.name = String(b.name).trim();
    if (b.tagline !== undefined) cat.tagline = String(b.tagline);
    if (b.description !== undefined) cat.description = String(b.description);
    if (b.position !== undefined) cat.position = Number(b.position);
    if (typeof b.active === 'boolean') cat.active = b.active;
    if (Array.isArray(b.subcategories)) cat.subcategories = b.subcategories.map(String);
    if (b.image !== undefined) {
      const safe = safeImageUrl(String(b.image));
      if (safe) cat.image = safe;
    }
    if (b.bannerImage !== undefined) {
      const safe = safeImageUrl(String(b.bannerImage));
      if (safe) cat.bannerImage = safe;
    }
    saveDb(db);
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Homepage Editor & Draft Preview
  app.get('/api/admin/homepage', requireAdmin, (_req, res) => {
    res.json({ homepageConfig: loadDb().homepageConfig });
  });

  app.put('/api/admin/homepage', requireAdmin, (req, res) => {
    const db = loadDb();
    const b = req.body ?? {};
    const publish = Boolean(b.publish);
    const cleaned = {
      heroBadge: String(b.heroBadge ?? db.homepageConfig.heroBadge),
      heroHeadline: String(b.heroHeadline ?? db.homepageConfig.heroHeadline),
      heroSubtitle: String(b.heroSubtitle ?? db.homepageConfig.heroSubtitle),
      heroImage: safeImageUrl(String(b.heroImage ?? '')) || db.homepageConfig.heroImage,
      heroPrimaryLabel: String(b.heroPrimaryLabel ?? db.homepageConfig.heroPrimaryLabel),
      heroSecondaryLabel: String(b.heroSecondaryLabel ?? db.homepageConfig.heroSecondaryLabel),
      promoBanners: Array.isArray(b.promoBanners)
        ? b.promoBanners.map((p: Record<string, unknown>, i: number) => ({
            id: String(p.id ?? `promo-${i}`),
            title: String(p.title ?? ''),
            subtitle: String(p.subtitle ?? ''),
            code: String(p.code ?? '').toUpperCase(),
            active: p.active !== false,
          }))
        : db.homepageConfig.promoBanners,
      sectionOrder: Array.isArray(b.sectionOrder) ? b.sectionOrder.map(String) : db.homepageConfig.sectionOrder,
      hiddenSections: Array.isArray(b.hiddenSections) ? b.hiddenSections.map(String) : db.homepageConfig.hiddenSections,
    };
    if (publish) {
      db.homepageConfig = { ...cleaned, draft: null };
      db.settings.heroHeadline = cleaned.heroHeadline;
      db.settings.heroSubtitle = cleaned.heroSubtitle;
      db.settings.heroImage = cleaned.heroImage;
    } else {
      db.homepageConfig.draft = cleaned;
    }
    saveDb(db);
    res.json({ homepageConfig: db.homepageConfig });
  });

  app.post('/api/admin/homepage/publish', requireAdmin, (_req, res) => {
    const db = loadDb();
    if (db.homepageConfig.draft) {
      const d = db.homepageConfig.draft;
      db.homepageConfig = { ...d, draft: null };
      db.settings.heroHeadline = d.heroHeadline;
      db.settings.heroSubtitle = d.heroSubtitle;
      db.settings.heroImage = d.heroImage;
      saveDb(db);
    }
    res.json({ homepageConfig: db.homepageConfig });
  });

  // Navigation Menu Manager
  app.get('/api/admin/navigation', requireAdmin, (_req, res) => {
    res.json({ navItems: [...loadDb().navItems].sort((a, b) => a.position - b.position) });
  });

  app.put('/api/admin/navigation', requireAdmin, (req, res) => {
    const db = loadDb();
    const raw = Array.isArray(req.body?.navItems) ? req.body.navItems : [];
    const cleaned: DbNavItem[] = raw.map((item: Record<string, unknown>, idx: number) => ({
      id: String(item.id ?? `nav-${crypto.randomUUID().slice(0, 6)}`),
      label: String(item.label ?? 'Link').trim(),
      target: String(item.target ?? 'home').trim(),
      position: Number(item.position ?? idx + 1),
      enabled: item.enabled !== false,
      children: Array.isArray(item.children)
        ? item.children.map((ch: Record<string, unknown>, cIdx: number) => ({
            id: String(ch.id ?? `sub-${idx}-${cIdx}`),
            label: String(ch.label ?? '').trim(),
            target: String(ch.target ?? 'products').trim(),
          })).filter((c: { label: string }) => c.label.length > 0)
        : [],
    })).filter((n: DbNavItem) => n.label.length > 0);
    db.navItems = cleaned;
    saveDb(db);
    res.json({ navItems: db.navItems });
  });

  // Inventory & Stock Logs
  app.get('/api/admin/inventory', requireAdmin, (_req, res) => {
    const db = loadDb();
    const rows = db.products.flatMap((p) =>
      p.variants.map((v) => ({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        variantLabel: v.label,
        stock: v.stock,
        price: v.price,
        status: v.stock === 0 ? 'Out of Stock' : v.stock <= 10 ? 'Low Stock' : 'In Stock',
      })),
    );
    const totalUnits = rows.reduce((s, r) => s + r.stock, 0);
    res.json({
      summary: {
        totalSkus: rows.length,
        totalUnits,
        lowStock: rows.filter((r) => r.status === 'Low Stock').length,
        outOfStock: rows.filter((r) => r.status === 'Out of Stock').length,
      },
      rows,
      stockLogs: db.stockLogs.slice(0, 100),
    });
  });

  app.patch('/api/admin/inventory/adjust', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    const { productId, variantLabel, newStock, reason } = req.body ?? {};
    const product = db.products.find((p) => p.id === String(productId));
    const variant = product?.variants.find((v) => v.label === String(variantLabel));
    if (!product || !variant) {
      res.status(404).json({ error: 'Product variant not found.' });
      return;
    }
    const targetStock = Math.max(0, Math.floor(Number(newStock)));
    const prev = variant.stock;
    variant.stock = targetStock;
    pushStockLog(db, {
      productId: product.id,
      productName: product.name,
      variantLabel: variant.label,
      sku: product.sku,
      previousStock: prev,
      newStock: targetStock,
      delta: targetStock - prev,
      reason: String(reason ?? 'Manual stock adjustment').slice(0, 120),
      actor: req.authUser!.name,
    });
    saveDb(db);
    res.json({ ok: true, stock: targetStock });
  });

  // Orders & Refunds (all 8 statuses + tracking)
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: loadDb().orders });
  });

  app.patch('/api/admin/orders/:orderId', requireAdmin, (req: AuthedRequest, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.orderId === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const prevStatus = order.orderStatus;
    if (req.body?.orderStatus && VALID_ORDER_STATUSES.includes(req.body.orderStatus)) {
      order.orderStatus = req.body.orderStatus;
      order.shippingStatus = req.body.orderStatus;
      // Restore stock once if transitioning to Cancelled or Returned
      if (
        (order.orderStatus === 'Cancelled' || order.orderStatus === 'Returned') &&
        prevStatus !== 'Cancelled' &&
        prevStatus !== 'Returned'
      ) {
        restoreOrderStock(db, order.items, order.orderId, req.authUser!.name, `Order ${order.orderStatus.toLowerCase()} stock restore`);
      }
    }
    if (req.body?.refundStatus && ['None', 'Requested', 'Processed'].includes(req.body.refundStatus)) {
      order.refundStatus = req.body.refundStatus;
      if (req.body.refundStatus === 'Processed') order.paymentStatus = 'Refunded';
    }
    if (req.body?.paymentStatus && ['Pending', 'Paid', 'Refunded'].includes(req.body.paymentStatus)) {
      order.paymentStatus = req.body.paymentStatus;
    }
    if (req.body?.trackingNumber !== undefined) order.trackingNumber = String(req.body.trackingNumber).trim().slice(0, 80);
    if (req.body?.shippingPartner !== undefined) order.shippingPartner = String(req.body.shippingPartner).trim().slice(0, 80);
    if (req.body?.estimatedDelivery !== undefined) order.estimatedDelivery = String(req.body.estimatedDelivery).trim().slice(0, 40);
    saveDb(db);
    res.json({ order });
  });

  // Customers & Staff Management
  app.get('/api/admin/customers', requireAdmin, (_req, res) => {
    const db = loadDb();
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const userOrders = db.orders.filter((o) => o.userId === u.id || o.email === u.email);
        return {
          ...sanitizeUser(u),
          orderCount: userOrders.length,
          totalSpent: userOrders
            .filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned')
            .reduce((s, o) => s + o.total, 0),
          orders: userOrders,
        };
      });
    res.json({ customers });
  });

  app.patch('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.params.id && u.role === 'customer');
    if (!user) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') user.active = req.body.active;
    saveDb(db);
    res.json({ customer: sanitizeUser(user) });
  });

  app.get('/api/admin/staff', requireAdmin, (_req, res) => {
    res.json({
      staff: loadDb()
        .users.filter((u) => u.role === 'admin')
        .map(sanitizeUser),
    });
  });

  app.post('/api/admin/staff', requireAdmin, (req, res) => {
    const db = loadDb();
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const staffTitle = String(req.body?.staffTitle ?? 'Store Manager').trim();
    const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map(String) : ['all'];
    if (!name || !isValidEmail(email) || password.length < 8) {
      res.status(400).json({ error: 'Enter name, valid email, and password (8+ chars).' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'Email is already registered.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const staff: DbUser = {
      id: `usr-stf-${crypto.randomUUID().slice(0, 6)}`,
      name,
      email,
      role: 'admin',
      staffTitle,
      permissions,
      active: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(staff);
    saveDb(db);
    res.status(201).json({ member: sanitizeUser(staff) });
  });

  app.patch('/api/admin/staff/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const member = db.users.find((u) => u.id === req.params.id && u.role === 'admin');
    if (!member) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') member.active = req.body.active;
    if (req.body?.staffTitle !== undefined) member.staffTitle = String(req.body.staffTitle).trim();
    if (Array.isArray(req.body?.permissions)) member.permissions = req.body.permissions.map(String);
    saveDb(db);
    res.json({ member: sanitizeUser(member) });
  });

  // Coupons CRUD (Percent & Fixed + Max Discount + Usage Limits)
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    res.json({ coupons: loadDb().coupons });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const db = loadDb();
    const code = String(req.body?.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const discountType: 'percent' | 'fixed' = req.body?.discountType === 'fixed' ? 'fixed' : 'percent';
    const rawVal = Number(req.body?.discountValue ?? req.body?.discountPercent ?? 10);
    const discountValue = discountType === 'percent' ? Math.max(1, Math.min(80, rawVal)) : Math.max(1, rawVal);
    if (!code) {
      res.status(400).json({ error: 'Valid coupon code is required.' });
      return;
    }
    if (db.coupons.some((c) => c.code === code)) {
      res.status(409).json({ error: 'Coupon code already exists.' });
      return;
    }
    const coupon: DbCoupon = {
      id: `cpn-${crypto.randomUUID().slice(0, 6)}`,
      code,
      discountType,
      discountValue,
      discountPercent: discountType === 'percent' ? discountValue : 0,
      maxDiscount: Number(req.body?.maxDiscount ?? 0) || undefined,
      minOrderValue: Math.max(0, Number(req.body?.minOrderValue ?? 0)),
      usageLimit: Number(req.body?.usageLimit ?? 0) || undefined,
      usedCount: 0,
      expiresAt: String(req.body?.expiresAt ?? '2027-12-31'),
      active: req.body?.active !== false,
    };
    db.coupons.unshift(coupon);
    saveDb(db);
    res.status(201).json({ coupon });
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const c = db.coupons.find((x) => x.id === req.params.id);
    if (!c) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    if (req.body?.discountType === 'fixed' || req.body?.discountType === 'percent') c.discountType = req.body.discountType;
    if (req.body?.discountValue !== undefined) {
      const val = Number(req.body.discountValue);
      c.discountValue = (c.discountType ?? 'percent') === 'percent' ? Math.max(1, Math.min(80, val)) : Math.max(1, val);
      c.discountPercent = (c.discountType ?? 'percent') === 'percent' ? c.discountValue : 0;
    }
    if (req.body?.maxDiscount !== undefined) c.maxDiscount = Number(req.body.maxDiscount) || undefined;
    if (req.body?.usageLimit !== undefined) c.usageLimit = Number(req.body.usageLimit) || undefined;
    if (req.body?.minOrderValue !== undefined) c.minOrderValue = Math.max(0, Number(req.body.minOrderValue));
    if (req.body?.expiresAt !== undefined) c.expiresAt = String(req.body.expiresAt);
    if (typeof req.body?.active === 'boolean') c.active = req.body.active;
    saveDb(db);
    res.json({ coupon: c });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.coupons = db.coupons.filter((x) => x.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Messages & Reviews Moderation
  app.get('/api/admin/messages', requireAdmin, (_req, res) => {
    res.json({ messages: loadDb().contactMessages });
  });

  app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const msg = db.contactMessages.find((m) => m.id === req.params.id);
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    if (['New', 'Reviewed', 'Resolved'].includes(req.body?.status)) msg.status = req.body.status;
    saveDb(db);
    res.json({ message: msg });
  });

  app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
    res.json({ reviews: loadDb().reviews });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const rev = db.reviews.find((r) => r.id === req.params.id);
    if (!rev) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    if (['Pending', 'Approved', 'Rejected'].includes(req.body?.status)) {
      rev.status = req.body.status;
    }
    if (req.body?.adminReply !== undefined) {
      rev.adminReply = String(req.body.adminReply).trim().slice(0, 600);
      rev.repliedAt = new Date().toISOString();
    }
    saveDb(db);
    res.json({ review: rev });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Notifications
  app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
    res.json({ notifications: loadDb().notifications });
  });

  app.patch('/api/admin/notifications/read-all', requireAdmin, (_req, res) => {
    const db = loadDb();
    db.notifications.forEach((n) => { n.read = true; });
    saveDb(db);
    res.json({ ok: true });
  });

  app.patch('/api/admin/notifications/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const n = db.notifications.find((x) => x.id === req.params.id);
    if (n) {
      n.read = true;
      saveDb(db);
    }
    res.json({ ok: true });
  });

  // Reports & Analytics + Safe CSV Export
  app.get('/api/admin/reports', requireAdmin, (_req, res) => {
    const db = loadDb();
    const activeOrders = db.orders.filter((o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'Returned');
    const now = Date.now();
    const dayMs = 86400000;
    const sumSince = (days: number) =>
      activeOrders.filter((o) => now - new Date(o.createdAt).getTime() <= days * dayMs).reduce((s, o) => s + o.total, 0);

    const catMap: Record<string, { category: string; units: number; revenue: number }> = {};
    const prodMap: Record<string, { name: string; sku: string; category: string; units: number; revenue: number }> = {};
    for (const o of activeOrders) {
      for (const item of o.items) {
        const c = catMap[item.category] ?? { category: item.category, units: 0, revenue: 0 };
        c.units += item.quantity;
        c.revenue += item.unitPrice * item.quantity;
        catMap[item.category] = c;

        const pObj = db.products.find((x) => x.id === item.productId);
        const p = prodMap[item.productId] ?? { name: item.name, sku: pObj?.sku ?? '', category: item.category, units: 0, revenue: 0 };
        p.units += item.quantity;
        p.revenue += item.unitPrice * item.quantity;
        prodMap[item.productId] = p;
      }
    }

    res.json({
      salesSummary: {
        daily: sumSince(1),
        weekly: sumSince(7),
        monthly: sumSince(30),
        annual: sumSince(365),
        totalOrders: db.orders.length,
        avgOrderValue: activeOrders.length ? Math.round(activeOrders.reduce((s, o) => s + o.total, 0) / activeOrders.length) : 0,
      },
      categoryPerformance: Object.values(catMap).sort((a, b) => b.revenue - a.revenue),
      productPerformance: Object.values(prodMap).sort((a, b) => b.revenue - a.revenue),
    });
  });

  app.get('/api/admin/reports/export', requireAdmin, (req, res) => {
    const db = loadDb();
    const type = String(req.query.type ?? 'orders');
    let lines: string[] = [];
    if (type === 'products') {
      lines = ['SKU,Name,Category,Subcategory,Published,Variants,Total Stock'];
      for (const p of db.products) {
        const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
        lines.push([p.sku, p.name, p.category, p.subcategory, p.published, p.variants.length, totalStock].map(safeCsvCell).join(','));
      }
    } else if (type === 'customers') {
      lines = ['Name,Email,Phone,Active,Orders,Total Spent,Joined'];
      for (const u of db.users.filter((x) => x.role === 'customer')) {
        const uo = db.orders.filter((o) => o.userId === u.id || o.email === u.email);
        const spent = uo.filter((o) => o.orderStatus !== 'Cancelled').reduce((s, o) => s + o.total, 0);
        lines.push([u.name, u.email, u.phone ?? '', u.active, uo.length, spent, u.createdAt.slice(0, 10)].map(safeCsvCell).join(','));
      }
    } else if (type === 'inventory') {
      lines = ['SKU,Product,Category,Variant,Price,Stock'];
      for (const p of db.products) {
        for (const v of p.variants) {
          lines.push([p.sku, p.name, p.category, v.label, v.price, v.stock].map(safeCsvCell).join(','));
        }
      }
    } else {
      lines = ['Order ID,Date,Customer,Email,Phone,City,State,Payment,Payment Status,Order Status,Subtotal,Discount,Tax,Shipping,Total'];
      for (const o of db.orders) {
        lines.push([
          o.orderId, o.createdAt.slice(0, 10), o.customerName, o.email, o.phone,
          o.city, o.state, o.paymentMethod, o.paymentStatus, o.orderStatus,
          o.subtotal, o.discount, o.taxAmount ?? 0, o.shippingFee, o.total,
        ].map(safeCsvCell).join(','));
      }
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="haldirams-${type}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send('\uFEFF' + lines.join('\n'));
  });

  // Website Settings & Content
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const db = loadDb();
    const b = req.body ?? {};
    const stringFields = [
      'brandName',
      'promoBarText',
      'heroHeadline',
      'heroSubtitle',
      'aboutTitle',
      'aboutIntro',
      'mission',
      'vision',
      'contactEmail',
      'contactPhone',
      'contactAddress',
      'supportHours',
      'footerNote',
      'deliveryPartner',
      'estimatedDeliveryDays',
      'privacyPolicy',
      'termsConditions',
      'shippingPolicy',
      'returnPolicy',
      'currencySymbol',
    ] as const;
    for (const f of stringFields) {
      if (b[f] !== undefined) db.settings[f] = String(b[f]);
    }
    if (b.logoUrl !== undefined) db.settings.logoUrl = safeImageUrl(String(b.logoUrl));
    if (b.faviconUrl !== undefined) db.settings.faviconUrl = safeImageUrl(String(b.faviconUrl));
    if (b.heroImage !== undefined) {
      const safe = safeImageUrl(String(b.heroImage));
      if (safe) db.settings.heroImage = safe;
    }
    if (b.freeShippingThreshold !== undefined) db.settings.freeShippingThreshold = Math.max(0, Number(b.freeShippingThreshold));
    if (b.standardShippingFee !== undefined) db.settings.standardShippingFee = Math.max(0, Number(b.standardShippingFee));
    if (b.taxPercent !== undefined) db.settings.taxPercent = Math.max(0, Math.min(28, Number(b.taxPercent)));
    if (typeof b.codEnabled === 'boolean') db.settings.codEnabled = b.codEnabled;
    if (typeof b.upiEnabled === 'boolean') db.settings.upiEnabled = b.upiEnabled;
    if (typeof b.cardEnabled === 'boolean') db.settings.cardEnabled = b.cardEnabled;
    if (typeof b.netbankingEnabled === 'boolean') db.settings.netbankingEnabled = b.netbankingEnabled;
    if (Array.isArray(b.serviceablePinCodes)) {
      db.settings.serviceablePinCodes = b.serviceablePinCodes.map((p: unknown) => String(p).trim()).filter((p: string) => /^\d{6}$/.test(p));
    }
    if (b.socialLinks && typeof b.socialLinks === 'object') {
      db.settings.socialLinks = {
        facebook: safeImageUrl(String(b.socialLinks.facebook ?? '')),
        instagram: safeImageUrl(String(b.socialLinks.instagram ?? '')),
        youtube: safeImageUrl(String(b.socialLinks.youtube ?? '')),
        twitter: safeImageUrl(String(b.socialLinks.twitter ?? '')),
      };
    }
    if (Array.isArray(b.faqs)) {
      db.settings.faqs = b.faqs
        .map((f: Record<string, unknown>, i: number) => ({
          id: String(f.id ?? `faq-${i}`),
          question: String(f.question ?? '').trim(),
          answer: String(f.answer ?? '').trim(),
        }))
        .filter((f: { question: string; answer: string }) => f.question && f.answer);
    }
    saveDb(db);
    res.json({ settings: db.settings });
  });

  // Secure Backup Snapshot
  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const db = loadDb();
    const snapshot = {
      exportedAt: new Date().toISOString(),
      categories: db.categories,
      products: db.products,
      navItems: db.navItems,
      homepageConfig: db.homepageConfig,
      coupons: db.coupons,
      orders: db.orders,
      reviews: db.reviews,
      contactMessages: db.contactMessages,
      stockLogs: db.stockLogs,
      customers: db.users.map(sanitizeUser),
      newsletterEmails: db.newsletterEmails,
      settings: db.settings,
    };
    res.setHeader('Content-Disposition', `attachment; filename="haldirams-backup-${new Date().toISOString().split('T')[0]}.json"`);
    res.json(snapshot);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Haldiram's e-commerce server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
