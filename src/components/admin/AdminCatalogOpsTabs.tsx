import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  ImagePlus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import {
  CatalogCategory,
  formatINR,
  HomepageConfig,
  NavMenuItem,
  StockLogRecord,
} from '../../types';
import SafeImage from '../SafeImage';
import { uploadImageFile } from './adminUtils';

// ---------- CATEGORIES ----------
export function AdminCategoriesTab({
  categories,
  onChanged,
  showToast,
}: {
  categories: CatalogCategory[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [editing, setEditing] = useState<CatalogCategory | null>(null);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    image: '',
    bannerImage: '',
    position: categories.length + 1,
    active: true,
    subcategoriesText: '',
  });

  const reset = () => {
    setEditing(null);
    setForm({
      name: '',
      slug: '',
      tagline: '',
      description: '',
      image: '',
      bannerImage: '',
      position: categories.length + 1,
      active: true,
      subcategoriesText: '',
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      bannerImage: form.bannerImage.trim(),
      position: Number(form.position),
      active: form.active,
      subcategories: form.subcategoriesText.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing) {
        await apiFetch(`/api/admin/categories/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Category updated live');
      } else {
        await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Category created & synced live');
      }
      reset();
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  const toggleActive = async (c: CatalogCategory) => {
    await apiFetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: c.active === false }),
    });
    showToast(`${c.name} ${c.active === false ? 'activated' : 'deactivated'}`);
    await onChanged();
  };

  const uploadField = async (field: 'image' | 'bannerImage', file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setForm((prev) => ({ ...prev, [field]: url }));
      showToast('Image uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h2 className="font-serif text-2xl font-semibold text-[#231916]">Categories ({categories.length})</h2>
        <p className="text-xs text-[#6B574C]">Includes Savories, Bakery, Beverages, Ready To Eat, Ghee, Dry Fruits, Ready To Cook, Gift Hampers, and Sweets.</p>
        <div className="mt-4 divide-y divide-[#F0E5D5]">
          {categories.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <SafeImage src={c.image} alt={c.name} className="h-12 w-12 rounded object-cover border border-[#E8DAC5]" />
                <div>
                  <p className="font-semibold text-[#231916]">{c.name}</p>
                  <p className="text-xs text-[#6B574C]">#{c.slug} · Order {c.position} · {c.subcategories.length} sub</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    c.active !== false ? 'border-emerald-700/30 bg-emerald-50 text-emerald-800' : 'border-[#DFCBB2] text-[#6B574C]'
                  }`}
                >
                  {c.active !== false ? 'Active' : 'Inactive'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(c);
                    setForm({
                      name: c.name,
                      slug: c.slug,
                      tagline: c.tagline,
                      description: c.description,
                      image: c.image,
                      bannerImage: c.bannerImage,
                      position: c.position,
                      active: c.active !== false,
                      subcategoriesText: c.subcategories.join(', '),
                    });
                  }}
                  className="cursor-pointer rounded p-1.5 text-[#7A1215] hover:bg-[#FAF0F0]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                    showToast('Category deleted');
                    await onChanged();
                  }}
                  className="cursor-pointer rounded p-1.5 text-[#A4161A] hover:bg-[#FBF1F1]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={save} className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-3 h-fit">
        <h3 className="font-serif text-xl font-semibold text-[#231916]">
          {editing ? `Edit ${editing.name}` : 'Add New Category'}
        </h3>
        <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Category Name *" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        {!editing && (
          <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="URL Slug (optional)" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        )}
        <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Short Tagline" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Category Description" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        <div className="flex gap-2">
          <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Card Image URL" className="flex-1 rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs" />
          <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-2 text-xs font-semibold text-[#7A1215]">
            <ImagePlus className="h-3.5 w-3.5" />
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadField('image', e.target.files?.[0])} />
          </label>
        </div>
        <div className="flex gap-2">
          <input value={form.bannerImage} onChange={(e) => setForm({ ...form, bannerImage: e.target.value })} placeholder="Banner Image URL" className="flex-1 rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs" />
          <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-2 text-xs font-semibold text-[#7A1215]">
            <ImagePlus className="h-3.5 w-3.5" />
            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadField('bannerImage', e.target.files?.[0])} />
          </label>
        </div>
        <input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} placeholder="Display Order" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        <input value={form.subcategoriesText} onChange={(e) => setForm({ ...form, subcategoriesText: e.target.value })} placeholder="Subcategories (comma separated)" className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
        <label className="flex items-center gap-2 text-xs font-medium">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-[#7A1215]" /> Active on live storefront
        </label>
        <div className="flex gap-2 pt-1">
          <button type="submit" className="flex-1 cursor-pointer rounded bg-[#7A1215] py-2.5 text-xs font-bold uppercase tracking-wider text-white">
            {editing ? 'Save Category' : 'Add Category'}
          </button>
          {editing && <button type="button" onClick={reset} className="cursor-pointer rounded border border-[#DFCBB2] px-4 py-2 text-xs font-semibold">Cancel</button>}
        </div>
      </form>
    </div>
  );
}

