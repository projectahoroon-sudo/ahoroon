import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { storeService } from '../services/storeService';
import { Category, Product } from '../types';
import { CategoryIcon } from '../components/CategoryIcon';
import { categoryImage, sortCategories } from '../lib/categoryArt';
import { isBuyable, toBn } from '../lib/shop';
import { usePageMeta } from '../lib/seo';

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  usePageMeta({
    title: 'সব ক্যাটাগরি',
    description: 'আহরোণের সব ক্যাটাগরি — আদি জাতের চাল, দেশি ডাল ও মশলা, ঘানির তেল, মধু ও গুড়, শুটকি, দুগ্ধজাত পণ্য, শিশুদের খাবার ও ভেষজ।',
    path: '/categories',
  });

  useEffect(() => {
    Promise.all([storeService.getCategories(), storeService.getProducts()])
      .then(([c, p]) => { setCategories(sortCategories(c || [])); setProducts(p || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const m = new Map<string, { total: number; buyable: number }>();
    for (const p of products) {
      const k = (p.category || '').normalize('NFC');
      const v = m.get(k) || { total: 0, buyable: 0 };
      v.total++; if (isBuyable(p)) v.buyable++;
      m.set(k, v);
    }
    return m;
  }, [products]);

  return (
    <div className="pb-24">
      <div className="paper-grain border-b border-sand">
        <div className="container-site py-8 md:py-12">
          <p className="eyebrow-rule mb-2">ক্যাটাগরি</p>
          <h1 className="font-heritage text-[30px] font-semibold text-accent-deep md:text-[44px]">কী খুঁজছেন আজ?</h1>
          <p className="mt-2 max-w-2xl text-[16px] text-slate-600">মাটি, পাহাড় আর গ্রামের কারিগরদের কাছ থেকে সংগ্রহ করা খাবার — ধরন অনুযায়ী সাজানো।</p>
        </div>
      </div>
      <div className="container-site grid grid-cols-2 gap-x-4 gap-y-8 pt-10 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-5">
        {(loading ? Array.from({ length: 10 }).map((_, i) => ({ id: `s${i}`, name: '', icon: '' } as Category)) : categories).map((cat, i) => {
          if (loading) return <div key={cat.id} className="arch aspect-[4/5] animate-pulse bg-sand" />;
          const img = categoryImage(cat);
          const c = counts.get(cat.id.normalize('NFC'));
          return (
            <motion.div key={cat.id} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
              <Link to={`/category/${cat.id}`} className="group block">
                <span className="arch block aspect-[4/5] overflow-hidden bg-sand ring-1 ring-black/5 transition-shadow group-hover:shadow-[0_18px_34px_-20px_rgba(7,63,34,0.6)]">
                  {img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    : <span className="flex h-full w-full items-center justify-center text-primary"><CategoryIcon name={cat.icon || 'Tag'} size={36} strokeWidth={1.4} /></span>}
                </span>
                <span className="mt-3 block font-display text-[16px] font-semibold leading-snug text-accent-deep group-hover:text-primary">{cat.name}</span>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {c ? <>{toBn(c.total)}টি পণ্য{c.buyable > 0 && <> · {toBn(c.buyable)}টি স্টকে</>}</> : 'শীঘ্রই আসছে'}
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
