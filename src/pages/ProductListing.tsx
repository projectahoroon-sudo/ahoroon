import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Search, ChevronRight, X } from 'lucide-react';
import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { ProductCard } from '../components/ProductCard';
import { storeService } from '../services/storeService';
import { Product, Category } from '../types';
import { cn } from '../lib/utils';
import { categoryShortName, sortCategories, categoryImage } from '../lib/categoryArt';
import { isBuyable, isInStock, packPrice, hasRealPrice, sortForShop, toBn } from '../lib/shop';
import { usePageMeta, SITE_URL } from '../lib/seo';

type SortKey = 'default' | 'price-low' | 'price-high';

export default function ProductListing() {
  const { categoryId = 'all' } = useParams();
  const [params, setParams] = useSearchParams();
  const [all, setAll] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(params.get('q') || '');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [onlyInStock, setOnlyInStock] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([storeService.getProducts(), storeService.getCategories()])
      .then(([p, c]) => { if (alive) { setAll(p || []); setCategories(sortCategories(c || [])); } })
      .catch(e => console.error('Error loading listing:', e))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [categoryId]);

  const norm = (s: string) => (s || '').normalize('NFC');
  const category = categories.find(c => norm(c.id) === norm(categoryId));
  const isAll = categoryId === 'all';

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    let l = all.filter(p => isAll || norm(p.category) === norm(categoryId));
    if (q) l = l.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
    if (onlyInStock) l = l.filter(isInStock);
    l = sortForShop(l);
    const pr = (p: Product) => (hasRealPrice(p) ? packPrice(p) : Number.MAX_SAFE_INTEGER);
    if (sortBy === 'price-low') l = [...l].sort((a, b) => pr(a) - pr(b));
    if (sortBy === 'price-high') l = [...l].sort((a, b) => (hasRealPrice(b) ? packPrice(b) : -1) - (hasRealPrice(a) ? packPrice(a) : -1));
    return l;
  }, [all, categoryId, isAll, query, onlyInStock, sortBy]);

  const buyableCount = list.filter(isBuyable).length;
  const title = isAll ? 'সব পণ্য' : category ? category.name : 'পণ্য';

  usePageMeta({
    title: isAll ? 'সব পণ্য — খাঁটি চাল, মশলা, তেল, মধু ও আরও' : `${title} — আহরোণ`,
    description: isAll
      ? 'আহরোণের সব পণ্য — আদি জাতের চাল, দেশি ডাল ও মশলা, ঘানির তেল, মধু, গুড়, শুটকি ও ঐতিহ্যবাহী খাবার। সারাদেশে ক্যাশ অন ডেলিভারি।'
      : `${title} — কৃষক ও কারিগরের কাছ থেকে সরাসরি সংগ্রহ করা খাঁটি পণ্য। সারাদেশে ক্যাশ অন ডেলিভারি।`,
    path: `/category/${isAll ? 'all' : categoryId}`,
    image: category ? categoryImage(category) : undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'হোম', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: title, item: `${SITE_URL}/category/${encodeURIComponent(categoryId)}` },
      ],
    },
  });

  const setQ = (v: string) => {
    setQuery(v);
    const next = new URLSearchParams(params);
    if (v) next.set('q', v); else next.delete('q');
    setParams(next, { replace: true });
  };

  return (
    <div className="pb-24">
      <div className="paper-grain border-b border-sand">
        <div className="container-site py-7 md:py-10">
          <nav aria-label="ব্রেডক্রাম্ব" className="flex items-center gap-1.5 text-[13px] text-slate-500">
            <Link to="/" className="hover:text-primary">হোম</Link>
            <ChevronRight size={14} />
            <span className="text-accent-deep">{isAll ? 'সব পণ্য' : category ? categoryShortName(category) : '…'}</span>
          </nav>
          <h1 className="mt-2 font-heritage text-[28px] font-semibold leading-snug text-accent-deep md:text-[40px]">{title}</h1>
          {!loading && (
            <p className="mt-1.5 text-[15px] text-slate-600">
              {toBn(list.length)}টি পণ্য{buyableCount > 0 && <> · এখন অর্ডার করা যাবে {toBn(buyableCount)}টি</>}
            </p>
          )}

          {/* Category chips */}
          <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <Chip to="/category/all" active={isAll}>সব</Chip>
            {categories.map(c => <Chip key={c.id} to={`/category/${c.id}`} active={norm(c.id) === norm(categoryId)}>{categoryShortName(c)}</Chip>)}
          </div>
        </div>
      </div>

      <div className="container-site sticky top-[61px] z-30 -mt-px border-b border-sand bg-surface/95 py-3 backdrop-blur md:top-[121px]">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <label className="relative min-w-0 flex-1 basis-full sm:basis-auto">
            <span className="sr-only">এই তালিকায় খুঁজুন</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={e => setQ(e.target.value)} placeholder="এই তালিকায় খুঁজুন…"
              className="h-11 w-full rounded-full bg-white pl-11 pr-10 text-[15px] ring-1 ring-sand outline-none transition focus:ring-2 focus:ring-primary/40" />
            {query && <button onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-accent-deep" aria-label="খোঁজা মুছুন"><X size={16} /></button>}
          </label>
          <button onClick={() => setOnlyInStock(v => !v)} aria-pressed={onlyInStock}
            className={cn('h-11 rounded-full px-4 text-sm font-medium ring-1 transition', onlyInStock ? 'bg-primary text-white ring-primary' : 'bg-white text-accent-deep ring-sand hover:ring-primary/40')}>
            শুধু স্টকে থাকা
          </button>
          <label className="relative">
            <span className="sr-only">সাজানো</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)}
              className="h-11 cursor-pointer appearance-none rounded-full bg-white pl-4 pr-9 text-sm font-medium text-accent-deep ring-1 ring-sand outline-none focus:ring-2 focus:ring-primary/40">
              <option value="default">সাজানো: প্রাসঙ্গিক</option>
              <option value="price-low">দাম: কম থেকে বেশি</option>
              <option value="price-high">দাম: বেশি থেকে কম</option>
            </select>
            <ChevronRight size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-slate-400" />
          </label>
        </div>
      </div>

      <div className="container-site pt-6">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-[1.25rem] bg-white ring-1 ring-sand">
                <div className="aspect-square rounded-t-[1.25rem] bg-sand" />
                <div className="space-y-2 p-4"><div className="h-4 w-3/4 rounded bg-sand" /><div className="h-5 w-1/3 rounded bg-sand" /></div>
              </div>
            ))}
          </div>
        ) : list.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {list.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="font-heritage text-2xl font-semibold text-accent-deep">কোনো পণ্য পাওয়া যায়নি</p>
            <p className="mt-2 text-slate-600">অন্য শব্দে খুঁজে দেখুন, অথবা সব পণ্য দেখুন।</p>
            <div className="mt-5 flex justify-center gap-3">
              {(query || onlyInStock) && <button onClick={() => { setQ(''); setOnlyInStock(false); }} className="h-11 rounded-full bg-white px-5 text-sm font-semibold ring-1 ring-sand">ফিল্টার মুছুন</button>}
              <Link to="/category/all" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white">সব পণ্য</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Chip({ to, active, children }: { to: string; active: boolean; children: ReactNode; key?: string }) {
  return (
    <Link to={to} className={cn('shrink-0 rounded-full px-4 py-2 text-[14px] font-medium ring-1 transition', active ? 'bg-primary text-white ring-primary' : 'bg-white text-accent-deep ring-sand hover:ring-primary/40')}>
      {children}
    </Link>
  );
}
