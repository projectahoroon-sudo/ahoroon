import { motion } from 'motion/react';
import { Plus, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, type MouseEvent } from 'react';
import { Product } from '../types';
import { useCart } from '../hooks/useCart';
import { WishlistButton } from './WishlistButton';
import { cn } from '../lib/utils';
import { isBuyable, isInStock, priceLabel, unitLabel, hasRealPrice } from '../lib/shop';

interface ProductCardProps {
  product: Product;
  key?: string | number;
  eager?: boolean;
}

export const ProductCard = ({ product, eager }: ProductCardProps) => {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const buyable = isBuyable(product);
  const inStock = isInStock(product);
  const size = unitLabel(product);

  const add = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!buyable) return;
    addToCart(product, product.moq || 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="group h-full"
    >
      <Link
        to={`/product/${product.id}`}
        className="flex h-full flex-col rounded-[1.25rem] bg-white ring-1 ring-sand transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(7,63,34,0.45)] hover:ring-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="relative aspect-square overflow-hidden rounded-t-[1.25rem] bg-sand">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              className={cn(
                'h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]',
                !inStock && 'grayscale-[35%] opacity-80'
              )}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">ছবি আসছে</div>
          )}

          {!inStock && (
            <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur">
              শীঘ্রই আসছে
            </span>
          )}
          {inStock && product.isFlashSale && product.discount ? (
            <span className="absolute left-3 top-3 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
              {product.discount}% ছাড়
            </span>
          ) : null}

          <div className="absolute right-3 top-3">
            <WishlistButton product={product} />
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3.5 md:p-4">
          <h3 className="line-clamp-2 min-h-[2.6em] font-display text-[15px] font-semibold leading-snug text-accent-deep transition-colors group-hover:text-primary md:text-base">
            {product.name}
          </h3>
          <div className="mt-auto flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className={cn('font-display font-bold leading-none', hasRealPrice(product) ? 'text-lg text-accent-deep md:text-xl' : 'text-sm text-slate-500')}>
                {priceLabel(product)}
              </p>
              {size && <p className="mt-1 text-xs text-slate-500">{size}</p>}
            </div>
            {buyable ? (
              <button
                type="button"
                onClick={add}
                aria-label={`${product.name} ব্যাগে যোগ করুন`}
                className={cn(
                  'flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-all active:scale-95',
                  added ? 'bg-primary text-white' : 'bg-primary/10 text-primary hover:bg-primary hover:text-white'
                )}
              >
                {added ? <Check size={16} /> : <Plus size={16} />}
                <span className="hidden sm:inline">{added ? 'যোগ হয়েছে' : 'ব্যাগে নিন'}</span>
              </button>
            ) : (
              <span className="shrink-0 rounded-full bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
                {inStock ? 'জানতে কল করুন' : 'স্টকে নেই'}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
};
