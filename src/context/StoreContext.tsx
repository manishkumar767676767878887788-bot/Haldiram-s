import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  CatalogCategory,
  CatalogProduct,
  GiftCustomization,
  HomepageConfig,
  NavMenuItem,
  NavPage,
  OrderRecord,
  ProductVariant,
  ReviewRecord,
  SiteSettings,
  UserProfile,
} from '../types';
import { apiFetch, setAuthToken } from '../lib/api';

interface StoreContextValue {
  loading: boolean;
  activePage: NavPage;
  navigate: (page: NavPage) => void;
  refreshBootstrap: () => Promise<void>;
  categories: CatalogCategory[];
  products: CatalogProduct[];
  navItems: NavMenuItem[];
  homepageConfig: HomepageConfig;
  previewHomepage: HomepageConfig | null;
  setPreviewHomepage: (draft: HomepageConfig | null) => void;
  reviews: ReviewRecord[];
  settings: SiteSettings;
  adminSetupRequired: boolean;
  hasAdminPasscode: boolean;
  razorpayConfigured: boolean;
  user: UserProfile | null;
  login: (email: string, password: string, asAdmin?: boolean) => Promise<UserProfile>;
  register: (name: string, email: string, phone: string, password: string) => Promise<UserProfile>;
  setupFirstAdmin: (name: string, email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  couponError: string | null;
  taxAmount: number;
  shippingFee: number;
  cartTotal: number;
  addToCart: (
    product: CatalogProduct,
    variant: ProductVariant,
    quantity?: number,
    customization?: GiftCustomization,
    openCheckout?: boolean,
  ) => void;
  updateCartQty: (productId: string, variantLabel: string, delta: number) => void;
  removeFromCart: (productId: string, variantLabel: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartInitialView: 'bag' | 'checkout';
  setCartInitialView: (view: 'bag' | 'checkout') => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isAuthOpen: boolean;
  setIsAuthOpen: (open: boolean) => void;
  isBulkModalOpen: boolean;
  setIsBulkModalOpen: (open: boolean) => void;
  selectedProduct: CatalogProduct | null;
  openProductModal: (product: CatalogProduct) => void;
  closeProductModal: () => void;
  submitReview: (payload: {
    productId: string;
    productName: string;
    authorName: string;
    city: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  getRatingStats: (productId: string) => { avg: number; count: number };
  placeOrder: (details: {
    customerName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    paymentMethod: 'cod' | 'upi' | 'card' | 'netbanking';
    paymentReference?: string;
  }) => Promise<OrderRecord>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Haldiram's",
  promoBarText: 'Complimentary shipping over ₹799 · Use FESTIVE10 for 10% off orders ₹600+',
  freeShippingThreshold: 799,
  standardShippingFee: 69,
  heroHeadline: 'Bringing Happiness Through Every Bite.',
  heroSubtitle:
    'Discover authentic Bikaneri savories, artisanal bakery, refreshing Indian beverages, pure cow ghee, hand-graded dry fruits, homestyle meals, and luxury gift hampers.',
  heroImage: '/src/assets/images/hero_haldirams_feast_1798218021418.jpg',
  aboutTitle: 'Crafting Indian Hospitality Since 1937',
  aboutIntro:
    'From a humble Bikaner shop founded by Shri Ganga Bhishen Agarwal to a globally loved Indian culinary house.',
  mission: 'Deliver authentic, hygienic, strictly vegetarian Indian flavors to homes worldwide.',
  vision: 'Preserve India’s culinary legacy through modern food standards and effortless convenience.',
  contactEmail: 'customercare@haldirams.com',
  contactPhone: '+91 120 240 0286',
  contactAddress: "Haldiram's House, Sector 62, Noida, Uttar Pradesh 201309, India",
  supportHours: 'Monday – Saturday, 9:00 AM – 6:30 PM IST',
  footerNote: 'Origin: Bikaner, Rajasthan · 100% Vegetarian Offerings',
};

const DEFAULT_HOMEPAGE: HomepageConfig = {
  heroBadge: 'Heritage Culinary House · Since 1937',
  heroHeadline: 'Bringing Happiness Through Every Bite.',
  heroSubtitle:
    'Discover authentic Bikaneri savories, traditional Indian sweets, artisanal bakery, refreshing beverages, pure cow ghee, hand-graded dry fruits, homestyle meals, and luxury gift hampers.',
  heroImage: '/src/assets/images/hero_haldirams_feast_1798218021418.jpg',
  heroPrimaryLabel: 'Shop Now',
  heroSecondaryLabel: 'Explore Products',
  promoBanners: [
    {
      id: 'promo-festive',
      title: '10% Off Festive & Pantry Orders',
      subtitle: 'Valid on cart subtotal of ₹600 or more',
      code: 'FESTIVE10',
      active: true,
    },
    {
      id: 'promo-welcome',
      title: '5% Off Your First Selection',
      subtitle: 'Valid on any order subtotal',
      code: 'WELCOME5',
      active: true,
    },
  ],
  sectionOrder: [
    'hero',
    'categories',
    'best-sellers',
    'offers',
    'gift-hampers',
    'trending',
    'new-arrivals',
    'festival',
    'story',
    'reviews',
    'newsletter',
  ],
  hiddenSections: [],
};

const VALID_PAGES: string[] = [
  'home',
  'about',
  'savories',
  'sweets',
  'bakery',
  'beverages',
  'ready-to-eat',
  'ghee',
  'dry-fruits',
  'ready-to-cook',
  'gift-hampers',
  'products',
  'contact',
  'wishlist',
  'account',
  'privacy',
  'terms',
  'shipping-policy',
  'returns',
  'faq',
  'admin',
];

const PAGE_TITLES: Record<string, string> = {
  home: "Haldiram's – Authentic Indian Food, Snacks & Gift Hampers",
  about: "About Us & Heritage – Haldiram's Since 1937",
  savories: "Savories & Bikaneri Namkeen – Haldiram's",
  sweets: "Traditional Indian Sweets & Mithai – Haldiram's",
  bakery: "Artisanal Bakery, Cookies & Rusks – Haldiram's",
  beverages: "Traditional Indian Beverages & Lassi – Haldiram's",
  'ready-to-eat': "Ready To Eat Indian Meals & Curries – Haldiram's",
  ghee: "Pure Desi & Cow Ghee – Haldiram's",
  'dry-fruits': "Hand-Graded Dry Fruits & Nuts – Haldiram's",
  'ready-to-cook': "Ready To Cook Instant Mixes – Haldiram's",
  'gift-hampers': "Luxury Indian Gift Hampers – Haldiram's",
  products: "All Products – Haldiram's Store",
  contact: "Contact Us & Bulk Orders – Haldiram's",
  wishlist: "My Wishlist – Haldiram's",
  account: "My Account & Orders – Haldiram's",
  privacy: "Privacy Policy – Haldiram's",
  terms: "Terms & Conditions – Haldiram's",
  'shipping-policy': "Shipping Policy – Haldiram's",
  returns: "Return & Refund Policy – Haldiram's",
  faq: "Frequently Asked Questions – Haldiram's",
  admin: "Admin Panel – Haldiram's",
};

const GUEST_CART_KEY = 'haldirams_guest_cart_v2';
const GUEST_WISH_KEY = 'haldirams_guest_wish_v2';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState<NavPage>(() => {
    const hash = window.location.hash.replace('#', '') as NavPage;
    return VALID_PAGES.includes(hash) ? hash : 'home';
  });

  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [navItems, setNavItems] = useState<NavMenuItem[]>([]);
  const [homepageConfig, setHomepageConfig] = useState<HomepageConfig>(DEFAULT_HOMEPAGE);
  const [previewHomepage, setPreviewHomepage] = useState<HomepageConfig | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [hasAdminPasscode, setHasAdminPasscode] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [wishlist, setWishlist] = useState<string[]>(() => readJson<string[]>(GUEST_WISH_KEY, []));
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(GUEST_CART_KEY, []));
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartInitialView, setCartInitialView] = useState<'bag' | 'checkout'>('bag');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiFetch<{
        categories: CatalogCategory[];
        products: CatalogProduct[];
        navItems?: NavMenuItem[];
        homepageConfig?: HomepageConfig;
        reviews: ReviewRecord[];
        settings: SiteSettings;
        adminSetupRequired: boolean;
        hasAdminPasscode: boolean;
        razorpayConfigured: boolean;
      }>('/api/bootstrap');
      setCategories(data.categories);
      setProducts(data.products);
      if (Array.isArray(data.navItems)) setNavItems(data.navItems);
      if (data.homepageConfig) setHomepageConfig(data.homepageConfig);
      setReviews(data.reviews);
      setSettings(data.settings);
      setAdminSetupRequired(data.adminSetupRequired);
      setHasAdminPasscode(data.hasAdminPasscode);
      setRazorpayConfigured(data.razorpayConfigured);
      if (data.settings?.faviconUrl) {
        const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
        if (link) link.href = data.settings.faviconUrl;
      }
    } catch {
      showToast('Unable to load latest catalog from server.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    document.title = PAGE_TITLES[activePage] || `${settings.brandName} – Storefront`;
  }, [activePage, settings.brandName]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '');
      setActivePage(h || 'home');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    } catch { /* ignore */ }
    if (user) {
      apiFetch('/api/user/cart', {
        method: 'PUT',
        body: JSON.stringify({ items: cart }),
      }).catch(() => {});
    }
  }, [cart, user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GUEST_WISH_KEY, JSON.stringify(wishlist));
    } catch { /* ignore */ }
    if (user) {
      apiFetch('/api/user/wishlist', {
        method: 'PUT',
        body: JSON.stringify({ productIds: wishlist }),
      }).catch(() => {});
    }
  }, [wishlist, user]);

  const navigate = useCallback((page: NavPage) => {
    setActivePage(page);
    setIsSearchOpen(false);
    setSelectedProduct(null);
    window.history.replaceState(null, '', page === 'home' ? '#home' : `#${page}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const login = useCallback(
    async (email: string, password: string, asAdmin = false) => {
      const res = await apiFetch<{
        token: string;
        user: UserProfile;
        wishlist?: string[];
        cart?: CartItem[];
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, asAdmin }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      if (Array.isArray(res.wishlist) && res.wishlist.length > 0) {
        setWishlist((prev) => Array.from(new Set([...prev, ...res.wishlist!])));
      }
      if (Array.isArray(res.cart) && res.cart.length > 0 && cart.length === 0) {
        setCart(res.cart);
      }
      showToast(`Welcome back, ${res.user.name}`);
      return res.user;
    },
    [cart.length, showToast],
  );

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      showToast(`Account created for ${res.user.name}`);
      return res.user;
    },
    [showToast],
  );

  const setupFirstAdmin = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      setAdminSetupRequired(false);
      showToast('Admin account claimed successfully');
      return res.user;
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch { /* ignore */ }
    setAuthToken(null);
    setUser(null);
    showToast('Signed out');
  }, [showToast]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        return exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
      });
    },
    [showToast],
  );

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const addToCart = useCallback(
    (
      product: CatalogProduct,
      variant: ProductVariant,
      quantity = 1,
      customization?: GiftCustomization,
      openCheckout = false,
    ) => {
      if (variant.stock <= 0) {
        showToast(`${product.name} (${variant.label}) is out of stock.`);
        return;
      }
      const extraFee = (customization?.packagingFee ?? 0) + (customization?.wrappingFee ?? 0);
      setCart((prev) => {
        const existingQty = prev
          .filter((i) => i.productId === product.id && i.variantLabel === variant.label)
          .reduce((s, i) => s + i.quantity, 0);
        const allowed = Math.min(quantity, Math.max(0, variant.stock - existingQty));
        if (allowed <= 0) {
          showToast(`Maximum available stock (${variant.stock}) is already in your cart.`);
          return prev;
        }
        const idx = prev.findIndex(
          (i) =>
            i.productId === product.id &&
            i.variantLabel === variant.label &&
            (i.customization?.packaging ?? '') === (customization?.packaging ?? '') &&
            (i.customization?.wrapping ?? '') === (customization?.wrapping ?? '') &&
            (i.customization?.message ?? '') === (customization?.message ?? ''),
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + allowed };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            category: product.category,
            variantLabel: variant.label,
            image: product.images[0] ?? '',
            imagePosition: product.imagePosition,
            unitPrice: variant.price + extraFee,
            mrp: variant.mrp + extraFee,
            quantity: allowed,
            customization,
          },
        ];
      });
      if (openCheckout) {
        setCartInitialView('checkout');
        setIsCartOpen(true);
      } else {
        showToast(`Added ${product.name} (${variant.label}) to cart`);
      }
    },
    [showToast],
  );

  const updateCartQty = useCallback(
    (productId: string, variantLabel: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId || item.variantLabel !== variantLabel) return item;
            const next = item.quantity + delta;
            if (delta > 0) {
              const p = products.find((x) => x.id === productId);
              const v = p?.variants.find((x) => x.label === variantLabel);
              if (v && next > v.stock) {
                showToast(`Only ${v.stock} left in stock.`);
                return item;
              }
            }
            return { ...item, quantity: next };
          })
          .filter((i) => i.quantity > 0),
      );
    },
    [products, showToast],
  );

  const removeFromCart = useCallback((productId: string, variantLabel: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode(null);
    setCouponDiscount(0);
    setCouponError(null);
  }, []);

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    [cart],
  );

  // Re-validate coupon if subtotal drops
  useEffect(() => {
    if (!couponCode) return;
    if (cart.length === 0) {
      setCouponCode(null);
      setCouponDiscount(0);
      return;
    }
    apiFetch<{ code: string; discountAmount: number }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
    })
      .then((res) => {
        setCouponDiscount(res.discountAmount);
        setCouponError(null);
      })
      .catch((err) => {
        setCouponCode(null);
        setCouponDiscount(0);
        setCouponError(err.message);
      });
  }, [cartSubtotal, cart.length, couponCode]);

  const taxAmount = useMemo(() => {
    const taxable = Math.max(0, cartSubtotal - couponDiscount);
    return Math.round((taxable * (settings.taxPercent ?? 0)) / 100);
  }, [cartSubtotal, couponDiscount, settings.taxPercent]);

  const shippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    return cartSubtotal - couponDiscount >= settings.freeShippingThreshold
      ? 0
      : settings.standardShippingFee;
  }, [cart.length, cartSubtotal, couponDiscount, settings]);

  const cartTotal = useMemo(
    () => Math.max(0, cartSubtotal - couponDiscount + taxAmount + shippingFee),
    [cartSubtotal, couponDiscount, taxAmount, shippingFee],
  );

  const applyCoupon = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setCouponError('Please enter a coupon code.');
        return false;
      }
      try {
        const res = await apiFetch<{ code: string; discountPercent: number; discountAmount: number }>(
          '/api/coupons/validate',
          {
            method: 'POST',
            body: JSON.stringify({ code, subtotal: cartSubtotal }),
          },
        );
        setCouponCode(res.code);
        setCouponDiscount(res.discountAmount);
        setCouponError(null);
        showToast(`Coupon ${res.code} applied (${res.discountPercent}% off)`);
        return true;
      } catch (err) {
        setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
        return false;
      }
    },
    [cartSubtotal, showToast],
  );

  const removeCoupon = useCallback(() => {
    setCouponCode(null);
    setCouponDiscount(0);
    setCouponError(null);
  }, []);

  const submitReview = useCallback(
    async (payload: {
      productId: string;
      productName: string;
      authorName: string;
      city: string;
      rating: number;
      comment: string;
    }) => {
      const res = await apiFetch<{ review: ReviewRecord }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setReviews((prev) => [res.review, ...prev]);
      showToast('Thank you for sharing your review.');
    },
    [showToast],
  );

  const getRatingStats = useCallback(
    (productId: string) => {
      const list = reviews.filter((r) => r.productId === productId);
      if (list.length === 0) return { avg: 0, count: 0 };
      const avg = Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;
      return { avg, count: list.length };
    },
    [reviews],
  );

  const placeOrder = useCallback(
    async (details: {
      customerName: string;
      email: string;
      phone: string;
      address: string;
      city: string;
      state: string;
      pinCode: string;
      paymentMethod: 'cod' | 'upi' | 'card' | 'netbanking';
      paymentReference?: string;
    }) => {
      const res = await apiFetch<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...details,
          couponCode,
          items: cart.map((i) => ({
            productId: i.productId,
            variantLabel: i.variantLabel,
            quantity: i.quantity,
            customization: i.customization,
          })),
        }),
      });
      clearCart();
      await refreshBootstrap(); // sync deducted inventory immediately!
      return res.order;
    },
    [cart, couponCode, clearCart, refreshBootstrap],
  );

  return (
    <StoreContext.Provider
      value={{
        loading,
        activePage,
        navigate,
        refreshBootstrap,
        categories,
        products,
        navItems,
        homepageConfig,
        previewHomepage,
        setPreviewHomepage,
        reviews,
        settings,
        adminSetupRequired,
        hasAdminPasscode,
        razorpayConfigured,
        user,
        login,
        register,
        setupFirstAdmin,
        logout,
        wishlist,
        toggleWishlist,
        isInWishlist,
        cart,
        cartCount,
        cartSubtotal,
        couponCode,
        couponDiscount,
        couponError,
        taxAmount,
        shippingFee,
        cartTotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        isCartOpen,
        setIsCartOpen,
        cartInitialView,
        setCartInitialView,
        isSearchOpen,
        setIsSearchOpen,
        isAuthOpen,
        setIsAuthOpen,
        isBulkModalOpen,
        setIsBulkModalOpen,
        selectedProduct,
        openProductModal: setSelectedProduct,
        closeProductModal: () => setSelectedProduct(null),
        submitReview,
        getRatingStats,
        placeOrder,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
