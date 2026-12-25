import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Gift,
  HeartHandshake,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import CatalogProductCard from '../components/CatalogProductCard';
import SafeImage from '../components/SafeImage';
import { NavPage } from '../types';

type SortOption =
  | 'popularity'
  | 'price-asc'
  | 'price-desc'
  | 'best-sellers'
  | 'new-arrivals'
  | 'discount';

interface CollectionPageProps {
  categorySlug: string; // 'all' or specific category slug
}

export default function CollectionPage({ categorySlug }: CollectionPageProps) {
  const { categories, products, navigate, setIsBulkModalOpen } = useStore();

  const [selectedCategory, setSelectedCategory] = useState(categorySlug);
  const [selectedSubcategory, setSelectedSubcategory] = useState('All');
  const [selectedWeight, setSelectedWeight] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  useEffect(() => {
    setSelectedCategory(categorySlug);
    setSelectedSubcategory('All');
    setSelectedWeight('All');
    setSearchQuery('');
  }, [categorySlug]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) || null,
    [categories, selectedCategory],
  );

  const isGiftHampers = selectedCategory === 'gift-hampers';

  const baseProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.published) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      return true;
    });
  }, [products, selectedCategory]);

  const subcategories = useMemo(() => {
    const set = new Set<string>();
    if (activeCategoryObj) {
      activeCategoryObj.subcategories.forEach((s) => set.add(s));
    }
    baseProducts.forEach((p) => set.add(p.subcategory));
    return ['All', ...Array.from(set)];
  }, [activeCategoryObj, baseProducts]);

  const weightOptions = useMemo(() => {
    const set = new Set<string>();
    baseProducts.forEach((p) => p.variants.forEach((v) => set.add(v.label)));
    return ['All', ...Array.from(set).slice(0, 10)];
  }, [baseProducts]);

  const maxCatalogPrice = useMemo(() => {
    let highest = 2000;
    baseProducts.forEach((p) =>
      p.variants.forEach((v) => {
        if (v.price > highest) highest = v.price;
      }),
    );
    return Math.ceil(highest / 500) * 500;
  }, [baseProducts]);

  useEffect(() => {
    setMaxPrice(maxCatalogPrice);
  }, [maxCatalogPrice]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = baseProducts.filter((p) => {
      if (selectedSubcategory !== 'All' && p.subcategory !== selectedSubcategory) return false;
      if (selectedWeight !== 'All' && !p.variants.some((v) => v.label === selectedWeight)) return false;
      if (inStockOnly && !p.variants.some((v) => v.stock > 0)) return false;
      const minVarPrice = Math.min(...p.variants.map((v) => v.price));
      if (minVarPrice > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.subcategory} ${p.shortDescription} ${p.ingredients.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getMinPrice = (p: (typeof list)[0]) => Math.min(...p.variants.map((v) => v.price));
    const getMaxDiscount = (p: (typeof list)[0]) =>
      Math.max(
        ...p.variants.map((v) => (v.mrp > v.price ? ((v.mrp - v.price) / v.mrp) * 100 : 0)),
      );

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return getMinPrice(a) - getMinPrice(b);
        case 'price-desc':
          return getMinPrice(b) - getMinPrice(a);
        case 'best-sellers':
          return Number(b.isBestSeller) - Number(a.isBestSeller) || b.popularity - a.popularity;
        case 'new-arrivals':
          return Number(b.isNewArrival) - Number(a.isNewArrival) || b.createdAt.localeCompare(a.createdAt);
        case 'discount':
          return getMaxDiscount(b) - getMaxDiscount(a);
        case 'popularity':
        default:
          return b.popularity - a.popularity;
      }
    });
  }, [baseProducts, selectedSubcategory, selectedWeight, inStockOnly, maxPrice, searchQuery, sortBy]);

  const resetFilters = () => {
    setSelectedSubcategory('All');
    setSelectedWeight('All');
    setSortBy('popularity');
    setInStockOnly(false);
    setMaxPrice(maxCatalogPrice);
    setSearchQuery('');
  };

  return (
    <div className="min-h-[75vh] bg-[#FFFCF7]">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#4A0A0C] text-[#FFFCF7]">
        <div className="absolute inset-0">
          <SafeImage
            src={
              activeCategoryObj?.bannerImage ||
              '/src/assets/images/hero_haldirams_feast_1798218021418.jpg'
            }
            alt={activeCategoryObj?.name || 'All Haldiram Products'}
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2D0507]/95 via-[#4A0A0C]/80 to-[#4A0A0C]/35" />
        </div>

        <div className="relative mx-auto max-w-[1400px] px-4 py-14 sm:px-6 md:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
              {isGiftHampers
                ? 'Luxury Gifting Collection'
                : activeCategoryObj
                  ? `Haldiram's · ${activeCategoryObj.name}`
                  : 'Complete Store Catalog'}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-5xl">
              {isGiftHampers
                ? 'Make Every Celebration Special!'
                : activeCategoryObj?.name || 'All Products'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#F5E8D5]/90 sm:text-base">
              {isGiftHampers
                ? 'Spread Happiness with Delicious Gifts. Customize packaging, satin wrapping, handwritten greeting cards, and scheduled recipient delivery.'
                : activeCategoryObj?.description ||
                  'Browse our entire range of authentic savories, artisanal bakery, beverages, pure cow ghee, dry fruits, ready-to-eat meals, cooking mixes, and gift hampers.'}
            </p>
            {isGiftHampers && (
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#catalog-grid"
                  className="inline-flex items-center gap-2 bg-[#C9942A] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#231916] hover:bg-[#DDA93C]"
                >
                  <Gift className="h-4 w-4" /> Explore Gift Hampers
                </a>
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 border border-[#F5E8D5]/55 px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-white hover:text-[#4A0A0C]"
                >
                  Contact for Bulk Orders
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Gift Hampers Special Features Strip */}
      {isGiftHampers && (
        <section className="border-b border-[#E8DAC5] bg-[#FAF5EC]">
          <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:px-8">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#7A1215]" />
              <div>
                <h3 className="text-sm font-semibold text-[#231916]">Custom Packaging & Card</h3>
                <p className="text-xs text-[#6B574C]">
                  Velvet, linen, walnut wood boxes, festive wraps & personal message on every hamper.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Briefcase className="mt-0.5 h-5 w-5 shrink-0 text-[#7A1215]" />
              <div>
                <h3 className="text-sm font-semibold text-[#231916]">Corporate Bulk Orders</h3>
                <p className="text-xs text-[#6B574C]">
                  Custom logo sleeves, multi-address dispatch & GST billing for teams and clients.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#7A1215]" />
              <div>
                <h3 className="text-sm font-semibold text-[#231916]">Wedding Return Gifts</h3>
                <p className="text-xs text-[#6B574C]">
                  Curated heirloom boxes designed to welcome guests and celebrate milestones.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <div id="catalog-grid" className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Category Switcher when viewing All Products */}
        {categorySlug === 'all' && (
          <div className="mb-6 flex flex-wrap gap-2 border-b border-[#E8DAC5] pb-5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSubcategory('All');
              }}
              className={`cursor-pointer border px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === 'all'
                  ? 'border-[#7A1215] bg-[#7A1215] text-white'
                  : 'border-[#DFCBB2] bg-white text-[#4A3830] hover:border-[#7A1215]'
              }`}
            >
              All Collections
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedSubcategory('All');
                }}
                className={`cursor-pointer border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === cat.slug
                    ? 'border-[#7A1215] bg-[#7A1215] text-white'
                    : 'border-[#DFCBB2] bg-white text-[#4A3830] hover:border-[#7A1215]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Subcategory Tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {subcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubcategory(sub)}
              className={`cursor-pointer border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedSubcategory === sub
                  ? 'border-[#7A1215] bg-[#7A1215] text-white'
                  : 'border-[#DFCBB2] bg-white text-[#52423A] hover:border-[#C9942A] hover:text-[#7A1215]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mb-6 flex flex-col justify-between gap-4 border border-[#E8DAC5] bg-white p-4 md:flex-row md:items-center">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E786A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inside this collection..."
                className="w-full border border-[#DFCBB2] bg-[#FFFCF7] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#7A1215]"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#DFCBB2] px-3 py-2 text-xs font-semibold text-[#4A3830] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-[#6B574C]">
              Showing <strong className="text-[#231916]">{filteredProducts.length}</strong> product
              {filteredProducts.length === 1 ? '' : 's'}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs font-medium text-[#231916] outline-none focus:border-[#7A1215]"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="best-sellers">Best Sellers First</option>
              <option value="new-arrivals">New Arrivals</option>
              <option value="discount">Highest Discount</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
          {/* Sidebar Filters */}
          <aside
            className={`${showFiltersMobile ? 'block' : 'hidden'} h-fit border border-[#E8DAC5] bg-white p-5 lg:block`}
          >
            <div className="flex items-center justify-between border-b border-[#F0E5D5] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#231916]">
                Filters
              </h2>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#7A1215] hover:underline"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            {/* Max Price */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#4A3830]">
                <span>Max Price</span>
                <span className="tabular-nums text-[#7A1215]">
                  ₹{maxPrice.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={maxCatalogPrice}
                step={50}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-2 w-full accent-[#7A1215]"
              />
            </div>

            {/* Weight / Pack */}
            <div className="mt-6">
              <h3 className="mb-2 text-xs font-semibold text-[#4A3830]">Weight / Pack Size</h3>
              <select
                value={selectedWeight}
                onChange={(e) => setSelectedWeight(e.target.value)}
                className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-2.5 py-2 text-xs text-[#231916] outline-none focus:border-[#7A1215]"
              >
                {weightOptions.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>

            {/* Availability */}
            <label className="mt-6 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#3F3029]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 accent-[#7A1215]"
              />
              In Stock Only
            </label>

            {/* Quick Category Nav */}
            <div className="mt-7 border-t border-[#F0E5D5] pt-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">
                Collections
              </h3>
              <ul className="space-y-1.5 text-xs">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => navigate(cat.slug as NavPage)}
                      className={`cursor-pointer transition-colors ${
                        selectedCategory === cat.slug
                          ? 'font-bold text-[#7A1215]'
                          : 'text-[#5C4A40] hover:text-[#7A1215]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Product Grid */}
          <div>
            {filteredProducts.length === 0 ? (
              <div className="border border-dashed border-[#DFCBB2] bg-white px-6 py-16 text-center">
                <h3 className="font-serif text-xl font-semibold text-[#231916]">
                  No matching products found
                </h3>
                <p className="mt-2 text-sm text-[#6B574C]">
                  Try adjusting your search query, price range, or pack size filter.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 cursor-pointer bg-[#7A1215] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10]"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <CatalogProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