// ---------- HOMEPAGE CMS EDITOR ----------
const SECTION_LABELS: Record<string, string> = {
  hero: 'Hero Banner',
  categories: 'Featured Categories',
  'best-sellers': 'Best Selling Products',
  offers: 'Promotional Offer Banners',
  'gift-hampers': 'Gift Hampers Showcase',
  trending: 'Trending Products',
  'new-arrivals': 'New Arrivals',
  festival: 'Festival Collections',
  story: 'Brand Story & Heritage',
  reviews: 'Customer Reviews',
  newsletter: 'Newsletter Subscription',
};

export function AdminHomepageTab({
  homepageConfig,
  onPreviewDraft,
  onChanged,
  showToast,
}: {
  homepageConfig: HomepageConfig;
  onPreviewDraft: (draft: HomepageConfig) => void;
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [form, setForm] = useState<HomepageConfig>(homepageConfig.draft ? { ...homepageConfig.draft, draft: null } : { ...homepageConfig });

  const moveSection = (idx: number, dir: -1 | 1) => {
    const next = [...form.sectionOrder];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm({ ...form, sectionOrder: next });
  };

  const toggleSection = (key: string) => {
    const set = new Set(form.hiddenSections ?? []);
    if (set.has(key)) set.delete(key);
    else set.add(key);
    setForm({ ...form, hiddenSections: Array.from(set) });
  };

  const saveDraft = async (publish: boolean) => {
    try {
      await apiFetch('/api/admin/homepage', {
        method: 'PUT',
        body: JSON.stringify({ ...form, publish }),
      });
      await onChanged();
      if (publish) {
        showToast('Homepage published live!');
      } else {
        showToast('Draft saved — click Preview to inspect before publishing.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleHeroUpload = async (file?: File) => {
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      setForm({ ...form, heroImage: url });
      showToast('Hero banner uploaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E8DAC5] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#231916]">Homepage Editor</h2>
            <p className="text-xs text-[#6B574C]">Edit hero banner, promo offers, section order, and preview before publishing live.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await saveDraft(false);
                onPreviewDraft(form);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9942A] bg-[#FCF6E8] px-4 py-2 text-xs font-bold text-[#7A1215]"
            >
              <Eye className="h-3.5 w-3.5" /> Preview Changes
            </button>
            <button
              type="button"
              onClick={() => saveDraft(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7A1215] px-5 py-2 text-xs font-bold text-white"
            >
              <Save className="h-3.5 w-3.5" /> Publish Live
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Hero Badge</label>
            <input value={form.heroBadge} onChange={(e) => setForm({ ...form, heroBadge: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Hero Headline</label>
            <input value={form.heroHeadline} onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Hero Subtitle</label>
            <textarea rows={2} value={form.heroSubtitle} onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Primary Button Text</label>
            <input value={form.heroPrimaryLabel} onChange={(e) => setForm({ ...form, heroPrimaryLabel: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Secondary Button Text</label>
            <input value={form.heroSecondaryLabel} onChange={(e) => setForm({ ...form, heroSecondaryLabel: e.target.value })} className="w-full rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <SafeImage src={form.heroImage} alt="Hero preview" className="h-16 w-28 rounded object-cover border border-[#E8DAC5]" />
            <input value={form.heroImage} onChange={(e) => setForm({ ...form, heroImage: e.target.value })} className="flex-1 rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs" />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#C9942A] bg-[#FCF6E8] px-3 py-2 text-xs font-semibold text-[#7A1215]">
              <ImagePlus className="h-3.5 w-3.5" /> Upload Banner
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleHeroUpload(e.target.files?.[0])} />
            </label>
          </div>
        </div>
      </div>

      {/* Promotional Banners & Section Order */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-[#231916]">Promotional Banners</h3>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  promoBanners: [
                    ...form.promoBanners,
                    { id: `promo-${Date.now()}`, title: 'New Offer', subtitle: 'Offer details', code: 'FESTIVE10', active: true },
                  ],
                })
              }
              className="cursor-pointer text-xs font-semibold text-[#7A1215]"
            >
              + Add Banner
            </button>
          </div>
          {form.promoBanners.map((b, idx) => (
            <div key={b.id} className="rounded-lg border border-[#E8DAC5] bg-[#FFFCF7] p-3 space-y-2 text-xs">
              <div className="flex gap-2">
                <input value={b.title} onChange={(e) => { const n = [...form.promoBanners]; n[idx] = { ...b, title: e.target.value }; setForm({ ...form, promoBanners: n }); }} placeholder="Title" className="flex-1 rounded border border-[#DFCBB2] bg-white px-2 py-1.5" />
                <input value={b.code} onChange={(e) => { const n = [...form.promoBanners]; n[idx] = { ...b, code: e.target.value.toUpperCase() }; setForm({ ...form, promoBanners: n }); }} placeholder="Code" className="w-28 rounded border border-[#DFCBB2] bg-white px-2 py-1.5 uppercase" />
              </div>
              <input value={b.subtitle} onChange={(e) => { const n = [...form.promoBanners]; n[idx] = { ...b, subtitle: e.target.value }; setForm({ ...form, promoBanners: n }); }} placeholder="Subtitle" className="w-full rounded border border-[#DFCBB2] bg-white px-2 py-1.5" />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={b.active} onChange={(e) => { const n = [...form.promoBanners]; n[idx] = { ...b, active: e.target.checked }; setForm({ ...form, promoBanners: n }); }} className="accent-[#7A1215]" /> Active
                </label>
                <button type="button" onClick={() => setForm({ ...form, promoBanners: form.promoBanners.filter((_, i) => i !== idx) })} className="cursor-pointer text-[#A4161A]">Remove</button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
          <h3 className="font-serif text-xl font-semibold text-[#231916]">Section Order &amp; Visibility</h3>
          <p className="mb-3 text-xs text-[#6B574C]">Reorder homepage blocks or toggle visibility without touching code.</p>
          <ul className="divide-y divide-[#F0E5D5]">
            {form.sectionOrder.map((key, idx) => {
              const hidden = (form.hiddenSections ?? []).includes(key);
              return (
                <li key={key} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <label className="flex items-center gap-2 font-medium cursor-pointer">
                    <input type="checkbox" checked={!hidden} onChange={() => toggleSection(key)} className="accent-[#7A1215]" />
                    <span className={hidden ? 'line-through text-[#8E7D75]' : 'text-[#231916]'}>{SECTION_LABELS[key] || key}</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveSection(idx, -1)} className="cursor-pointer rounded border border-[#DFCBB2] p-1 hover:bg-[#FAF5EC]"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => moveSection(idx, 1)} className="cursor-pointer rounded border border-[#DFCBB2] p-1 hover:bg-[#FAF5EC]"><ArrowDown className="h-3.5 w-3.5" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ---------- NAVIGATION MENU BUILDER ----------
export function AdminNavigationTab({
  navItems,
  categories,
  onChanged,
  showToast,
}: {
  navItems: NavMenuItem[];
  categories: CatalogCategory[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [items, setItems] = useState<NavMenuItem[]>(navItems);
  const [newLabel, setNewLabel] = useState('');
  const [newTarget, setNewTarget] = useState('products');

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...items];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next.map((it, i) => ({ ...it, position: i + 1 })));
  };

  const addItem = () => {
    if (!newLabel.trim()) return;
    setItems([
      ...items,
      { id: `nav-${Date.now()}`, label: newLabel.trim(), target: newTarget, position: items.length + 1, enabled: true, children: [] },
    ]);
    setNewLabel('');
  };

  const addChild = (idx: number) => {
    const next = [...items];
    const children = [...(next[idx].children ?? []), { id: `ch-${Date.now()}`, label: 'Sub Link', target: categories[0]?.slug || 'products' }];
    next[idx] = { ...next[idx], children };
    setItems(next);
  };

  const saveAll = async () => {
    try {
      await apiFetch('/api/admin/navigation', { method: 'PUT', body: JSON.stringify({ navItems: items }) });
      await onChanged();
      showToast('Navigation menu updated live!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save navigation.');
    }
  };

  const targetOptions = [
    'home', 'about', 'products', 'contact', 'faq', 'account', 'wishlist',
    ...categories.map((c) => c.slug),
  ];
  const uniqueTargets = Array.from(new Set(targetOptions));

  return (
    <div className="rounded-xl border border-[#E8DAC5] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#231916]">Navigation Menu Manager</h2>
          <p className="text-xs text-[#6B574C]">Add, reorder, enable/disable header links and create dropdown menus connected to categories.</p>
        </div>
        <button type="button" onClick={saveAll} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7A1215] px-5 py-2 text-xs font-bold text-white">
          <Save className="h-3.5 w-3.5" /> Save Navigation
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="New menu label..." className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs" />
        <select value={newTarget} onChange={(e) => setNewTarget(e.target.value)} className="rounded border border-[#DFCBB2] bg-[#FFFCF7] px-3 py-2 text-xs">
          {uniqueTargets.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button type="button" onClick={addItem} className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#7A1215] px-4 py-2 text-xs font-semibold text-[#7A1215]">
          <Plus className="h-3.5 w-3.5" /> Add Menu Item
        </button>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.id} className="rounded-lg border border-[#E8DAC5] bg-[#FFFCF7] p-3 text-xs space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input value={item.label} onChange={(e) => { const n = [...items]; n[idx] = { ...item, label: e.target.value }; setItems(n); }} className="w-40 rounded border border-[#DFCBB2] bg-white px-2.5 py-1.5 font-semibold" />
              <select value={item.target} onChange={(e) => { const n = [...items]; n[idx] = { ...item, target: e.target.value }; setItems(n); }} className="rounded border border-[#DFCBB2] bg-white px-2.5 py-1.5">
                {uniqueTargets.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <label className="flex items-center gap-1.5 ml-2 cursor-pointer">
                <input type="checkbox" checked={item.enabled} onChange={(e) => { const n = [...items]; n[idx] = { ...item, enabled: e.target.checked }; setItems(n); }} className="accent-[#7A1215]" /> Enabled
              </label>
              <div className="ml-auto flex items-center gap-1">
                <button type="button" onClick={() => addChild(idx)} className="cursor-pointer rounded border border-[#C9942A] px-2 py-1 text-[11px] font-semibold text-[#7A1215]">+ Dropdown</button>
                <button type="button" onClick={() => move(idx, -1)} className="cursor-pointer rounded border border-[#DFCBB2] p-1"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => move(idx, 1)} className="cursor-pointer rounded border border-[#DFCBB2] p-1"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="cursor-pointer rounded p-1 text-[#A4161A]"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            {(item.children ?? []).length > 0 && (
              <div className="ml-6 space-y-1.5 border-l-2 border-[#E8DAC5] pl-3">
                {item.children!.map((ch, cIdx) => (
                  <div key={ch.id} className="flex items-center gap-2">
                    <input value={ch.label} onChange={(e) => {
                      const n = [...items];
                      const nextCh = [...(n[idx].children ?? [])];
                      nextCh[cIdx] = { ...ch, label: e.target.value };
                      n[idx] = { ...item, children: nextCh };
                      setItems(n);
                    }} className="rounded border border-[#DFCBB2] bg-white px-2 py-1" />
                    <select value={ch.target} onChange={(e) => {
                      const n = [...items];
                      const nextCh = [...(n[idx].children ?? [])];
                      nextCh[cIdx] = { ...ch, target: e.target.value };
                      n[idx] = { ...item, children: nextCh };
                      setItems(n);
                    }} className="rounded border border-[#DFCBB2] bg-white px-2 py-1">
                      {uniqueTargets.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <button type="button" onClick={() => {
                      const n = [...items];
                      n[idx] = { ...item, children: item.children!.filter((_, i) => i !== cIdx) };
                      setItems(n);
                    }} className="cursor-pointer text-[#A4161A]">Remove</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- INVENTORY & STOCK HISTORY ----------
export interface InventoryRow {
  productId: string;
  sku: string;
  name: string;
  category: string;
  variantLabel: string;
  stock: number;
  price: number;
  status: string;
}

export function AdminInventoryTab({
  summary,
  rows,
  stockLogs,
  onChanged,
  showToast,
}: {
  summary: { totalSkus: number; totalUnits: number; lowStock: number; outOfStock: number } | null;
  rows: InventoryRow[];
  stockLogs: StockLogRecord[];
  onChanged: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const visible = rows.filter((r) => {
    if (filter === 'low') return r.status === 'Low Stock';
    if (filter === 'out') return r.status === 'Out of Stock';
    return true;
  });

  const adjustStock = async (r: InventoryRow) => {
    const key = `${r.productId}-${r.variantLabel}`;
    const nextVal = drafts[key] !== undefined ? Number(drafts[key]) : r.stock;
    try {
      await apiFetch('/api/admin/inventory/adjust', {
        method: 'PATCH',
        body: JSON.stringify({ productId: r.productId, variantLabel: r.variantLabel, newStock: nextVal, reason: 'Manual inventory update' }),
      });
      showToast(`Stock updated for ${r.name} (${r.variantLabel})`);
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stock update failed.');
    }
  };

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['Total SKU Variants', summary.totalSkus],
            ['Total Available Units', summary.totalUnits],
            ['Low Stock (≤10)', summary.lowStock],
            ['Out of Stock', summary.outOfStock],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-xl border border-[#E8DAC5] bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7B6559]">{label}</p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-[#231916]">{val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F0E5D5] pb-3">
          <h2 className="font-serif text-xl font-semibold text-[#231916]">SKU Stock Levels</h2>
          <div className="flex gap-1.5">
            {([['all', 'All'], ['low', 'Low Stock'], ['out', 'Out of Stock']] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setFilter(id)} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${filter === id ? 'border-[#7A1215] bg-[#7A1215] text-white' : 'border-[#DFCBB2]'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-white border-b border-[#E8DAC5] text-[#7B6559]">
              <tr>
                <th className="py-2 pr-3">SKU</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Variant</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Update Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E5D5]">
              {visible.map((r) => {
                const key = `${r.productId}-${r.variantLabel}`;
                return (
                  <tr key={key}>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#7B6559]">{r.sku}</td>
                    <td className="py-2 pr-3 font-medium text-[#231916]">{r.name}</td>
                    <td className="py-2 pr-3">{r.variantLabel}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatINR(r.price)}</td>
                    <td className="py-2 pr-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${r.status === 'Out of Stock' ? 'bg-[#FBF1F1] text-[#A4161A]' : r.status === 'Low Stock' ? 'bg-[#FEF6E6] text-[#AD6A00]' : 'bg-emerald-50 text-emerald-800'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <input type="number" min={0} value={drafts[key] ?? String(r.stock)} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })} className="w-16 rounded border border-[#DFCBB2] px-2 py-1 text-xs tabular-nums" />
                        <button type="button" onClick={() => adjustStock(r)} className="cursor-pointer rounded bg-[#7A1215] px-2.5 py-1 text-[11px] font-semibold text-white">Save</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[#E8DAC5] bg-white p-5">
        <h3 className="font-serif text-lg font-semibold text-[#231916]">Recent Stock History</h3>
        {stockLogs.length === 0 ? (
          <p className="mt-3 text-xs text-[#6B574C]">Stock adjustments, deductions, and cancellations will be logged here automatically.</p>
        ) : (
          <div className="mt-3 overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E8DAC5] text-[#7B6559]">
                <tr><th className="py-1.5 pr-3">Time</th><th className="py-1.5 pr-3">SKU</th><th className="py-1.5 pr-3">Item</th><th className="py-1.5 pr-3">Change</th><th className="py-1.5 pr-3">Reason</th><th className="py-1.5">Actor</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F0E5D5]">
                {stockLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-1.5 pr-3 text-[#6B574C]">{new Date(l.createdAt).toLocaleString('en-IN')}</td>
                    <td className="py-1.5 pr-3 font-mono">{l.sku}</td>
                    <td className="py-1.5 pr-3">{l.productName} ({l.variantLabel})</td>
                    <td className={`py-1.5 pr-3 font-semibold tabular-nums ${l.delta < 0 ? 'text-[#A4161A]' : 'text-emerald-800'}`}>
                      {l.delta > 0 ? `+${l.delta}` : l.delta} ({l.previousStock}→{l.newStock})
                    </td>
                    <td className="py-1.5 pr-3">{l.reason}</td>
                    <td className="py-1.5">{l.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
