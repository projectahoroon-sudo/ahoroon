import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingBag, Search, Settings, Menu, X, Home, LayoutGrid, Heart, ChevronDown, Phone, Truck, ArrowRight, Store,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { cn } from '../lib/utils';
import { useState, useEffect, useRef } from 'react';
import { SearchOverlay } from './SearchOverlay';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { adminService } from '../services/adminService';
import { storeService } from '../services/storeService';
import { Category } from '../types';
import { categoryImage, categoryShortName, sortCategories } from '../lib/categoryArt';
import { CategoryIcon } from './CategoryIcon';
import { SHOP, toBn } from '../lib/shop';

export const LOGO_SRC = '/brand/logo.webp';

/** Other components (bottom bar) open the search overlay through this event. */
export const openSearch = () => window.dispatchEvent(new Event('ahoroon:open-search'));

const MENU = [
  { to: '/', label: 'হোম', end: true },
  { to: '/category/all', label: 'সব পণ্য' },
];
const MENU_AFTER = [
  { to: '/about', label: 'আমাদের গল্প' },
  { to: '/contact', label: 'যোগাযোগ' },
];

function useCategories() {
  const [cats, setCats] = useState<Category[]>([]);
  useEffect(() => {
    storeService.getCatalog().then(c => {
      const used = new Set(c.products.map(p => (p.category || '').normalize('NFC')));
      setCats(sortCategories(c.categories.filter(x => used.has(x.id.normalize('NFC')))));
    }).catch(() => {});
  }, []);
  return cats;
}

function CategoryThumb({ cat, size = 'md' }: { cat: Category; size?: 'sm' | 'md' }) {
  const img = categoryImage(cat);
  const box = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sand text-primary ring-1 ring-black/5', box)}>
      {img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" /> : <CategoryIcon name={cat.icon || 'Tag'} size={size === 'sm' ? 16 : 20} />}
    </span>
  );
}

const AnnouncementBar = () => (
  <div className="bg-primary-deep text-[13px] text-white/90">
    <div className="container-site flex h-9 items-center justify-center gap-6 md:justify-between">
      <p className="flex items-center gap-2 truncate">
        <Truck size={15} className="shrink-0 text-honey" />
        <span className="truncate">সারাদেশে ক্যাশ অন ডেলিভারি<span className="hidden sm:inline"> · ডেলিভারি ঢাকায় ৳৮০, বাইরে ৳১৩০ (প্রথম কেজি)</span></span>
      </p>
      <a href={`tel:${SHOP.phoneIntl}`} className="hidden items-center gap-2 font-medium text-white hover:text-honey md:flex">
        <Phone size={14} className="text-honey" />
        অর্ডার ও তথ্য: {toBn(SHOP.phone)}
      </a>
    </div>
  </div>
);

