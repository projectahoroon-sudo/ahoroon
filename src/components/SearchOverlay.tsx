import { motion, AnimatePresence } from 'motion/react';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { storeService } from '../services/storeService';
import { Product, Category } from '../types';
import { priceLabel, sortForShop } from '../lib/shop';
import { categoryShortName } from '../lib/categoryArt';

export const SearchOverlay = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  useEffect(() => {
    if (isOpen) {
      async function load() {
        try {
          const [p, c] = await Promise.all([
            storeService.getProducts(),
            storeService.getCategories()
          ]);
          setProducts(p);
          setCategories(c);
        } catch (e) {
          console.error('Search load failed:', e);
        }
      }
      load();
    }
  }, [isOpen]);

  const getCategoryName = (id: string) => {
    const c = categories.find(c => c.id.normalize('NFC') === (id || '').normalize('NFC'));
    return c ? categoryShortName(c) : '';
  };

  const results = query ? sortForShop(products).filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) || 
    getCategoryName(p.category).toLowerCase().includes(query.toLowerCase())
  ) : [];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-surface lg:bg-surface/97 lg:backdrop-blur-xl" role="dialog" aria-modal="true" aria-label="পণ্য খুঁজুন"
        >
          <div className="max-w-3xl mx-auto px-6 py-8">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={20} />
                <input
                  autoFocus
                  type="text"
                  placeholder="চাল, মধু, তেল, মশলা…"
                  className="w-full bg-white ring-1 ring-sand rounded-full py-4 pl-12 pr-4 text-[16px] focus:ring-2 focus:ring-primary/40 outline-none transition-all"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <button 
                onClick={onClose}
                className="p-4 bg-white ring-1 ring-sand rounded-full text-gray-500 hover:text-accent-deep transition-colors" aria-label="বন্ধ করুন"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-12 space-y-8 overflow-y-auto max-h-[70vh] no-scrollbar">
              {query && results.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-500">ফলাফল</h3>
                  <div className="grid gap-2">
                    {results.map((product, idx) => (
                      <Link 
                        key={`search-res-${product.id}-${idx}`} 
                        to={`/product/${product.id}`}
                        onClick={onClose}
                        className="flex items-center justify-between gap-3 p-3 bg-white ring-1 ring-sand rounded-2xl hover:ring-primary/30 group transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-gray-100">
                            <img 
                              src={product.image} 
                              alt="" 
                              className="w-full h-full object-cover" 
                              referrerPolicy="no-referrer"
                              
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-accent-deep group-hover:text-primary transition-colors line-clamp-1">{product.name}</p>
                            <p className="text-xs text-slate-500">{getCategoryName(product.category)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-bold text-sm text-gray-900 whitespace-nowrap">{priceLabel(product)}</span>
                          <ArrowUpRight size={18} className="text-gray-300 group-hover:text-primary transition-colors" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : query ? (
                <div className="py-20 text-center space-y-4">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                    <Search size={32} />
                  </div>
                  <p className="text-gray-500 font-medium">“{query}” — কোনো পণ্য পাওয়া যায়নি</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <h3 className="text-sm font-semibold text-slate-500">ক্যাটাগরি দিয়ে খুঁজুন</h3>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat, idx) => (
                      <button 
                        key={`search-pop-cat-${cat.id}-${idx}`}
                        onClick={() => setQuery(categoryShortName(cat))}
                        className="px-4 py-2.5 bg-white ring-1 ring-sand rounded-full text-sm font-medium text-accent-deep hover:ring-primary/40 hover:text-primary transition-all"
                      >
                        {categoryShortName(cat)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
