import { motion, AnimatePresence } from 'motion/react';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import { packStep, packSize, formatTaka, toBn } from '../lib/shop';
import { DELIVERY_FEES } from '../lib/delivery';
import { usePageMeta } from '../lib/seo';

const UNIT_BN: Record<string, string> = { kg: 'কেজি', gm: 'কেজি', g: 'কেজি', l: 'লিটার', ltr: 'লিটার', pcs: 'পিস', pc: 'পিস' };

export default function Cart() {
  const { cart, removeFromCart, updateQuantity, totalPrice } = useCart();
  const navigate = useNavigate();
  usePageMeta({ title: 'আপনার ব্যাগ', path: '/cart', noindex: true });

  if (cart.length === 0) {
    return (
      <div className="container-site flex flex-col items-center py-24 text-center">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-sand text-primary"><ShoppingBag size={42} /></span>
        <h1 className="mt-6 font-heritage text-3xl font-semibold text-accent-deep">আপনার ব্যাগ এখনো খালি</h1>
        <p className="mt-2 text-slate-600">পছন্দের পণ্য ব্যাগে যোগ করলে এখানে দেখা যাবে।</p>
        <Link to="/category/all" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-deep">কেনাকাটা শুরু করুন <ArrowRight size={18} /></Link>
      </div>
    );
  }

  return (
    <div className="container-site pb-24 pt-8 md:pt-12">
      <h1 className="font-heritage text-[30px] font-semibold text-accent-deep md:text-[40px]">আপনার ব্যাগ</h1>
      <p className="mt-1 text-slate-600">{toBn(cart.length)}টি পণ্য</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {cart.map(item => {
              const opts = { size: item.selectedSize, color: item.selectedColor };
              const step = packStep(item);
              const min = packSize(item);
              const unit = UNIT_BN[(item.unit || '').toLowerCase()] || item.unit || '';
              return (
                <motion.li key={`${item.id}-${item.selectedSize || ''}`} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
                  className="flex gap-4 rounded-3xl bg-white p-3.5 ring-1 ring-sand md:p-4">
                  <Link to={`/product/${item.id}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-sand">
                    {item.image && <img src={item.image} alt={item.name} className="h-full w-full object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/product/${item.id}`} className="line-clamp-2 font-display text-[16px] font-semibold leading-snug text-accent-deep hover:text-primary">{item.name}</Link>
                      <button onClick={() => removeFromCart(item.id, opts)} className="shrink-0 rounded-full p-1.5 text-slate-400 hover:bg-sand hover:text-secondary" aria-label={`${item.name} সরান`}><Trash2 size={18} /></button>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">প্রতি {unit} {formatTaka(item.price)}</p>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                      <div className="flex items-center rounded-full bg-surface p-0.5 ring-1 ring-sand">
                        <button onClick={() => updateQuantity(item.id, item.cartQuantity - step < min ? 0 : item.cartQuantity - step, opts)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white" aria-label="কমান"><Minus size={15} /></button>
                        <span className="min-w-[78px] text-center text-[15px] font-semibold">{toBn(+item.cartQuantity.toFixed(3))} {unit}</span>
                        <button onClick={() => updateQuantity(item.id, item.cartQuantity + step, opts)} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white" aria-label="বাড়ান"><Plus size={15} /></button>
                      </div>
                      <span className="font-display text-lg font-bold text-accent-deep">{formatTaka(item.price * item.cartQuantity)}</span>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        <aside className="rounded-3xl bg-white p-6 ring-1 ring-sand lg:sticky lg:top-36">
          <h2 className="font-display text-lg font-semibold text-accent-deep">অর্ডারের হিসাব</h2>
          <dl className="mt-4 space-y-3 text-[15px]">
            <div className="flex justify-between"><dt className="text-slate-600">পণ্যের মূল্য</dt><dd className="font-semibold">{formatTaka(totalPrice)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-600">ডেলিভারি চার্জ</dt><dd className="text-right text-sm text-slate-500">ঢাকায় {formatTaka(DELIVERY_FEES.dhaka)}, বাইরে {formatTaka(DELIVERY_FEES.outside)}<br />(পরের ধাপে বেছে নেবেন)</dd></div>
          </dl>
          <button onClick={() => navigate('/checkout')} className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-primary text-[16px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(11,99,53,0.8)] hover:bg-primary-deep">
            অর্ডার করতে এগিয়ে যান <ArrowRight size={18} />
          </button>
          <Link to="/category/all" className="mt-3 block text-center text-sm font-medium text-primary hover:underline">আরও পণ্য দেখুন</Link>
          <p className="mt-5 rounded-2xl bg-surface p-3 text-center text-sm text-slate-600">ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে মূল্য দিন</p>
        </aside>
      </div>
    </div>
  );
}
