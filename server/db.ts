import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_HOMEPAGE_CONFIG,
  INITIAL_NAV_ITEMS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from './seedData';

export interface DbUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer' | 'admin';
  staffTitle?: string;
  permissions?: string[];
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface DbSession {
  tokenHash: string;
  userId: string;
  role: 'customer' | 'admin';
  expiresAt: string;
}

export interface DbPasswordReset {
  tokenHash: string;
  email: string;
  expiresAt: string;
}

export interface DbProductVariant {
  label: string;
  weightGrams: number;
  mrp: number;
  price: number;
  stock: number;
}

export interface DbProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  subcategory: string;
  shortDescription: string;
  description: string;
  images: string[];
  imagePosition?: string;
  variants: DbProductVariant[];
  ingredients: string[];
  allergens: string;
  nutrition?: {
    servingSize: string;
    energy: string;
    protein: string;
    carbs: string;
    fat: string;
  };
  prepInstructions?: string;
  prepTime?: string;
  servings?: string;
  shelfLife: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isTrending?: boolean;
  published: boolean;
  popularity: number;
  createdAt: string;
}

export interface DbCategory {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image: string;
  bannerImage: string;
  position: number;
  active?: boolean;
  subcategories: string[];
}

export interface DbNavChild {
  id: string;
  label: string;
  target: string;
}

export interface DbNavItem {
  id: string;
  label: string;
  target: string;
  position: number;
  enabled: boolean;
  children?: DbNavChild[];
}

export interface DbPromoBanner {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  active: boolean;
}

export interface DbHomepageConfig {
  heroBadge: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  heroPrimaryLabel: string;
  heroSecondaryLabel: string;
  promoBanners: DbPromoBanner[];
  sectionOrder: string[];
  hiddenSections: string[];
  draft?: Omit<DbHomepageConfig, 'draft'> | null;
}

export interface DbCoupon {
  id: string;
  code: string;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountPercent: number;
  maxDiscount?: number;
  minOrderValue: number;
  usageLimit?: number;
  usedCount?: number;
  expiresAt: string;
  active: boolean;
}

export interface DbOrderItem {
  productId: string;
  name: string;
  category: string;
  variantLabel: string;
  image: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  customization?: {
    packaging?: string;
    wrapping?: string;
    wrappingFee?: number;
    packagingFee?: number;
    message?: string;
    recipientName?: string;
    recipientPhone?: string;
    deliveryDate?: string;
  };
}

export type DbOrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  // legacy compatibility
  | 'Preparing'
  | 'Packed'
  | 'Dispatched';

export interface DbOrder {
  orderId: string;
  userId: string | null;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  paymentMethod: 'cod' | 'upi' | 'card' | 'netbanking';
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  paymentReference?: string;
  orderStatus: DbOrderStatus;
  refundStatus: 'None' | 'Requested' | 'Processed';
  trackingNumber?: string;
  shippingPartner?: string;
  estimatedDelivery?: string;
  shippingStatus?: string;
  items: DbOrderItem[];
  subtotal: number;
  discount: number;
  taxAmount?: number;
  couponCode: string | null;
  shippingFee: number;
  total: number;
  createdAt: string;
}

