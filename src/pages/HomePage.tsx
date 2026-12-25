import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Eye,
  Flame,
  Gift,
  Leaf,
  Mail,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from '../components/SafeImage';
import CatalogProductCard from '../components/CatalogProductCard';
import { apiFetch } from '../lib/api';

export default function HomePage() {
  const {
    categories,
    products,
    reviews,
    settings,
    homepageConfig,
    previewHomepage,
    setPreviewHomepage,
    refreshBootstrap,
    navigate,
    submitReview,
    setIsBulkModalOpen,
    showToast,
  } = useStore();

  const activeCms = previewHomepage ?? homepageConfig;
  const hiddenSet = new Set(activeCms.hiddenSections ?? []);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewProductId, setReviewProductId] = useState('');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const bestSellers = useMemo(
    () => products.filter((p) => p.isBestSeller && p.published).slice(0, 4),
    [products],
  );
  const trendingProducts = useMemo(
    () => products.filter((p) => p.isTrending && p.published).slice(0, 4),
    [products],
  );
  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival && p.published).slice(0, 4),
    [products],
  );
  const giftHampers = useMemo(
    () => products.filter((p) => p.category === 'gift-hampers' && p.published).slice(0, 3),
    [products],
  );
  const festivalPicks = useMemo(
    () =>
      products
        .filter((p) => (p.category === 'sweets' || p.category === 'ghee' || p.category === 'dry-fruits') && p.published)
        .slice(0, 3),
    [products],
  );

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Coupon ${code} copied`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      showToast(`Use code ${code} at checkout`);
    }
  };

  const handlePublishPreview = async () => {
    try {
      await apiFetch('/api/admin/homepage/publish', { method: 'POST' });
      setPreviewHomepage(null);
      await refreshBootstrap();
      showToast('Homepage changes published live!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to publish changes.');
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus('saving');
    setNewsletterMsg('');
    try {
      const res = await apiFetch<{ email: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      setNewsletterStatus('done');
      setNewsletterMsg(`Thank you! ${res.email} has been subscribed.`);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus('error');
      setNewsletterMsg(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProduct = products.find((p) => p.id === (reviewProductId || products[0]?.id));
    if (!targetProduct || !reviewAuthor.trim() || !reviewComment.trim()) return;
    setReviewBusy(true);
    try {
      await submitReview({
        productId: targetProduct.id,
        productName: targetProduct.name,
        authorName: reviewAuthor.trim(),
        city: reviewCity.trim() || 'India',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewAuthor('');
      setReviewCity('');
      setReviewComment('');
      setReviewRating(5);
      setReviewFormOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setReviewBusy(false);
    }
  };

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <section key="hero" className="relative overflow-hidden bg-[#4A0A0C] text-[#FFFCF7]">
        <div className="absolute inset-0">
          <SafeImage
            src={activeCms.heroImage || settings.heroImage}
            alt="Haldiram's festive spread of authentic Indian snacks, sweets and delicacies"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2D0507]/95 via-[#4A0A0C]/75 to-[#4A0A0C]/25" />
        </div>
        <div className="relative mx-auto max-w-[1400px] px-4 py-20 sm:px-6 md:py-28 lg:px-8 lg:py-32">
          <div className="max-w-2xl">
            <div className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">
              <span className="inline-block h-[1px] w-8 bg-[#C9942A]" />
              {activeCms.heroBadge}
            </div>
            <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[62px]">
              {activeCms.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#F5E8D5]/90 sm:text-lg">
              {activeCms.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('savories')}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#C9942A] px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#231916] transition-colors hover:bg-[#DDA93C]"
              >
                {activeCms.heroPrimaryLabel || 'Shop Now'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('products')}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#F5E8D5]/60 bg-[#2D0507]/30 px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#4A0A0C]"
              >
                {activeCms.heroSecondaryLabel || 'Explore Products'}
              </button>
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-[#320608]/80 backdrop-blur-sm">
          <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-4 text-xs text-[#F5E8D5] sm:px-6 md:grid-cols-4 lg:px-8">
            <div className="flex items-center gap-2.5"><Leaf className="h-4 w-4 shrink-0 text-[#DDA93C]" /><span>100% Strictly Vegetarian</span></div>
            <div className="flex items-center gap-2.5"><ShieldCheck className="h-4 w-4 shrink-0 text-[#DDA93C]" /><span>Hygienic Sealed Packaging</span></div>
            <div className="flex items-center gap-2.5"><Award className="h-4 w-4 shrink-0 text-[#DDA93C]" /><span>Authentic Bikaner Recipes</span></div>
            <div className="flex items-center gap-2.5"><Truck className="h-4 w-4 shrink-0 text-[#DDA93C]" /><span>Free Shipping Above ₹{settings.freeShippingThreshold}</span></div>
          </div>
        </div>
      </section>
    ),
    categories: (
      <section key="categories" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#E8DAC5] pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Our Collections</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916] sm:text-4xl">Explore Our Pantry & Gifting</h2>
          </div>
          <button type="button" onClick={() => navigate('products')} className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215] hover:text-[#4A0A0C]">
            View All Products <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(cat.slug)}
              className="group cursor-pointer overflow-hidden border border-[#E8DAC5] bg-white text-left transition-all duration-300 hover:border-[#C9942A] hover:shadow-md"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#F4EBD9]">
                <SafeImage src={cat.image} alt={cat.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="p-4">
                <h3 className="font-serif text-lg font-semibold text-[#231916] group-hover:text-[#7A1215]">{cat.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6B574C]">{cat.tagline}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A1215]">
                  Explore <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    ),
    'best-sellers': bestSellers.length > 0 && (
      <section key="best-sellers" className="border-y border-[#E8DAC5] bg-[#FAF5EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Customer Favorites</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916] sm:text-4xl">Best Selling Products</h2>
            </div>
            <button type="button" onClick={() => navigate('savories')} className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">
              Shop Savories <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => <CatalogProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>
    ),
    offers: (activeCms.promoBanners ?? []).filter((b) => b.active).length > 0 && (
      <section key="offers" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {activeCms.promoBanners.filter((b) => b.active).map((offer) => (
            <div key={offer.id} className="flex flex-col justify-between gap-4 border border-[#E8DAC5] bg-gradient-to-br from-[#FFFDF9] to-[#F7EEDC] p-7 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A1215]">Active Store Offer</p>
                <h3 className="mt-1.5 font-serif text-2xl font-semibold text-[#231916]">{offer.title}</h3>
                <p className="mt-1 text-xs text-[#6B574C]">{offer.subtitle}</p>
              </div>
              {offer.code && (
                <button
                  type="button"
                  onClick={() => copyCode(offer.code)}
                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border border-dashed border-[#7A1215] bg-white px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#7A1215] hover:bg-[#7A1215] hover:text-white"
                >
                  {copiedCode === offer.code ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> {offer.code}</>}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    ),
    'gift-hampers': giftHampers.length > 0 && (
      <section key="gift-hampers" className="bg-[#4A0A0C] py-16 text-[#FFFCF7] lg:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6B84F]">Festive & Corporate Gifting</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">Make Every Celebration Special!</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#F5E8D5]/85">
                Personalize keepsake boxes with satin wraps, handwritten message cards, and scheduled delivery for Diwali, weddings, birthdays, and corporate teams.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => navigate('gift-hampers')} className="inline-flex cursor-pointer items-center gap-2 bg-[#C9942A] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#231916] hover:bg-[#DDA93C]">
                <Gift className="h-4 w-4" /> Explore Hampers
              </button>
              <button type="button" onClick={() => setIsBulkModalOpen(true)} className="inline-flex cursor-pointer items-center gap-2 border border-[#F5E8D5]/45 px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-white hover:text-[#4A0A0C]">
                Bulk Order Inquiry
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {giftHampers.map((hamper) => <CatalogProductCard key={hamper.id} product={hamper} />)}
          </div>
        </div>
      </section>
    ),
    trending: trendingProducts.length > 0 && (
      <section key="trending" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">
              <Flame className="h-3.5 w-3.5 text-[#C9942A]" /> Trending Now
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916] sm:text-4xl">Most Explored This Season</h2>
          </div>
          <button type="button" onClick={() => navigate('products')} className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">
            View Catalog <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingProducts.map((p) => <CatalogProductCard key={p.id} product={p} />)}
        </div>
      </section>
    ),
    'new-arrivals': newArrivals.length > 0 && (
      <section key="new-arrivals" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Freshly Added</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916] sm:text-4xl">New Arrivals</h2>
          </div>
          <button type="button" onClick={() => navigate('products')} className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">
            Browse Full Catalog <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((product) => <CatalogProductCard key={product.id} product={product} />)}
        </div>
      </section>
    ),
    festival: festivalPicks.length > 0 && (
      <section key="festival" className="border-y border-[#E8DAC5] bg-[#FAF5EC] py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Festival Collections</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916]">Sweets, Pure Ghee & Dry Fruits</h2>
            </div>
            <button type="button" onClick={() => navigate('sweets')} className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215]">
              Explore Sweets <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {festivalPicks.map((item) => <CatalogProductCard key={item.id} product={item} />)}
          </div>
        </div>
      </section>
    ),
    story: (
      <section key="story" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="relative overflow-hidden border border-[#E8DAC5] bg-[#F4EBD9]">
            <SafeImage src="/src/assets/images/heritage_craftsmanship_1798218024655.jpg" alt="Haldiram's traditional craftsmanship" className="aspect-[4/3] w-full object-cover" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Our Heritage</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916] sm:text-4xl">{settings.aboutTitle}</h2>
            <p className="mt-4 text-sm leading-relaxed text-[#52423A] sm:text-base">{settings.aboutIntro}</p>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E8DAC5] pt-6 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A1215]">Our Mission</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52423A]">{settings.mission}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A1215]">Our Vision</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#52423A]">{settings.vision}</p>
              </div>
            </div>
            <button type="button" onClick={() => navigate('about')} className="mt-7 inline-flex cursor-pointer items-center gap-2 border border-[#7A1215] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215] hover:bg-[#7A1215] hover:text-white">
              Read Our Full Story <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    ),
    reviews: (
      <section key="reviews" className="border-y border-[#E8DAC5] bg-[#FAF5EC] py-16 lg:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A1215]">Customer Voices</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#231916]">Genuine Reviews Only</h2>
              <p className="mt-1 text-sm text-[#6B574C]">Every review below is submitted directly by real shoppers—never fabricated.</p>
            </div>
            <button type="button" onClick={() => setReviewFormOpen((v) => !v)} className="cursor-pointer border border-[#7A1215] bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#7A1215] hover:bg-[#7A1215] hover:text-white">
              {reviewFormOpen ? 'Close Form' : 'Write a Review'}
            </button>
          </div>
          {reviewFormOpen && (
            <form onSubmit={handleReviewSubmit} className="mb-10 border border-[#E8DAC5] bg-white p-6">
              <h3 className="font-serif text-xl font-semibold text-[#231916]">Share Your Experience</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Product</label>
                  <select value={reviewProductId || products[0]?.id || ''} onChange={(e) => setReviewProductId(e.target.value)} className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm">
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Your Name</label>
                  <input required value={reviewAuthor} onChange={(e) => setReviewAuthor(e.target.value)} placeholder="e.g. Ananya Sharma" className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">City</label>
                  <input value={reviewCity} onChange={(e) => setReviewCity(e.target.value)} placeholder="e.g. Jaipur" className="w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A3830]">Rating</label>
                  <div className="flex items-center gap-1 pt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} type="button" onClick={() => setReviewRating(star)} className="cursor-pointer" aria-label={`Rate ${star} stars`}>
                        <Star className={`h-5 w-5 ${star <= reviewRating ? 'fill-[#C9942A] text-[#C9942A]' : 'text-[#D6C6B2]'}`} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <textarea required rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Tell other shoppers about taste, freshness, and packaging..." className="mt-4 w-full border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
              <button type="submit" disabled={reviewBusy} className="mt-4 cursor-pointer bg-[#7A1215] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#5E0E10] disabled:opacity-60">
                {reviewBusy ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
          {reviews.length === 0 ? (
            <div className="border border-dashed border-[#DFCBB2] bg-white px-6 py-12 text-center">
              <Star className="mx-auto h-7 w-7 text-[#C9942A]" />
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#231916]">Be the First to Share a Review</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#6B574C]">We never display placeholder testimonials. Leave your honest feedback here after tasting our collection.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {reviews.slice(0, 6).map((rev) => (
                <article key={rev.id} className="border border-[#E8DAC5] bg-white p-6">
                  <div className="flex items-center gap-0.5 text-[#C9942A]">
                    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 ${n <= rev.rating ? 'fill-current' : 'text-[#DFCBB2]'}`} />)}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#3F3029]">“{rev.comment}”</p>
                  {rev.adminReply && (
                    <div className="mt-3 border-l-2 border-[#C9942A] bg-[#FAF5EC] px-3 py-2 text-xs text-[#4A3830]">
                      <strong>Store Reply:</strong> {rev.adminReply}
                    </div>
                  )}
                  <div className="mt-4 border-t border-[#F0E5D5] pt-3">
                    <p className="text-sm font-semibold text-[#231916]">{rev.authorName} · <span className="font-normal text-[#7B6559]">{rev.city}</span></p>
                    <p className="text-xs text-[#7A1215]">{rev.productName}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    ),
    newsletter: (
      <section key="newsletter" className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="bg-[#7A1215] px-6 py-12 text-center text-white sm:px-12">
          <Mail className="mx-auto h-7 w-7 text-[#E6B84F]" />
          <h2 className="mt-3 font-serif text-3xl font-semibold">Join the Haldiram’s Table</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#F5E8D5]/90">Receive seasonal hamper previews, festival launches, and member-only pantry offers.</p>
          <form onSubmit={handleNewsletterSubmit} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
            <input type="email" required value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} placeholder="Enter your email address" className="flex-1 bg-white px-4 py-3 text-sm text-[#231916] outline-none placeholder:text-[#8E786A]" />
            <button type="submit" disabled={newsletterStatus === 'saving'} className="cursor-pointer bg-[#C9942A] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#231916] hover:bg-[#DDA93C] disabled:opacity-60">
              {newsletterStatus === 'saving' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
          {newsletterMsg && <p className={`mt-3 text-xs font-medium ${newsletterStatus === 'error' ? 'text-[#FFD5D5]' : 'text-[#F5E8D5]'}`}>{newsletterMsg}</p>}
        </div>
      </section>
    ),
  };

  const orderedKeys = activeCms.sectionOrder?.length
    ? activeCms.sectionOrder
    : ['hero', 'categories', 'best-sellers', 'offers', 'gift-hampers', 'trending', 'new-arrivals', 'festival', 'story', 'reviews', 'newsletter'];

  return (
    <div className="bg-[#FFFCF7]">
      {previewHomepage && (
        <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-3 bg-[#C9942A] px-4 py-2.5 text-xs font-semibold text-[#231916] shadow">
          <span className="inline-flex items-center gap-2">
            <Eye className="h-4 w-4" /> Previewing unpublished homepage draft — customers cannot see this yet.
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handlePublishPreview} className="cursor-pointer bg-[#7A1215] px-3.5 py-1.5 text-white">Publish Live</button>
            <button type="button" onClick={() => { setPreviewHomepage(null); navigate('admin'); }} className="cursor-pointer border border-[#231916]/40 px-3 py-1.5">Back to Editor</button>
          </div>
        </div>
      )}
      {orderedKeys.filter((k) => !hiddenSet.has(k)).map((k) => sections[k] ?? null)}
    </div>
  );
}
