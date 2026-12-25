export type NavPage =
  | 'home'
  | 'about'
  | 'savories'
  | 'sweets'
  | 'bakery'
  | 'beverages'
  | 'ready-to-eat'
  | 'ghee'
  | 'dry-fruits'
  | 'ready-to-cook'
  | 'gift-hampers'
  | 'products'
  | 'contact'
  | 'wishlist'
  | 'account'
  | 'privacy'
  | 'terms'
  | 'shipping-policy'
  | 'returns'
  | 'faq'
  | 'admin'
  | string;

export interface ProductVariant {
  label: string;
  weightGrams: number;
  mrp: number;
  price: number;
  stock: number;
}

export interface ProductNutrition {
  servingSize: string;
  energy: string;
  protein: string;
  carbs: string;
  fat: string;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  subcategory: string;
  shortDescription: string;
  description: string;
  images: string[];
  imagePosition?: string;
  variants: ProductVariant[];
  ingredients: string[];
  allergens: string;
  nutrition?: ProductNutrition;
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

export interface CatalogCategory {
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

export interface NavChildItem {
  id: string;
  label: string;
  target: string;
}

export interface NavMenuItem {
  id: string;
  label: string;
  target: string;
  position: number;
  enabled: boolean;
  children?: NavChildItem[];
}

export interface PromoBannerItem {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  active: boolean;
}

export interface HomepageConfig {
  heroBadge: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  heroPrimaryLabel: string;
  heroSecondaryLabel: string;
  promoBanners: PromoBannerItem[];
  sectionOrder: string[];
  hiddenSections: string[];
  draft?: Omit<HomepageConfig, 'draft'> | null;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteSettings {
  brandName: string;
  logoUrl?: string;
  faviconUrl?: string;
  currencySymbol?: string;
  taxPercent?: number;
  promoBarText: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  deliveryPartner?: string;
  estimatedDeliveryDays?: string;
  serviceablePinCodes?: string[];
  codEnabled?: boolean;
  upiEnabled?: boolean;
  cardEnabled?: boolean;
  netbankingEnabled?: boolean;
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: string;
  aboutTitle: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  supportHours: string;
  footerNote: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    twitter?: string;
  };
  privacyPolicy?: string;
  termsConditions?: string;
  shippingPolicy?: string;
  returnPolicy?: string;
  faqs?: FaqItem[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer' | 'admin';
  staffTitle?: string;
  permissions?: string[];
  active: boolean;
  createdAt: string;
  orderCount?: number;
  totalSpent?: number;
}

export interface GiftCustomization {
  packaging?: string;
  wrapping?: string;
  packagingFee?: number;
  wrappingFee?: number;
  message?: string;
  recipientName?: string;
  recipientPhone?: string;
  deliveryDate?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  variantLabel: string;
  image: string;
  imagePosition?: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
  customization?: GiftCustomization;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  | 'Preparing'
  | 'Packed'
  | 'Dispatched';

export interface OrderRecord {
  orderId: string;
  userId?: string | null;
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
  orderStatus: OrderStatus;
  refundStatus: 'None' | 'Requested' | 'Processed';
  trackingNumber?: string;
  shippingPartner?: string;
  estimatedDelivery?: string;
  shippingStatus?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  taxAmount?: number;
  couponCode: string | null;
  shippingFee: number;
  total: number;
  createdAt: string;
}

export interface CouponRecord {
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

export interface ReviewRecord {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  city: string;
  rating: number;
  comment: string;
  status?: 'Pending' | 'Approved' | 'Rejected';
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface ContactMessageRecord {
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

export interface StockLogRecord {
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

export interface NotificationRecord {
  id: string;
  type: 'order' | 'stock' | 'enquiry' | 'review' | 'system';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const PACKAGING_OPTIONS = [
  { id: 'crimson-velvet', label: 'Crimson Velvet Keepsake Box', fee: 0, note: 'Signature heritage box' },
  { id: 'cream-linen', label: 'Cream Linen Chest', fee: 120, note: 'Hand-finished woven texture' },
  { id: 'walnut-brass', label: 'Walnut & Brass Keepsake Box', fee: 250, note: 'Reusable heirloom wood chest' },
  { id: 'executive-gold', label: 'Burgundy & Gold Executive Box', fee: 90, note: 'Sleek corporate presentation' },
] as const;

export const WRAPPING_OPTIONS = [
  { id: 'standard-ribbon', label: 'Classic Satin Ribbon', fee: 0 },
  { id: 'gold-foil', label: 'Gold Foil & Satin Bow', fee: 60 },
  { id: 'maroon-tassel', label: 'Maroon Silk & Gold Tassel', fee: 95 },
  { id: 'marigold-festive', label: 'Festive Marigold Wrap', fee: 75 },
] as const;

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

export const formatINR = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;

export const getDiscountPercent = (mrp: number, price: number): number => {
  if (!mrp || price >= mrp) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