export interface DbReview {
  id: string;
  productId: string;
  productName: string;
  userId: string | null;
  authorName: string;
  city: string;
  rating: number;
  comment: string;
  status?: 'Pending' | 'Approved' | 'Rejected';
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface DbContactMessage {
  id: string;
  referenceId: string;
  type: 'general' | 'business' | 'bulk';
  name: string;
  email: string;
  phone: string;
  subject: string;
  companyName?: string;
  quantity?: number;
  budget?: string;
  deliveryDate?: string;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  createdAt: string;
}

export interface DbStockLog {
  id: string;
  productId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  previousStock: number;
  newStock: number;
  delta: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface DbNotification {
  id: string;
  type: 'order' | 'stock' | 'enquiry' | 'review' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface DatabaseSchema {
  users: DbUser[];
  sessions: DbSession[];
  passwordResets: DbPasswordReset[];
  categories: DbCategory[];
  products: DbProduct[];
  navItems: DbNavItem[];
  homepageConfig: DbHomepageConfig;
  coupons: DbCoupon[];
  orders: DbOrder[];
  reviews: DbReview[];
  contactMessages: DbContactMessage[];
  stockLogs: DbStockLog[];
  notifications: DbNotification[];
  wishlists: Record<string, string[]>;
  carts: Record<string, unknown[]>;
  settings: typeof INITIAL_SETTINGS;
  newsletterEmails: { email: string; createdAt: string }[];
  orderCounter: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

function createInitialDb(): DatabaseSchema {
  return {
    users: [],
    sessions: [],
    passwordResets: [],
    categories: INITIAL_CATEGORIES.map((c) => ({ ...c, active: true })),
    products: INITIAL_PRODUCTS.map((p) => ({
      ...p,
      variants: p.variants.map((v) => ({ ...v })),
      images: [...p.images],
      ingredients: [...p.ingredients],
      isTrending: Boolean(p.popularity >= 93),
    })),
    navItems: INITIAL_NAV_ITEMS.map((n) => ({ ...n, children: [] })),
    homepageConfig: {
      ...INITIAL_HOMEPAGE_CONFIG,
      promoBanners: INITIAL_HOMEPAGE_CONFIG.promoBanners.map((b) => ({ ...b })),
      sectionOrder: [...INITIAL_HOMEPAGE_CONFIG.sectionOrder],
      hiddenSections: [],
      draft: null,
    },
    coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
    orders: [],
    reviews: [],
    contactMessages: [],
    stockLogs: [],
    notifications: [],
    wishlists: {},
    carts: {},
    settings: {
      ...INITIAL_SETTINGS,
      socialLinks: { ...INITIAL_SETTINGS.socialLinks },
      faqs: INITIAL_SETTINGS.faqs.map((f) => ({ ...f })),
      serviceablePinCodes: [],
    },
    newsletterEmails: [],
    orderCounter: 1042,
  };
}

let cachedDb: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    cachedDb = initial;
    saveDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const base = createInitialDb();
    const mergedCategories = Array.isArray(parsed.categories) && parsed.categories.length > 0
      ? parsed.categories.map((c) => ({ ...c, active: c.active !== false }))
      : base.categories;
    // Non-destructively add Sweets category if missing from an earlier DB file
    if (!mergedCategories.some((c) => c.slug === 'sweets')) {
      const sweetsCat = base.categories.find((c) => c.slug === 'sweets');
      if (sweetsCat) mergedCategories.push(sweetsCat);
    }
    const mergedProducts = Array.isArray(parsed.products) && parsed.products.length > 0
      ? parsed.products
      : base.products;
    if (!mergedProducts.some((p) => p.category === 'sweets')) {
      base.products
        .filter((p) => p.category === 'sweets')
        .forEach((sp) => mergedProducts.push(sp));
    }

    cachedDb = {
      ...base,
      ...parsed,
      categories: mergedCategories,
      products: mergedProducts,
      passwordResets: parsed.passwordResets ?? [],
      navItems: Array.isArray(parsed.navItems) && parsed.navItems.length > 0 ? parsed.navItems : base.navItems,
      homepageConfig: {
        ...base.homepageConfig,
        ...(parsed.homepageConfig ?? {}),
        promoBanners:
          Array.isArray(parsed.homepageConfig?.promoBanners) && parsed.homepageConfig!.promoBanners.length > 0
            ? parsed.homepageConfig!.promoBanners
            : base.homepageConfig.promoBanners,
        sectionOrder:
          Array.isArray(parsed.homepageConfig?.sectionOrder) && parsed.homepageConfig!.sectionOrder.length > 0
            ? parsed.homepageConfig!.sectionOrder
            : base.homepageConfig.sectionOrder,
      },
      stockLogs: parsed.stockLogs ?? [],
      notifications: parsed.notifications ?? [],
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        socialLinks: {
          ...base.settings.socialLinks,
          ...(parsed.settings?.socialLinks ?? {}),
        },
        faqs: Array.isArray(parsed.settings?.faqs) ? parsed.settings!.faqs : base.settings.faqs,
        serviceablePinCodes: Array.isArray(parsed.settings?.serviceablePinCodes)
          ? parsed.settings!.serviceablePinCodes
          : [],
      },
      wishlists: parsed.wishlists ?? {},
      carts: parsed.carts ?? {},
      newsletterEmails: parsed.newsletterEmails ?? [],
    };
    return cachedDb;
  } catch {
    const fallback = createInitialDb();
    cachedDb = fallback;
    saveDb(fallback);
    return fallback;
  }
}

export function saveDb(db: DatabaseSchema): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function pushNotification(
  db: DatabaseSchema,
  type: DbNotification['type'],
  title: string,
  message: string,
): void {
  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    type,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 200) db.notifications = db.notifications.slice(0, 200);
}

export function pushStockLog(
  db: DatabaseSchema,
  entry: Omit<DbStockLog, 'id' | 'createdAt'>,
): void {
  db.stockLogs.unshift({
    id: `stk-${crypto.randomUUID().slice(0, 8)}`,
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (db.stockLogs.length > 500) db.stockLogs = db.stockLogs.slice(0, 500);
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(db: DatabaseSchema, user: DbUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  db.sessions.push({
    tokenHash: hashToken(token),
    userId: user.id,
    role: user.role,
    expiresAt,
  });
  saveDb(db);
  return token;
}

export function sanitizeUser(user: DbUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    address: user.address ?? '',
    role: user.role,
    staffTitle: user.staffTitle ?? (user.role === 'admin' ? 'Administrator' : ''),
    permissions: user.permissions ?? (user.role === 'admin' ? ['all'] : []),
    active: user.active,
    createdAt: user.createdAt,
  };
}

export function safeImageUrl(value: string): string {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') return trimmed;
    return '';
  } catch {
    return '';
  }
}

export function safeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