export const TopNav = () => {
  const { cartCount } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mega, setMega] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const categories = useCategories();
  const location = useLocation();
  const megaTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      setIsAdmin(user ? await adminService.isAdmin().catch(() => false) : false);
    });
    const onOpen = () => setIsSearchOpen(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('ahoroon:open-search', onOpen);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      unsub();
      window.removeEventListener('ahoroon:open-search', onOpen);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Close menus on navigation and on Escape.
  useEffect(() => { setDrawer(false); setMega(false); }, [location.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setMega(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  const openMega = () => { window.clearTimeout(megaTimer.current); setMega(true); };
  const closeMega = () => { megaTimer.current = window.setTimeout(() => setMega(false), 140); };
  const isCategoryPath = location.pathname.startsWith('/category/') && location.pathname !== '/category/all' || location.pathname === '/categories';

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cn('relative py-3 text-[15px] font-medium transition-colors after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:origin-left after:rounded-full after:bg-honey after:transition-transform',
      isActive ? 'text-primary after:scale-x-100' : 'text-accent-deep/80 hover:text-primary after:scale-x-0 hover:after:scale-x-100');

  return (
    <>
      <AnnouncementBar />
      <header className={cn('sticky top-0 z-50 border-b bg-surface/95 backdrop-blur-md transition-shadow', scrolled ? 'border-sand shadow-[0_6px_24px_-16px_rgba(7,63,34,0.35)]' : 'border-transparent')}>
        <div className="container-site flex items-center gap-3 py-2.5 md:gap-6 md:py-3">
          <button
            onClick={() => setDrawer(true)}
            className="-ml-1 flex h-10 w-10 items-center justify-center rounded-full text-accent-deep hover:bg-sand md:hidden"
            aria-label="মেনু খুলুন"
          >
            <Menu size={22} />
          </button>

          <Link to="/" className="shrink-0" aria-label="আহরোণ — হোম">
            <img src={LOGO_SRC} alt="আহরোণ" width={160} height={54} className="h-9 w-auto md:h-12" />
          </Link>

          {/* Desktop search field (opens the full search) */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="mx-auto hidden h-11 w-full max-w-xl items-center gap-3 rounded-full bg-white px-5 text-left text-[15px] text-slate-500 ring-1 ring-sand transition hover:ring-primary/30 md:flex"
            aria-label="পণ্য খুঁজুন"
          >
            <Search size={18} className="text-primary" />
            <span className="truncate">চাল, মধু, ঘানির তেল, মশলা খুঁজুন…</span>
          </button>

          <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
            {isAdmin && (
              <Link to="/admin" className="hidden items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary/15 sm:flex">
                <Settings size={16} /> অ্যাডমিন
              </Link>
            )}
            <button onClick={() => setIsSearchOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full text-accent-deep hover:bg-sand md:hidden" aria-label="পণ্য খুঁজুন">
              <Search size={20} />
            </button>
            <Link to="/wishlist" className="hidden h-11 w-11 items-center justify-center rounded-full text-accent-deep hover:bg-sand md:flex" aria-label="পছন্দের তালিকা">
              <Heart size={20} />
            </Link>
            <Link to="/cart" className="relative flex h-10 items-center gap-1 rounded-full text-accent-deep hover:bg-sand md:h-11 md:bg-primary md:pl-2 md:pr-4 md:text-white md:hover:bg-primary-deep" aria-label="শপিং ব্যাগ">
              <span className="flex h-10 w-10 items-center justify-center"><ShoppingBag size={20} /></span>
              <span className="hidden text-sm font-semibold md:inline">ব্যাগ</span>
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-honey px-1 text-[11px] font-bold text-accent-deep ring-2 ring-surface md:static md:ml-1.5 md:ring-0">
                  {toBn(cartCount)}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Desktop menu row */}
        <nav className="hidden border-t border-sand/70 md:block" aria-label="প্রধান মেনু">
          <div className="container-site relative flex items-center gap-8">
            {MENU.map(m => <NavLink key={m.to} to={m.to} end={m.end} className={linkCls}>{m.label}</NavLink>)}

            <div onMouseEnter={openMega} onMouseLeave={closeMega}>
              <button
                onClick={() => setMega(v => !v)}
                aria-expanded={mega}
                aria-haspopup="true"
                className={cn('flex items-center gap-1 py-3 text-[15px] font-medium transition-colors', isCategoryPath || mega ? 'text-primary' : 'text-accent-deep/80 hover:text-primary')}
              >
                ক্যাটাগরি <ChevronDown size={16} className={cn('transition-transform', mega && 'rotate-180')} />
              </button>

              <AnimatePresence>
                {mega && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="absolute inset-x-4 top-full z-50 md:inset-x-8"
                  >
                    <div className="mt-px grid grid-cols-[1fr_280px] gap-6 rounded-b-3xl bg-white p-6 shadow-[0_30px_60px_-30px_rgba(7,63,34,0.45)] ring-1 ring-sand">
                      <div>
                        <div className="mb-4 flex items-center justify-between">
                          <p className="font-display text-lg font-semibold text-accent-deep">কী খুঁজছেন?</p>
                          <Link to="/categories" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">সব ক্যাটাগরি <ArrowRight size={15} /></Link>
                        </div>
                        <div className="grid grid-cols-3 gap-1 lg:grid-cols-4">
                          {categories.map(cat => (
                            <Link key={cat.id} to={`/category/${cat.id}`} className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-surface">
                              <CategoryThumb cat={cat} />
                              <span className="text-[14px] font-medium leading-snug text-accent-deep group-hover:text-primary">{categoryShortName(cat)}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                      <Link to="/dampotto" className="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-2xl bg-primary-deep p-5 text-white">
                        <img src="/lp/dampotto/jar-1-480.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105" />
                        <span className="absolute inset-0 bg-gradient-to-t from-primary-deep via-primary-deep/50 to-transparent" />
                        <span className="relative mb-2 w-fit rounded-full bg-honey px-2.5 py-0.5 text-xs font-semibold text-accent-deep">নতুন</span>
                        <span className="relative font-heritage text-xl font-semibold">দাম্পত্য আচার</span>
                        <span className="relative mt-1 text-sm text-white/85">ঐতিহ্যবাহী ভেষজে তৈরি · ২৫০ গ্রাম ৳১,১০০</span>
                        <span className="relative mt-3 flex items-center gap-1 text-sm font-semibold text-honey">বিস্তারিত দেখুন <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink to="/dampotto" className={linkCls}>
              <span className="flex items-center gap-1.5">দাম্পত্য আচার <span className="rounded-full bg-honey/25 px-1.5 text-[11px] font-semibold text-secondary">নতুন</span></span>
            </NavLink>
            {MENU_AFTER.map(m => <NavLink key={m.to} to={m.to} className={linkCls}>{m.label}</NavLink>)}

            <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer" className="ml-auto flex items-center gap-2 py-3 text-sm font-medium text-primary hover:underline">
              WhatsApp-এ অর্ডার
            </a>
          </div>
        </nav>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} className="fixed inset-0 z-[70] bg-accent-deep/40 backdrop-blur-[2px] md:hidden" />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-[80] flex w-[86%] max-w-sm flex-col bg-surface shadow-2xl md:hidden"
              aria-label="মেনু"
            >
              <div className="flex items-center justify-between border-b border-sand px-5 py-4">
                <img src={LOGO_SRC} alt="আহরোণ" className="h-9 w-auto" />
                <button onClick={() => setDrawer(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sand" aria-label="মেনু বন্ধ করুন"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                {[...MENU, { to: '/dampotto', label: 'দাম্পত্য আচার' }, ...MENU_AFTER].map(m => (
                  <NavLink key={m.to} to={m.to} end={'end' in m ? m.end : false} className={({ isActive }) => cn('flex items-center justify-between rounded-2xl px-4 py-3 text-[16px] font-medium', isActive ? 'bg-primary text-white' : 'text-accent-deep hover:bg-sand')}>
                    {m.label}
                    {m.to === '/dampotto' && <span className="rounded-full bg-honey px-2 py-0.5 text-[11px] font-semibold text-accent-deep">নতুন</span>}
                  </NavLink>
                ))}
                <p className="mb-2 mt-5 px-4 text-sm font-semibold text-slate-500">ক্যাটাগরি</p>
                <div className="space-y-0.5">
                  {categories.map(cat => (
                    <Link key={cat.id} to={`/category/${cat.id}`} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-[15px] text-accent-deep hover:bg-sand">
                      <CategoryThumb cat={cat} size="sm" />
                      {categoryShortName(cat)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="space-y-2 border-t border-sand p-4">
                {isAdmin && <Link to="/admin" className="flex items-center justify-center gap-2 rounded-2xl bg-primary/10 py-3 text-sm font-semibold text-primary"><Settings size={16} /> অ্যাডমিন প্যানেল</Link>}
                <a href={`tel:${SHOP.phoneIntl}`} className="flex items-center justify-center gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-white"><Phone size={16} /> কল করুন: {toBn(SHOP.phone)}</a>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
};

export const BottomNav = () => {
  const location = useLocation();
  const { cartCount } = useCart();
  const p = location.pathname;
  return (
    <nav className="thumb-safe-bottom fixed inset-x-0 bottom-0 z-[60] border-t border-sand bg-surface/95 backdrop-blur-xl md:hidden" aria-label="নিচের মেনু">
      <div className="grid grid-cols-5">
        <BottomItem to="/" label="হোম" icon={Home} active={p === '/'} />
        <BottomItem to="/categories" label="ক্যাটাগরি" icon={LayoutGrid} active={p === '/categories'} />
        <button onClick={openSearch} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-slate-500">
          <Search size={21} strokeWidth={1.8} />খুঁজুন
        </button>
        <BottomItem to="/category/all" label="সব পণ্য" icon={Store} active={p.startsWith('/category/')} />
        <Link to="/cart" className={cn('relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', p === '/cart' ? 'text-primary' : 'text-slate-500')}>
          <ShoppingBag size={21} strokeWidth={p === '/cart' ? 2.3 : 1.8} />ব্যাগ
          {cartCount > 0 && <span className="absolute left-1/2 top-1 ml-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-honey px-1 text-[10px] font-bold text-accent-deep">{toBn(cartCount)}</span>}
        </Link>
      </div>
    </nav>
  );
};

function BottomItem({ to, label, icon: Icon, active }: { to: string; label: string; icon: any; active: boolean }) {
  return (
    <Link to={to} className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', active ? 'text-primary' : 'text-slate-500')}>
      <Icon size={21} strokeWidth={active ? 2.3 : 1.8} />
      {label}
    </Link>
  );
}
