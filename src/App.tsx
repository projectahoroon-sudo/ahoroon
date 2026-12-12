import { ReactNode, useState, lazy, Suspense, ComponentType, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CartProvider } from './hooks/useCart';
import { LoyaltyProvider } from './context/LoyaltyContext';
import { TopNav, BottomNav } from './components/Navigation';
import { ScrollToTop } from './components/ScrollToTop';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
const Home = lazy(() => import('./pages/Home'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Categories = lazy(() => import('./pages/Categories'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Profile = lazy(() => import('./pages/Profile'));
const ProductListing = lazy(() => import('./pages/ProductListing'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderTracking = lazy(() => import('./pages/OrderTracking'));
const Admin = lazy(() => import('./pages/Admin'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'));
const DeliveryPolicy = lazy(() => import('./pages/DeliveryPolicy'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
import { motion, AnimatePresence } from 'motion/react';

import DampottoLanding from './pages/landing/DampottoLanding';
import { initMetaPixel, trackPixel } from './lib/metaPixel';
import { initAnalytics, trackPageView } from './lib/analytics';

// Campaign landing pages: no preloader, no site header/footer, fastest possible first paint.
const LANDING_PAGES: Record<string, ComponentType> = {
  '/dampotto': DampottoLanding,
};

function AppContent() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');
  const firstView = useRef(true);

  // Meta Pixel: first PageView comes from init; later route changes send their own PageView.
  useEffect(() => {
    if (isAdminPath) return;
    // Let the page set its <title> first, then record the view.
    const t = window.setTimeout(() => trackPageView(location.pathname + location.search), 300);
    if (firstView.current) { firstView.current = false; initMetaPixel(); initAnalytics(); return () => window.clearTimeout(t); }
    trackPixel('PageView');
    return () => window.clearTimeout(t);
  }, [location.pathname, isAdminPath]);

  return (
    <div className="min-h-screen bg-surface pb-16 md:pb-0 font-sans selection:bg-primary selection:text-white flex flex-col">
      {!isAdminPath && <TopNav />}
      <main className="flex-1 flex flex-col">
        <Suspense fallback={<PageFallback />}>
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
            <Route path="/product/:id" element={<PageWrapper><ProductDetail /></PageWrapper>} />
            <Route path="/category/:categoryId" element={<PageWrapper><ProductListing /></PageWrapper>} />
            <Route path="/cart" element={<PageWrapper><Cart /></PageWrapper>} />
            <Route path="/checkout" element={<PageWrapper><Checkout /></PageWrapper>} />
            <Route path="/order-tracking/:orderId" element={<PageWrapper><OrderTracking /></PageWrapper>} />
            <Route path="/categories" element={<PageWrapper><Categories /></PageWrapper>} />
            <Route path="/profile" element={<PageWrapper><Profile /></PageWrapper>} />
            <Route path="/wishlist" element={<PageWrapper><Wishlist /></PageWrapper>} />
            <Route path="/admin" element={<PageWrapper><Admin /></PageWrapper>} />
            <Route path="/products" element={<Navigate to="/category/all" replace />} />
            <Route path="/about" element={<PageWrapper><About /></PageWrapper>} />
            <Route path="/contact" element={<PageWrapper><Contact /></PageWrapper>} />
            <Route path="/privacy-policy" element={<PageWrapper><PrivacyPolicy /></PageWrapper>} />
            <Route path="/refund-policy" element={<PageWrapper><RefundPolicy /></PageWrapper>} />
            <Route path="/delivery-policy" element={<PageWrapper><DeliveryPolicy /></PageWrapper>} />
            <Route path="/login" element={<Navigate to="/admin" replace />} />
            <Route path="*" element={<PageWrapper><Home /></PageWrapper>} />
          </Routes>
        </AnimatePresence>
        </Suspense>
      </main>
      {!isAdminPath && (
        <>
          <Footer />
          {!/^\/(product\/|cart|checkout)/.test(location.pathname) && (
            <div className={/^\/(category|wishlist)/.test(location.pathname) ? 'hidden md:block' : ''}><WhatsAppButton /></div>
          )}
          <BottomNav />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Shell />
    </Router>
  );
}

function Shell() {
  const location = useLocation();
  const Landing = LANDING_PAGES[location.pathname.replace(/\/+$/, '').toLowerCase()];
  if (Landing) return <Landing />;

  return (
    <>
      <ScrollToTop />
      <CartProvider>
        <LoyaltyProvider>
          <AppContent />
        </LoyaltyProvider>
      </CartProvider>
    </>
  );
}


function PageFallback() {
  return (
    <div className="flex-1 min-h-[60vh] flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function PageWrapper({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ 
        duration: 0.4, 
        ease: [0.22, 1, 0.36, 1] // Custom ease for organic feel
      }}
    >
      {children}
    </motion.div>
  );
}


