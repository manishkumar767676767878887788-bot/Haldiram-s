import { useEffect, useState } from 'react';
import { Calendar, Gift, Heart, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  PACKAGING_OPTIONS,
  WRAPPING_OPTIONS,
  formatINR,
  getDiscountPercent,
} from '../types';
import { SafeImage } from './SafeImage';

export function ProductModal() {
  const {
    selectedProduct,
    closeProductModal,
    products,
    addToCart,
    toggleWishlist,
    isInWishlist,
    reviews,
    submitReview,
    getRatingStats,
    user,
  } = useStore();

  const live = selectedProduct
    ? products.find((p) => p.id === selectedProduct.id) ?? selectedProduct
    : null;

  const [imgIdx, setImgIdx] = useState(0);
  const [variantIdx, setVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);

  // Gift hamper customization state
  const [pkgIdx, setPkgIdx] = useState(0);
  const [wrapIdx, setWrapIdx] = useState(0);
  const [message, setMessage] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');

  // Genuine review form
  const [showReview, setShowReview] = useState(false);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);

  useEffect(() => {
    setImgIdx(0);
    setVariantIdx(0);
    setQty(1);
    setPkgIdx(0);
    setWrapIdx(0);
    setMessage('');
    setRecipientName('');
    setRecipientPhone('');
    setDeliveryDate('');
    setShowReview(false);
    setRevName(user?.name ?? '');
  }, [live?.id, user?.name]);

  useEffect(() => {
    if (!live) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeProductModal();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [live, closeProductModal]);

  if (!live) return null;

  const isHamper = live.category === 'gift-hampers';
  const variant = live.variants[variantIdx] ?? live.variants[0];
  const pkg = PACKAGING_OPTIONS[pkgIdx] ?? PACKAGING_OPTIONS[0];
  const wrap = WRAPPING_OPTIONS[wrapIdx] ?? WRAPPING_OPTIONS[0];
  const extraFee = isHamper ? pkg.fee + wrap.fee : 0;
  const displayPrice = variant.price + extraFee;
  const displayMrp = variant.mrp + extraFee;
  const discount = getDiscountPercent(variant.mrp, variant.price);
  const outOfStock = variant.stock <= 0;
  const rating = getRatingStats(live.id);
  const itemReviews = reviews.filter((r) => r.productId === live.id);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const handleAction = (openCheckout: boolean) => {
    addToCart(
      live,
      variant,
      qty,
      isHamper
        ? {
            packaging: pkg.label,
            wrapping: wrap.label,
            packagingFee: pkg.fee,
            wrappingFee: wrap.fee,
            message: message.trim() || undefined,
            recipientName: recipientName.trim() || undefined,
            recipientPhone: recipientPhone.trim() || undefined,
            deliveryDate: deliveryDate || undefined,
          }
        : undefined,
      openCheckout,
    );
    closeProductModal();
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setRevBusy(true);
    try {
      await submitReview({
        productId: live.id,
        productName: live.name,
        authorName: revName.trim(),
        city: revCity.trim() || 'India',
        rating: revRating,
        comment: revComment.trim(),
      });
      setRevComment('');
      setShowReview(false);
    } finally {
      setRevBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={live.name}
    >
      <div
        className="absolute inset-0 bg-[#231916]/65 backdrop-blur-[2px]"
        onClick={closeProductModal}
      />

      <div className="animate-modal-in relative z-10 w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-xl bg-[#FFFCF7] border border-[#E5D7BF] shadow-2xl">
        <button
          type="button"
          onClick={closeProductModal}
          aria-label="Close product details"
          className="sticky float-right right-4 top-4 z-20 m-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#231916] border border-[#E5D7BF] hover:text-[#7A1215] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 clear-both">
          {/* Gallery & Specs */}
          <div className="lg:col-span-5 bg-[#FAF5EC] p-5 sm:p-7 border-b lg:border-b-0 lg:border-r border-[#E5D7BF]">
            <div className="aspect-[4/3] overflow-hidden rounded-lg border border-[#E5D7BF] bg-white">
              <SafeImage
                src={live.images[imgIdx] ?? live.images[0] ?? ''}
                alt={live.name}
                objectPosition={live.imagePosition}
                className="h-full w-full"
              />
            </div>

            {live.images.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {live.images.map((u, i) => (
                  <button
                    key={`${u}-${i}`}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    className={`aspect-[4/3] overflow-hidden rounded border-2 cursor-pointer ${
                      imgIdx === i ? 'border-[#7A1215]' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={u} alt={`${live.name} view ${i + 1}`} className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}

            {/* Nutritional Information */}
            {live.nutrition && (
              <div className="mt-6 pt-5 border-t border-[#E5D7BF]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C6414] mb-2.5">
                  Nutritional Info (per {live.nutrition.servingSize})
                </h3>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    ['Energy', live.nutrition.energy],
                    ['Protein', live.nutrition.protein],
                    ['Carbs', live.nutrition.carbs],
                    ['Fat', live.nutrition.fat],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded bg-white border border-[#E5D7BF]/80 py-2 px-1">
                      <p className="text-[10px] text-[#8E7D75]">{k}</p>
                      <p className="text-xs font-semibold text-[#231916] tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Genuine Reviews */}
            <div className="mt-6 pt-5 border-t border-[#E5D7BF]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8C6414]">
                  Genuine Reviews ({rating.count})
                </span>
                <button
                  type="button"
                  onClick={() => setShowReview((v) => !v)}
                  className="text-xs font-semibold text-[#7A1215] hover:underline cursor-pointer"
                >
                  {showReview ? 'Cancel' : 'Write Review'}
                </button>
              </div>

              {showReview && (
                <form onSubmit={handleReviewSubmit} className="mb-3 space-y-2 rounded-lg bg-white border border-[#E5D7BF] p-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button key={s} type="button" onClick={() => setRevRating(s)} className="cursor-pointer">
                        <Star className={`h-4 w-4 ${s <= revRating ? 'fill-[#C9942A] text-[#C9942A]' : 'text-[#D6C7B0]'}`} />
                      </button>
                    ))}
                  </div>
                  <input required value={revName} onChange={(e) => setRevName(e.target.value)} placeholder="Your name" className="w-full rounded border border-[#E5D7BF] px-2.5 py-1.5 text-xs" />
                  <input value={revCity} onChange={(e) => setRevCity(e.target.value)} placeholder="City (optional)" className="w-full rounded border border-[#E5D7BF] px-2.5 py-1.5 text-xs" />
                  <textarea required rows={2} value={revComment} onChange={(e) => setRevComment(e.target.value)} placeholder="Share your honest experience" className="w-full rounded border border-[#E5D7BF] px-2.5 py-1.5 text-xs" />
                  <button type="submit" disabled={revBusy} className="rounded bg-[#7A1215] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                    {revBusy ? 'Saving...' : 'Submit Review'}
                  </button>
                </form>
              )}

              {itemReviews.length === 0 ? (
                <p className="text-xs text-[#6D5C55]">No reviews yet. Be the first to rate this item.</p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {itemReviews.map((r) => (
                    <div key={r.id} className="rounded bg-white border border-[#E5D7BF]/80 p-2.5 text-xs">
                      <div className="flex justify-between font-semibold text-[#231916]">
                        <span>{r.authorName}</span>
                        <span className="text-[#8C6414] tabular-nums">{r.rating} / 5</span>
                      </div>
                      <p className="mt-1 text-[#453732]">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Purchase & Customization Details */}
          <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-2 text-xs text-[#6D5C55]">
              <span>
                {live.subcategory} · SKU {live.sku}
              </span>
              <span className={outOfStock ? 'text-[#961A1E] font-medium' : 'text-emerald-800 font-medium'}>
                {outOfStock ? 'Out of stock' : `${variant.stock} in stock`}
              </span>
            </div>

            <div className="mt-2 flex items-start justify-between gap-4">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#231916]">
                {live.name}
              </h2>
              <button
                type="button"
                onClick={() => toggleWishlist(live.id)}
                aria-label="Toggle wishlist"
                className="p-2 rounded-full border border-[#E5D7BF] bg-white text-[#453732] hover:text-[#7A1215] cursor-pointer shrink-0"
              >
                <Heart className={`h-4 w-4 ${isInWishlist(live.id) ? 'fill-[#7A1215] text-[#7A1215]' : ''}`} />
              </button>
            </div>

            <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl font-semibold text-[#231916] tabular-nums">
                {formatINR(displayPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-[#8E7D75] line-through tabular-nums">
                    {formatINR(displayMrp)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800 tabular-nums">
                    {discount}% off MRP
                  </span>
                </>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#453732]">{live.description}</p>

            {/* Variants */}
            <div className="mt-6 pt-5 border-t border-[#E5D7BF]">
              <p className="text-xs font-medium text-[#453732] mb-2">
                {isHamper ? 'Select Hamper Size' : 'Select Weight / Pack Size'}
              </p>
              <div className="flex flex-wrap gap-2">
                {live.variants.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      idx === variantIdx
                        ? 'border-[#7A1215] bg-[#7A1215] text-[#FFF8EC]'
                        : 'border-[#E5D7BF] bg-white text-[#231916] hover:border-[#C9942A]'
                    }`}
                  >
                    {v.label} · {formatINR(v.price)}
                  </button>
                ))}
              </div>
            </div>

            {/* Gift Customization only for Gift Hampers */}
            {isHamper && (
              <div className="mt-5 pt-5 border-t border-[#E5D7BF] space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A1215]">
                  <Gift className="h-4 w-4" />
                  Gift Packaging &amp; Personalization
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PACKAGING_OPTIONS.map((o, idx) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setPkgIdx(idx)}
                      className={`rounded-md border px-3 py-2 text-left text-xs cursor-pointer ${
                        idx === pkgIdx ? 'border-[#7A1215] bg-[#FBF1F1] text-[#7A1215]' : 'border-[#E5D7BF] bg-white text-[#453732]'
                      }`}
                    >
                      <div className="flex justify-between font-semibold gap-2">
                        <span className="truncate">{o.label}</span>
                        <span className="tabular-nums shrink-0">{o.fee > 0 ? `+${formatINR(o.fee)}` : 'Incl.'}</span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {WRAPPING_OPTIONS.map((o, idx) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setWrapIdx(idx)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        idx === wrapIdx ? 'border-[#7A1215] bg-[#7A1215] text-white' : 'border-[#E5D7BF] bg-white text-[#453732]'
                      }`}
                    >
                      {o.label} {o.fee > 0 ? `(+${formatINR(o.fee)})` : ''}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={160}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Personalised gift card message (optional, max 160 chars)"
                  className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Recipient name" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs" />
                  <input value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} placeholder="Recipient phone" className="rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-xs" />
                  <div className="relative">
                    <Calendar className="h-3 w-3 text-[#8C6414] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input type="date" min={tomorrow} value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full rounded-md border border-[#E5D7BF] bg-white pl-7 pr-2 py-2 text-xs" />
                  </div>
                </div>
              </div>
            )}

            {/* Buy Bar */}
            <div className="mt-6 pt-5 border-t border-[#E5D7BF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#E5D7BF] rounded-md bg-white">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5 cursor-pointer">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-3 text-sm font-semibold tabular-nums">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(Math.max(1, variant.stock), q + 1))} className="p-2.5 cursor-pointer">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-lg font-semibold text-[#231916] tabular-nums">
                  {formatINR(displayPrice * qty)}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAction(false)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#7A1215] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#7A1215] hover:bg-[#FBF1F1] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => handleAction(true)}
                  className="rounded-md bg-[#7A1215] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFF8EC] hover:bg-[#630E11] disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  Buy Now
                </button>
              </div>
            </div>

            {/* Product Details List */}
            <dl className="mt-6 pt-5 border-t border-[#F1E8D8] space-y-2.5 text-xs leading-relaxed">
              {live.ingredients.length > 0 && (
                <div>
                  <dt className="font-semibold text-[#231916]">Ingredients</dt>
                  <dd className="text-[#6D5C55]">{live.ingredients.join(', ')}</dd>
                </div>
              )}
              {live.prepInstructions && (
                <div>
                  <dt className="font-semibold text-[#231916]">
                    Preparation Instructions {live.prepTime ? `(${live.prepTime})` : ''}
                  </dt>
                  <dd className="text-[#6D5C55]">{live.prepInstructions}</dd>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <dt className="font-semibold text-[#231916]">Shelf Life</dt>
                  <dd className="text-[#6D5C55]">{live.shelfLife}</dd>
                </div>
                {live.servings && (
                  <div>
                    <dt className="font-semibold text-[#231916]">Servings</dt>
                    <dd className="text-[#6D5C55]">{live.servings}</dd>
                  </div>
                )}
              </div>
              <div>
                <dt className="font-semibold text-[#231916]">Allergen Info</dt>
                <dd className="text-[#6D5C55]">{live.allergens}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
