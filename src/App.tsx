import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { ProductModal } from './components/ProductModal';
import { AuthModal } from './components/AuthModal';
import { BulkOrderModal } from './components/BulkOrderModal';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import CollectionPage from './pages/CollectionPage';
import ContactPage from './pages/ContactPage';
import WishlistPage from './pages/WishlistPage';
import AccountPage from './pages/AccountPage';
import PolicyPage from './pages/PolicyPage';
import AdminPage from './pages/AdminPage';

function StorefrontShell() {
  const { activePage, toast, loading, categories } = useStore();

  const renderPage = () => {
    if (loading) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center bg-[#FFFCF7]">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E8DAC5] border-t-[#7A1215]" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#7A1215]">
              Loading Storefront
            </p>
          </div>
        </div>
      );
    }

    switch (activePage) {
      case 'about':
        return <AboutPage />;
      case 'products':
        return <CollectionPage categorySlug="all" />;
      case 'contact':
        return <ContactPage />;
      case 'wishlist':
        return <WishlistPage />;
      case 'account':
        return <AccountPage />;
      case 'privacy':
        return <PolicyPage kind="privacy" />;
      case 'terms':
        return <PolicyPage kind="terms" />;
      case 'shipping-policy':
        return <PolicyPage kind="shipping-policy" />;
      case 'returns':
        return <PolicyPage kind="returns" />;
      case 'faq':
        return <PolicyPage kind="faq" />;
      case 'admin':
        return <AdminPage />;
      case 'home':
        return <HomePage />;
      default:
        // Dynamic category routing: any active category created in Admin works automatically!
        if (
          ['savories', 'sweets', 'bakery', 'beverages', 'ready-to-eat', 'ghee', 'dry-fruits', 'ready-to-cook', 'gift-hampers'].includes(activePage) ||
          categories.some((c) => c.slug === activePage)
        ) {
          return <CollectionPage categorySlug={activePage} />;
        }
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFCF7] text-[#231916]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />

      <CartDrawer />
      <SearchModal />
      <ProductModal />
      <AuthModal />
      <BulkOrderModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] rounded-lg bg-[#231916] px-5 py-3 text-xs sm:text-sm font-medium text-[#FFF8EC] shadow-xl border border-[#C9942A]/50 whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StorefrontShell />
    </StoreProvider>
  );
}
