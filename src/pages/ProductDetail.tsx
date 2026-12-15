import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ShoppingBag, Truck, HandCoins, Minus, Plus, MapPin, CalendarDays, FileCheck2, Phone, Check } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useState, useEffect, useMemo } from 'react';
import { cn } from '../lib/utils';
import { storeService } from '../services/storeService';
import { Product, Category } from '../types';
import { WishlistButton } from '../components/WishlistButton';
import { ProductCard } from '../components/ProductCard';
import { RichText } from '../components/RichText';
import { safeSetItem, safeGetItem } from '../lib/safeStorage';
import { categoryShortName } from '../lib/categoryArt';
import { isBuyable, isInStock, hasRealPrice, packPrice, packSize, packStep, unitLabel, formatTaka, toBn, SHOP, sortForShop } from '../lib/shop';
import { usePageMeta, SITE_URL } from '../lib/seo';
import { trackPixel } from '../lib/metaPixel';

const UNIT_BN: Record<string, string> = { kg: 'কেজি', gm: 'কেজি', g: 'কেজি', l: 'লিটার', ltr: 'লিটার', pcs: 'পিস', pc: 'পিস' };

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [packs, setPacks] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    try {
      const history = JSON.parse(safeGetItem('viewed_products') || '[]');
      if (!history.includes(id)) safeSetItem('viewed_products', JSON.stringify([id, ...history].slice(0, 10)));
    } catch { /* ignore */ }
  }, [id]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setActiveImage(0);
    setPacks(1);
    (async () => {
      if (!id) return;
      try {
        const [all, c] = await Promise.all([storeService.getProducts(), storeService.getCategories()]);
        let p = all.find(x => x.id === id) || null;
        if (!p) p = await storeService.getProduct(id);
        if (!alive) return;
        setProduct(p);
        setCategories(c || []);
        if (p) setRelated(sortForShop(all.filter(x => x.id !== p!.id && (x.category || '').normalize('NFC') === (p!.category || '').normalize('NFC'))).slice(0, 4));
      } catch (e) {
        console.error('Error loading product details:', e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  const category = useMemo(() => categories.find(c => c.id.normalize('NFC') === (product?.category || '').normalize('NFC')), [categories, product]);
  const buyable = product ? isBuyable(product) : false;
  const pack = product ? packSize(product) : 1;
  const step = product ? packStep(product) : 1;
  const quantity = +(pack + (packs - 1) * step).toFixed(3);
  const total = product ? Math.round(Number(product.price) * quantity) : 0;
  const unitBn = product ? (UNIT_BN[(product.unit || '').toLowerCase()] || product.unit || '') : '';

  useEffect(() => {
    if (product && hasRealPrice(product)) {
      trackPixel('ViewContent', { content_ids: [product.id], content_name: product.name, content_type: 'product', value: packPrice(product), currency: 'BDT' });
    }
  }, [product?.id]);

  usePageMeta(product ? {
    title: product.name,
    description: (product.description || `${product.name} — আহরোণ থেকে কিনুন। সারাদেশে ক্যাশ অন ডেলিভারি।`).replace(/[*#]/g, '').slice(0, 160),
    path: `/product/${product.id}`,
    image: product.image,
    type: 'product',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || undefined,
      image: product.image && !product.image.startsWith('data:') ? [product.image.startsWith('http') ? product.image : `${SITE_URL}${product.image}`] : undefined,
      brand: { '@type': 'Brand', name: 'আহরোণ' },
      category: category?.name,
      ...(hasRealPrice(product) ? {
        offers: {
          '@type': 'Offer',
          url: `${SITE_URL}/product/${product.id}`,
          priceCurrency: 'BDT',
          price: packPrice(product),
          availability: isInStock(product) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: 'আহরোণ (Ahoroon)' },
        },
      } : {}),
    },
  } : null);

  const check = (): boolean => {
    if (!product) return false;
    if (!isInStock(product)) { setNotice('দুঃখিত, পণ্যটি এখন স্টকে নেই।'); return false; }
    if (!hasRealPrice(product)) { setNotice('এই পণ্যের দাম জানতে আমাদের ফোন বা WhatsApp করুন।'); return false; }
    if (product.stock !== undefined && quantity > Number(product.stock)) { setNotice(`দুঃখিত, স্টকে আছে ${toBn(product.stock)} ${unitBn}`); return false; }
    setNotice(null);
    return true;
  };

  const add = () => {
    if (!check() || !product) return;
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };
  const buyNow = () => {
    if (!check() || !product) return;
    addToCart(product, quantity);
    navigate('/checkout');
  };

  if (loading && !product) {
    return (
      <div className="container-site grid gap-10 py-8 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-[2rem] bg-sand" />
        <div className="space-y-4 pt-4"><div className="h-5 w-1/3 rounded bg-sand" /><div className="h-10 w-3/4 rounded bg-sand" /><div className="h-8 w-1/4 rounded bg-sand" /><div className="h-24 rounded bg-sand" /></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container-site py-24 text-center">
        <h1 className="font-heritage text-3xl font-semibold text-accent-deep">পণ্যটি খুঁজে পাওয়া যায়নি</h1>
        <p className="mt-3 text-slate-600">লিংকটি পুরোনো হতে পারে। আমাদের অন্য পণ্যগুলো দেখুন।</p>
        <Link to="/category/all" className="mt-6 inline-flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-white">সব পণ্য দেখুন</Link>
      </div>
    );
  }

  const allImages = [product.image, ...(product.images || [])].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  const facts = [
    product.origin?.trim() && { icon: MapPin, label: 'উৎস', value: product.origin },
    product.harvestDate?.trim() && { icon: CalendarDays, label: 'সংগ্রহের সময়', value: product.harvestDate },
    product.labTestUrl?.trim() && product.labTestUrl !== '#' && { icon: FileCheck2, label: 'ল্যাব রিপোর্ট', value: 'রিপোর্ট দেখুন', href: product.labTestUrl },
  ].filter(Boolean) as { icon: any; label: string; value: string; href?: string }[];

  return (
    <div className="pb-36 md:pb-20">
      {/* Breadcrumb */}
      <nav aria-label="ব্রেডক্রাম্ব" className="container-site flex items-center gap-1.5 overflow-hidden whitespace-nowrap py-4 text-[13px] text-slate-500">
        <Link to="/" className="hover:text-primary">হোম</Link>
        <ChevronRight size={14} className="shrink-0" />
        {category ? <Link to={`/category/${category.id}`} className="truncate hover:text-primary">{categoryShortName(category)}</Link> : <Link to="/category/all" className="hover:text-primary">সব পণ্য</Link>}
        <ChevronRight size={14} className="shrink-0" />
        <span className="truncate text-accent-deep">{product.name}</span>
      </nav>

      <div className="container-site grid gap-8 lg:grid-cols-2 lg:gap-14">
        {/* Gallery */}
        <div className="lg:sticky lg:top-36 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-sand ring-1 ring-sand">
            <AnimatePresence mode="wait">
              <motion.img key={activeImage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                src={allImages[activeImage]} alt={product.name} className={cn('h-full w-full object-cover', !isInStock(product) && 'grayscale-[30%]')} referrerPolicy="no-referrer" />
            </AnimatePresence>
            <div className="absolute right-4 top-4"><WishlistButton product={product} className="bg-white/90 shadow-sm backdrop-blur" /></div>
            {!isInStock(product) && <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-sm">শীঘ্রই আসছে</span>}
          </div>
          {allImages.length > 1 && (
            <div className="mt-3 flex gap-3">
              {allImages.map((img, idx) => (
                <button key={idx} onClick={() => setActiveImage(idx)} aria-label={`ছবি ${toBn(idx + 1)}`}
                  className={cn('h-16 w-16 overflow-hidden rounded-2xl ring-2 transition', activeImage === idx ? 'ring-primary' : 'ring-transparent opacity-70 hover:opacity-100')}>
                  <img src={img} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          {category && <Link to={`/category/${category.id}`} className="eyebrow-rule">{categoryShortName(category)}</Link>}
          <h1 className="mt-2 font-heritage text-[28px] font-semibold leading-snug text-accent-deep md:text-[40px] md:leading-tight">{product.name}</h1>

          <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
            {hasRealPrice(product) ? (
              <>
                <p className="font-display text-3xl font-bold text-accent-deep md:text-4xl">{formatTaka(packPrice(product))}</p>
                <p className="pb-1 text-[15px] text-slate-500">{unitLabel(product)}{pack !== 1 && ` · প্রতি ${unitBn} ${formatTaka(Number(product.price))}`}</p>
              </>
            ) : (
              <p className="font-display text-2xl font-semibold text-slate-500">দাম শীঘ্রই জানানো হবে</p>
            )}
          </div>
          <p className={cn('mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium', isInStock(product) ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-600')}>
            <span className={cn('h-2 w-2 rounded-full', isInStock(product) ? 'bg-primary' : 'bg-slate-400')} />
            {isInStock(product) ? 'স্টকে আছে' : 'এখন স্টকে নেই'}
          </p>

          {product.description && (
            <RichText text={product.description} className="mt-6 space-y-3 text-[16px] leading-[1.85] text-slate-700" />
          )}

          {/* Buy box */}
          <div className="mt-8 rounded-3xl bg-white p-5 ring-1 ring-sand md:p-6">
            {buyable ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-500">পরিমাণ</p>
                    <div className="mt-1.5 flex items-center rounded-full bg-surface p-1 ring-1 ring-sand">
                      <button onClick={() => setPacks(v => Math.max(1, v - 1))} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white" aria-label="কমান"><Minus size={18} /></button>
                      <span className="min-w-[96px] text-center font-display text-lg font-semibold text-accent-deep">{toBn(quantity)} {unitBn}</span>
                      <button onClick={() => setPacks(v => v + 1)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white" aria-label="বাড়ান"><Plus size={18} /></button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">মোট</p>
                    <p className="font-display text-2xl font-bold text-accent-deep">{formatTaka(total)}</p>
                  </div>
                </div>
                {notice && <p className="mt-3 text-sm text-secondary">{notice}</p>}
                <div className="mt-5 hidden gap-3 md:flex">
                  <button onClick={add} className={cn('flex h-13 flex-1 items-center justify-center gap-2 rounded-full text-[16px] font-semibold ring-1 transition', added ? 'bg-primary/10 text-primary ring-primary/30' : 'bg-white text-primary ring-primary/40 hover:bg-primary/5')}>
                    {added ? <Check size={19} /> : <ShoppingBag size={19} />} {added ? 'ব্যাগে যোগ হয়েছে' : 'ব্যাগে নিন'}
                  </button>
                  <button onClick={buyNow} className="flex h-13 flex-1 items-center justify-center rounded-full bg-primary text-[16px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(11,99,53,0.8)] hover:bg-primary-deep">
                    এখনই অর্ডার করুন
                  </button>
                </div>
              </>
            ) : (
              <div>
                <p className="text-[15px] text-slate-700">{isInStock(product) ? 'এই পণ্যের দাম ও প্রাপ্যতা জানতে আমাদের সাথে যোগাযোগ করুন।' : 'পণ্যটি আবার এলে জানতে চাইলে আমাদের ফোন বা WhatsApp করুন।'}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <a href={`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(`${product.name} — পণ্যটি সম্পর্কে জানতে চাই।`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-white">WhatsApp-এ জানতে চান</a>
                  <a href={`tel:${SHOP.phoneIntl}`} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 font-semibold text-accent-deep ring-1 ring-sand"><Phone size={17} /> কল করুন</a>
                </div>
              </div>
            )}
          </div>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            <li className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-sand">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><HandCoins size={19} /></span>
              <span className="text-[14px]"><span className="block font-semibold text-accent-deep">ক্যাশ অন ডেলিভারি</span><span className="text-slate-500">পণ্য হাতে পেয়ে মূল্য পরিশোধ</span></span>
            </li>
            <li className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-sand">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Truck size={19} /></span>
              <span className="text-[14px]"><span className="block font-semibold text-accent-deep">ডেলিভারি চার্জ</span><span className="text-slate-500">ঢাকায় ৳৮০ · ঢাকার বাইরে ৳১৩০ (প্রথম ১ কেজি), এরপর প্রতি কেজিতে +৳২০</span></span>
            </li>
          </ul>

          {facts.length > 0 && (
            <dl className="mt-5 divide-y divide-sand rounded-2xl bg-white px-5 ring-1 ring-sand">
              {facts.map(f => (
                <div key={f.label} className="flex items-center gap-3 py-3.5 text-[15px]">
                  <f.icon size={18} className="shrink-0 text-primary" />
                  <dt className="text-slate-500">{f.label}</dt>
                  <dd className="ml-auto font-medium text-accent-deep">{f.href ? <a href={f.href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{f.value}</a> : f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-site pt-16 md:pt-24">
          <h2 className="mb-6 font-heritage text-2xl font-semibold text-accent-deep md:text-3xl">একই ধরনের আরও পণ্য</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar */}
      {buyable && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-sand bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{toBn(quantity)} {unitBn}</p>
              <p className="font-display text-lg font-bold text-accent-deep">{formatTaka(total)}</p>
            </div>
            <button onClick={add} className={cn('ml-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-1', added ? 'bg-primary/10 text-primary ring-primary/30' : 'bg-white text-primary ring-primary/40')} aria-label="ব্যাগে নিন">
              {added ? <Check size={20} /> : <ShoppingBag size={20} />}
            </button>
            <button onClick={buyNow} className="h-12 flex-1 rounded-full bg-primary px-5 text-[15px] font-semibold text-white">এখনই অর্ডার করুন</button>
          </div>
        </div>
      )}
    </div>
  );
}
