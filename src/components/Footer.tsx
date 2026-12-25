import { useStore } from '../context/StoreContext';

export function Footer() {
  const { activePage, categories, navigate, settings, setIsBulkModalOpen } = useStore();

  // Keep admin workspace clean
  if (activePage === 'admin') return null;

  const linkClass =
    'text-sm text-[#F1E8D8]/85 hover:text-[#DDA93C] transition-colors cursor-pointer text-left';

  return (
    <footer className="bg-[#4A0A0C] text-[#FFF8EC]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#FFF8EC]/12">
          <div>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight text-[#FFF8EC] cursor-pointer"
            >
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.brandName} className="h-8 w-auto object-contain" />
              ) : null}
              <span>{settings.brandName}</span>
            </button>
            <p className="mt-4 text-sm leading-relaxed text-[#F1E8D8]/80 max-w-xs">
              Bringing traditional Indian taste, handcrafted savories, sweets, bakery, dairy, dry fruits, and luxury hampers to family tables since 1937.
            </p>
            <p className="mt-4 text-xs text-[#DDA93C]">{settings.footerNote}</p>
            {settings.socialLinks && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#F1DEAF]">
                {settings.socialLinks.instagram && (
                  <a href={settings.socialLinks.instagram} target="_blank" rel="noreferrer" className="hover:text-[#DDA93C]">Instagram</a>
                )}
                {settings.socialLinks.facebook && (
                  <a href={settings.socialLinks.facebook} target="_blank" rel="noreferrer" className="hover:text-[#DDA93C]">Facebook</a>
                )}
                {settings.socialLinks.youtube && (
                  <a href={settings.socialLinks.youtube} target="_blank" rel="noreferrer" className="hover:text-[#DDA93C]">YouTube</a>
                )}
                {settings.socialLinks.twitter && (
                  <a href={settings.socialLinks.twitter} target="_blank" rel="noreferrer" className="hover:text-[#DDA93C]">X</a>
                )}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F1DEAF] mb-4">
              Collections
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button type="button" onClick={() => navigate(cat.slug)} className={linkClass}>
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F1DEAF] mb-4">
              Help &amp; Policies
            </h3>
            <ul className="space-y-2">
              <li><button type="button" onClick={() => navigate('about')} className={linkClass}>About Us &amp; Heritage</button></li>
              <li><button type="button" onClick={() => navigate('account')} className={linkClass}>My Account &amp; Track Order</button></li>
              <li><button type="button" onClick={() => navigate('faq')} className={linkClass}>FAQs</button></li>
              <li><button type="button" onClick={() => navigate('shipping-policy')} className={linkClass}>Shipping Policy</button></li>
              <li><button type="button" onClick={() => navigate('returns')} className={linkClass}>Return &amp; Refund Policy</button></li>
              <li><button type="button" onClick={() => navigate('privacy')} className={linkClass}>Privacy Policy</button></li>
              <li><button type="button" onClick={() => navigate('terms')} className={linkClass}>Terms &amp; Conditions</button></li>
              <li><button type="button" onClick={() => navigate('admin')} className="text-sm font-semibold text-[#DDA93C] hover:underline cursor-pointer">Admin Panel</button></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#F1DEAF] mb-4">
              Consumer Care
            </h3>
            <div className="space-y-2 text-sm text-[#F1E8D8]/80 leading-relaxed">
              <p>{settings.contactAddress}</p>
              <p className="pt-1">Email: {settings.contactEmail}</p>
              <p>Helpline: {settings.contactPhone}</p>
              <p>{settings.supportHours}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="mt-5 inline-flex items-center border border-[#DDA93C]/60 px-4 py-2 text-xs font-semibold text-[#F1DEAF] rounded hover:bg-[#DDA93C] hover:text-[#4A0A0C] transition-colors cursor-pointer"
            >
              Bulk &amp; Corporate Gifting
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F1E8D8]/65">
          <p>© {new Date().getFullYear()} {settings.brandName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" className="hover:text-[#DDA93C]">Sitemap</a>
            <span aria-hidden="true">·</span>
            <span>Sealed Freshness</span>
            <span aria-hidden="true">·</span>
            <span>100% Vegetarian</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
