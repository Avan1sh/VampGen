import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { Toaster } from '@/components/ui/sonner';
import Navbar from '@/components/Navbar';
import CustomCursor from '@/components/CustomCursor';
import FilmGrainOverlay from '@/components/FilmGrainOverlay';
import ScrollProgress from '@/components/ScrollProgress';
import { Rain } from '@/components/ui/rain';
import Footer from '@/components/Footer';
import SupportChat from '@/components/support/SupportChat';
// The landing route stays eager so the first paint never shows a fallback.
import HomePage from '@/pages/HomePage';

// Secondary routes are split into their own chunks and fetched on navigation,
// keeping the initial download to the homepage's code only.
const ShopPage = lazy(() => import('@/pages/ShopPage'));
const WorldPage = lazy(() => import('@/pages/WorldPage'));
const ProductDetailPage = lazy(() => import('@/pages/ProductDetailPage'));
const CartPage = lazy(() => import('@/pages/CartPage'));
const AuthPage = lazy(() => import('@/pages/AuthPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('@/pages/OrderConfirmationPage'));
const WishlistPage = lazy(() => import('@/pages/WishlistPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

/** Shown only while a route chunk is in flight — deliberately quiet. */
function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <span className="sr-only">Loading</span>
      <div className="w-8 h-8 rounded-full border border-blood/30 border-t-blood animate-spin" />
    </div>
  );
}

export default function App() {
  useSmoothScroll();

  return (
    <div className="min-h-screen">
      {/* Backdrop for every page, over the body's black. Page sections must stay
          transparent for it to show; hero photos sit behind it at -z-20. Don't
          add `isolate` or a z-index to this wrapper: dialogs are portalled to
          the body and would then cover the custom cursor. */}
      <Rain
        className="fixed inset-0 -z-10"
        angle={0}
        color="#f50000"
        density={0.2}
        depth={1}
        gust={0.34}
        intensity={0.3}
        length={0.8}
        lineWidth={1.4}
        mist={0}
        opacity={0.5}
        speed={0.2}
        splashes={2}
      />
      <CustomCursor />
      <FilmGrainOverlay />
      <ScrollProgress />
      <Navbar />

      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/world/:slug" element={<WorldPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/:id" element={<OrderConfirmationPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      <Footer />
      <SupportChat />
      <Toaster position="bottom-right" />
    </div>
  );
}
