import { useState } from 'react';
import { Copy, Edit3, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  CatalogCategory,
  CatalogProduct,
  formatINR,
  getDiscountPercent,
  ProductVariant,
} from '../../types';
import SafeImage from '../SafeImage';
import { uploadImageFile } from './adminUtils';

interface Props {
  products: CatalogProduct[];
  categories: CatalogCategory[];
  onlyHampers?: boolean;
  onChanged: () => Promise<void>;
  showToast: (msg: string) => void;
}

export function AdminProductsTab({ products, categories, onlyHampers = false, onChanged, showToast }: Props) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState(onlyHampers ? 'gift-hampers' : 'all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogProduct | null>(null);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: onlyHampers ? 'gift-hampers' : 'savories',
    subcategory: onlyHampers ? 'Festival Gift Hampers' : 'Classic',
    shortDescription: '',
    description: '',
    shelfLife: '6 months',
    allergens: 'See pack label.',
    ingredientsText: '',
    servingSize: '30g',
    energy: '',
    protein: '',
    carbs: '',
    fat: '',
    images: [] as string[],
    newImageUrl: '',
    variants: [{ label: '250g', weightGrams: 250, mrp: 150, price: 150, stock: 25 }] as ProductVariant[],
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
    isTrending: false,
    published: true,
  });

  const filtered = products.filter((p) => {
    if (onlyHampers && p.category !== 'gift-hampers') return false;
    if (!onlyHampers && catFilter !== 'all' && p.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.sku} ${p.category} ${p.subcategory}`.toLowerCase().includes(q);
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      sku: `HLD-${Date.now().toString().slice(-5)}`,
      category: onlyHampers ? 'gift-hampers' : (categories[0]?.slug || 'savories'),
      subcategory: onlyHampers ? 'Festival Gift Hampers' : 'Classic',
      shortDescription: '',
      description: '',
      shelfLife: onlyHampers ? '45 days' : '6 months',
      allergens: 'See pack label.',
      ingredientsText: '',
      servingSize: '30g',
      energy: '',
      protein: '',
      carbs: '',
      fat: '',
      images: [
        onlyHampers
          ? '/src/assets/images/hamper_diwali_festival_1798218438506.jpg'
          : '/src/assets/images/category_bikaneri_namkeen_1798218022910.jpg',
      ],
      newImageUrl: '',
      variants: [
        onlyHampers
          ? { label: 'Classic (1kg)', weightGrams: 1000, mrp: 1995, price: 1795, stock: 20 }
          : { label: '250g', weightGrams: 250, mrp: 150, price: 150, stock: 25 },
      ],
      isFeatured: onlyHampers,
      isBestSeller: false,
      isNewArrival: true,
      isTrending: false,
      published: true,
    });
    setModalOpen(true);
  };

  const openEdit = (p: CatalogProduct) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      subcategory: p.subcategory,
      shortDescription: p.shortDescription,
      description: p.description,
      shelfLife: p.shelfLife,
      allergens: p.allergens,
      ingredientsText: p.ingredients.join(', '),
      servingSize: p.nutrition?.servingSize ?? '30g',
      energy: p.nutrition?.energy ?? '',
      protein: p.nutrition?.protein ?? '',
      carbs: p.nutrition?.carbs ?? '',
      fat: p.nutrition?.fat ?? '',
      images: [...p.images],
      newImageUrl: '',
      variants: p.variants.map((v) => ({ ...v })),
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
      isTrending: Boolean(p.isTrending),
      published: p.published,
    });
    setModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: onlyHampers ? 'gift-hampers' : form.category,
      subcategory: form.subcategory.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      shelfLife: form.shelfLife.trim(),
      allergens: form.allergens.trim(),
      ingredients: form.ingredientsText.split(',').map((s) => s.trim()).filter(Boolean),
      nutrition: form.energy || form.protein || form.carbs || form.fat
        ? {
            servingSize: form.servingSize,
            energy: form.energy,
            protein: form.protein,
            carbs: form.carbs,
            fat: form.fat,
          }
        : undefined,
      images: form.images,
      variants: form.variants,
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isNewArrival: form.isNewArrival,
      isTrending: form.isTrending,
      published: form.published,
    };
    try {
      if (editing) {
        await apiFetch(`/api/admin/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Product updated on live storefront');
      } else {
        await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Product created & synced live');
      }
      setModalOpen(false);
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  const duplicateProduct = async (id: string) => {
    try {
      await apiFetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' });
      showToast('Product duplicated as draft');
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const togglePublished = async (p: CatalogProduct) => {
    await apiFetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ published: !p.published }),
    });
    showToast(p.published ? 'Product unpublished' : 'Product published live');
    await onChanged();
  };

  const removeProduct = async (id: string) => {
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted from catalog');
    await onChanged();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of files) {
        urls.push(await uploadImageFile(f));
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
      showToast(`${urls.length} image(s) uploaded`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">
            {onlyHampers ? 'Gift Hampers Management' : 'Product Management'} ({filtered.length})
          </h2>
          <p className="text-xs text-[#6B574C]">
            {onlyHampers
              ? 'Manage festival, wedding, corporate, and customizable gift hampers synced to the Gift Hampers page.'
              : 'Every change syncs automatically with your live category pages.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!onlyHampers && (
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          )}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SKU..."
            className="rounded-lg border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={openNew}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7A1215] px-4 py-2 text-xs font-bold text-white hover:bg-[#5E0E10]"
          >
            <Plus className="h-3.5 w-3.5" /> {onlyHampers ? 'Add Hamper' : 'Add Product'}
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
            <tr>
              <th className="py-2.5 pr-3">Product</th>
              <th className="py-2.5 pr-3">Category / Type</th>
              <th className="py-2.5 pr-3">Price &amp; Discount</th>
              <th className="py-2.5 pr-3">Stock</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E5D5]">
            {filtered.map((p) => {
              const v0 = p.variants[0];
              const disc = v0 ? getDiscountPercent(v0.mrp, v0.price) : 0;
              const stock = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="hover:bg-[#FAF5EC]/50">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-3">
                      <SafeImage src={p.images[0] || ''} alt={p.name} className="h-11 w-11 shrink-0 rounded object-cover border border-[#E8DAC5]" />
                      <div>
                        <p className="font-semibold text-[#231916]">{p.name}</p>
                        <p className="text-[11px] text-[#7B6559]">{p.sku} · {p.images.length} img</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="capitalize font-medium">{p.category}</p>
                    <p className="text-[11px] text-[#6B574C]">{p.subcategory}</p>
                  </td>
                  <td className="py-3 pr-3 tabular-nums">
                    <p className="font-semibold">{formatINR(v0?.price ?? 0)}</p>
                    {disc > 0 && <p className="text-[11px] text-emerald-800">MRP {formatINR(v0.mrp)} ({disc}% off)</p>}
                  </td>
                  <td className={`py-3 pr-3 tabular-nums font-semibold ${stock <= 10 ? 'text-[#A4161A]' : 'text-[#231916]'}`}>
                    {stock} units
                  </td>
                  <td className="py-3 pr-3">
                    <button
                      type="button"
                      onClick={() => togglePublished(p)}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.published
                          ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800'
                          : 'border-[#DFCBB2] bg-[#FAF5EC] text-[#6B574C]'
                      }`}
                    >
                      {p.published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={() => openEdit(p)} className="cursor-pointer rounded p-1.5 text-[#7A1215] hover:bg-[#FAF0F0]" title="Edit">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => duplicateProduct(p.id)} className="cursor-pointer rounded p-1.5 text-[#8C6414] hover:bg-[#FCF6E8]" title="Duplicate">
                        <Copy className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => removeProduct(p.id)} className="cursor-pointer rounded p-1.5 text-[#A4161A] hover:bg-[#FBF1F1]" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#231916]/60 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E8DAC5] bg-[#FFFCF7] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E8DAC5] pb-3">
              <h3 className="font-serif text-2xl font-semibold text-[#231916]">
                {editing ? `Edit ${editing.name}` : onlyHampers ? 'Add Gift Hamper' : 'Add New Product'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveProduct} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product Name *" className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU" className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
                {!onlyHampers && (
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm">
                    {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                )}
                <input value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="Subcategory (e.g. Diwali Special Hampers)" className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
                <input value={form.shelfLife} onChange={(e) => setForm({ ...form, shelfLife: e.target.value })} placeholder="Shelf Life (e.g. 6 months)" className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
                <input value={form.allergens} onChange={(e) => setForm({ ...form, allergens: e.target.value })} placeholder="Allergens" className="rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
              </div>

              <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} placeholder="Short Summary" className="w-full rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Full Description" className="w-full rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />
              <input value={form.ingredientsText} onChange={(e) => setForm({ ...form, ingredientsText: e.target.value })} placeholder="Ingredients (comma separated)" className="w-full rounded border border-[#DFCBB2] bg-white px-3 py-2 text-sm" />

              {/* Nutrition */}
              <div className="rounded-lg border border-[#E8DAC5] bg-white p-3">
                <p className="mb-2 font-semibold text-[#231916]">Nutritional Information (optional)</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <input value={form.servingSize} onChange={(e) => setForm({ ...form, servingSize: e.target.value })} placeholder="Serving" className="rounded border border-[#DFCBB2] px-2 py-1.5" />
                  <input value={form.energy} onChange={(e) => setForm({ ...form, energy: e.target.value })} placeholder="Energy" className="rounded border border-[#DFCBB2] px-2 py-1.5" />
                  <input value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} placeholder="Protein" className="rounded border border-[#DFCBB2] px-2 py-1.5" />
                  <input value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} placeholder="Carbs" className="rounded border border-[#DFCBB2] px-2 py-1.5" />
                  <input value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} placeholder="Fat" className="rounded border border-[#DFCBB2] px-2 py-1.5" />
                </div>
              </div>

              {/* Multi-Image Upload */}
              <div className="rounded-lg border border-[#E8DAC5] bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#231916]">Product Images ({form.images.length})</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-1.5 font-semibold text-[#7A1215]">
                    <ImagePlus className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : 'Upload Multiple Images'}
                    <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={handleUpload} className="hidden" />
                  </label>
                </div>
                <div className="mt-2 flex gap-2">
                  <input value={form.newImageUrl} onChange={(e) => setForm({ ...form, newImageUrl: e.target.value })} placeholder="Or paste image URL..." className="flex-1 rounded border border-[#DFCBB2] px-2.5 py-1.5" />
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.newImageUrl.trim()) return;
                      setForm((prev) => ({ ...prev, images: [...prev.images, prev.newImageUrl.trim()], newImageUrl: '' }));
                    }}
                    className="cursor-pointer rounded border border-[#7A1215] px-3 py-1.5 font-semibold text-[#7A1215]"
                  >
                    Add URL
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  {form.images.map((url, idx) => (
                    <div key={idx} className="relative">
                      <SafeImage src={url} alt="" className="h-16 w-16 rounded object-cover border border-[#E8DAC5]" />
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }))}
                        className="absolute -right-1.5 -top-1.5 cursor-pointer rounded-full bg-[#A4161A] p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variants */}
              <div className="rounded-lg border border-[#E8DAC5] bg-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#231916]">Weight / Pack Variants, MRP, Selling Price &amp; Stock</span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, variants: [...prev.variants, { label: '500g', weightGrams: 500, mrp: 250, price: 240, stock: 20 }] }))}
                    className="cursor-pointer font-semibold text-[#7A1215]"
                  >
                    + Add Variant
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-2 text-[10px] font-semibold uppercase text-[#7B6559]">
                  <span>Label</span><span>Weight (g)</span><span>MRP ₹</span><span>Price ₹</span><span>Stock</span><span></span>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-6 gap-2 items-center">
                    <input value={v.label} onChange={(e) => { const n = [...form.variants]; n[idx] = { ...v, label: e.target.value }; setForm({ ...form, variants: n }); }} className="rounded border border-[#DFCBB2] px-2 py-1" />
                    <input type="number" value={v.weightGrams} onChange={(e) => { const n = [...form.variants]; n[idx] = { ...v, weightGrams: Number(e.target.value) }; setForm({ ...form, variants: n }); }} className="rounded border border-[#DFCBB2] px-2 py-1" />
                    <input type="number" value={v.mrp} onChange={(e) => { const n = [...form.variants]; n[idx] = { ...v, mrp: Number(e.target.value) }; setForm({ ...form, variants: n }); }} className="rounded border border-[#DFCBB2] px-2 py-1" />
                    <input type="number" value={v.price} onChange={(e) => { const n = [...form.variants]; n[idx] = { ...v, price: Number(e.target.value) }; setForm({ ...form, variants: n }); }} className="rounded border border-[#DFCBB2] px-2 py-1" />
                    <input type="number" value={v.stock} onChange={(e) => { const n = [...form.variants]; n[idx] = { ...v, stock: Number(e.target.value) }; setForm({ ...form, variants: n }); }} className="rounded border border-[#DFCBB2] px-2 py-1" />
                    <button type="button" disabled={form.variants.length <= 1} onClick={() => setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })} className="cursor-pointer text-[#A4161A] disabled:opacity-30">
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4">
                {(
                  [
                    ['isFeatured', 'Featured'],
                    ['isBestSeller', 'Best Seller'],
                    ['isNewArrival', 'New Arrival'],
                    ['isTrending', 'Trending'],
                    ['published', 'Published Live'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex cursor-pointer items-center gap-1.5 font-medium">
                    <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="accent-[#7A1215]" />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#E8DAC5] pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer rounded border border-[#DFCBB2] px-5 py-2 font-semibold">Cancel</button>
                <button type="submit" className="cursor-pointer rounded bg-[#7A1215] px-6 py-2 font-bold text-white">
                  {editing ? 'Save Changes' : 'Publish Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
