import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { NavPage, formatINR } from '../types';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

export function Header() {
  const {
    activePage,
    navigate,
    cartCount,
    wishlist,
    setIsCartOpen,
    setCartInitialView,
    setIsSearchOpen,
    setIsAuthOpen,
    openProductModal,
    products,
    navItems,
    user,
    settings,
  } = useStore();

  const [bannerOpen, setBannerOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Fallback nav items only if DB list is momentarily empty on initial load
  const effectiveNav = useMemo(() => {
    if (navItems.length > 0) return navItems;
    return [
      { id: 'home', label: 'Home', target: 'home', position: 1, enabled: true, children: [] },
      { id: 'about', label: 'About Us', target: 'about', position: 2, enabled: true, children: [] },
      { id: 'savories', label: 'Savories', target: 'savories', position: 3, enabled: true, children: [] },
      { id: 'sweets', label: 'Sweets', target: 'sweets', position: 4, enabled: true, children: [] },
      { id: 'bakery', label: 'Bakery', target: 'bakery', position: 5, enabled: true, children: [] },
      { id: 'beverages', label: 'Beverages', target: 'beverages', position: 6, enabled: true, children: [] },
      { id: 'ready-to-eat', label: 'Ready To Eat', target: 'ready-to-eat', position: 7, enabled: true, children: [] },
      { id: 'ghee', label: 'Ghee', target: 'ghee', position: 8, enabled: true, children: [] },
      { id: 'dry-fruits', label: 'Dry Fruits', target: 'dry-fruits', position: 9, enabled: true, children: [] },
      { id: 'ready-to-cook', label: 'Ready To Cook', target: 'ready-to-cook', position: 10, enabled: true, children: [] },
      { id: 'gift-hampers', label: 'Gift Hampers', target: 'gift-hampers', position: 11, enabled: true, children: [] },
      { id: 'contact', label: 'Contact Us', target: 'contact', position: 12, enabled: true, children: [] },
    ];
  }, [navItems]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        setMobileMenuOpen(false);
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.ingredients.some((i) => i.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [searchInput, products]);

  const handleNav = (page: NavPage) => {
    navigate(page);
    setMobileMenuOpen(false);
    setShowSuggestions(false);
    setOpenDropdown(null);
  };

  // Keep admin workspace uncluttered by hiding the double storefront nav bar inside #admin
  if (activePage === 'admin') return null;

  return (
    <>
      {bannerOpen && settings.promoBarText && (
        <div className="bg-[#630E11] text-[#FFF8EC] text-xs h-9 px-4 flex items-center justify-center relative">
          <p className="text-center truncate pr-6">{settings.promoBarText}</p>
          <button
            type="button"
            onClick={() => setBannerOpen(false)}
            aria-label="Dismiss promotional banner"
            className="absolute right-3 p-1 text-[#F1DEAF] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#FFFCF7]/95 backdrop-blur-md border-b border-[#E5D7BF]">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#7A1215] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.brandName} className="h-9 w-auto object-contain" />
            ) : null}
            <span>{settings.brandName}</span>
          </button>

          <div ref={searchBoxRef} className="hidden lg:block relative flex-1 max-w-lg mx-4">
            <Search className="h-4 w-4 text-[#8E7D75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search bhujia, sweets, cookies, lassi, ghee, hampers..."
              aria-label="Search products"
              className="w-full rounded-full border border-[#E5D7BF] bg-white pl-10 pr-4 py-2 text-xs sm:text-sm text-[#231916] placeholder:text-[#8E7D75] focus:border-[#C9942A] focus:outline-none transition-colors"
            />
            {showSuggestions && searchInput.trim().length > 0 && (
              <div className="animate-soft-in absolute left-0 right-0 top-full mt-2 rounded-xl bg-white border border-[#E5D7BF] shadow-2xl p-2 z-50">
                {suggestions.length === 0 ? (
                  <p className="px-3 py-4 text-xs text-center text-[#6D5C55]">
                    No products matched &ldquo;{searchInput}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {suggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setShowSuggestions(false);
                          setSearchInput('');
                          openProductModal(item);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-[#FAF5EC] transition-colors cursor-pointer"
                      >
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded bg-[#FAF5EC]">
                          <SafeImage
                            src={item.images[0] ?? ''}
                            alt={item.name}
                            objectPosition={item.imagePosition}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#231916] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#6D5C55] truncate">
                            {item.subcategory} · From {formatINR(item.variants[0]?.price ?? 0)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open product search"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-md text-[#453732] hover:bg-[#FAF5EC] hover:text-[#7A1215] cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => (user ? handleNav(user.role === 'admin' ? 'admin' : 'account') : setIsAuthOpen(true))}
              aria-label={user ? 'Open account' : 'Sign in'}
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#453732] hover:bg-[#FAF5EC] hover:text-[#7A1215] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="h-[18px] w-[18px]" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {user ? user.name.split(' ')[0] : 'Account'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('wishlist')}
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="inline-flex h-10 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#453732] hover:bg-[#FAF5EC] hover:text-[#7A1215] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className={`h-[18px] w-[18px] ${wishlist.length > 0 ? 'fill-[#7A1215] text-[#7A1215]' : ''}`} />
              <span className="tabular-nums">{wishlist.length}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCartInitialView('bag');
                setIsCartOpen(true);
              }}
              aria-label={`Shopping cart (${cartCount} items)`}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#7A1215] px-3.5 text-xs font-semibold text-[#FFF8EC] hover:bg-[#630E11] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="tabular-nums">{cartCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-md text-[#453732] hover:bg-[#FAF5EC] hover:text-[#7A1215] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Dynamic CMS Navigation Row (with Dropdown support) */}
        <nav
          aria-label="Main categories"
          className="hidden lg:block border-t border-[#F1E8D8] bg-[#FAF5EC]/75"
        >
          <div className="mx-auto flex h-11 max-w-[1400px] items-center justify-between gap-2 px-6 lg:px-8">
            {effectiveNav.map((item) => {
              const active = activePage === item.target;
              const hasChildren = Array.isArray(item.children) && item.children.length > 0;
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => hasChildren && setOpenDropdown(item.id)}
                  onMouseLeave={() => hasChildren && setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => handleNav(item.target)}
                    className={`relative inline-flex items-center gap-1 py-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#7A1215] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[#C9942A]'
                        : 'text-[#453732] hover:text-[#7A1215]'
                    }`}
                  >
                    {item.label}
                    {hasChildren && <ChevronDown className="h-3 w-3" />}
                  </button>
                  {hasChildren && openDropdown === item.id && (
                    <div className="absolute left-0 top-full z-50 min-w-[180px] border border-[#E5D7BF] bg-white py-1.5 shadow-xl">
                      {item.children!.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => handleNav(child.target)}
                          className="block w-full px-4 py-2 text-left text-xs font-medium text-[#453732] hover:bg-[#FAF5EC] hover:text-[#7A1215] cursor-pointer"
                        >
                          {child.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="animate-soft-in lg:hidden bg-[#FFFCF7] border-t border-[#E5D7BF] shadow-lg max-h-[75vh] overflow-y-auto">
            <nav className="px-4 py-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {effectiveNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.target)}
                  className={`text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    activePage === item.target
                      ? 'bg-[#7A1215] text-[#FFF8EC]'
                      : 'text-[#453732] hover:bg-[#FAF5EC]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNav('account')}
                className="text-left px-3 py-2.5 rounded-md text-sm font-medium text-[#453732] hover:bg-[#FAF5EC] cursor-pointer"
              >
                My Account
              </button>
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className="text-left px-3 py-2.5 rounded-md text-sm font-medium text-[#8C6414] hover:bg-[#FAF5EC] cursor-pointer"
              >
                Admin Panel
              </button>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
