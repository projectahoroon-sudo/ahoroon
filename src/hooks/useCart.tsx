import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { CartItem, Product } from '../types';
import { trackPixel } from '../lib/metaPixel';
import { gaEvent } from '../lib/analytics';
import { storeService } from '../services/storeService';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, options?: { size?: string; color?: string }) => void;
  removeFromCart: (productId: string, options?: { size?: string; color?: string }) => void;
  updateQuantity: (productId: string, quantity: number, options?: { size?: string; color?: string }) => void;
  clearCart: () => void;
  cartCount: number;
  totalPrice: number;
}

const CART_KEY = 'ahoroon_cart_v1';

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list.filter((i: any) => i && i.id && Number(i.cartQuantity) > 0) : [];
    } catch { return []; }
  });

  // Keep the bag across page reloads (photos stored as data-URLs are left out to stay within storage limits).
  useEffect(() => {
    try {
      const slim = cart.map(({ images, description, ...i }) => ({ ...i, image: i.image?.startsWith('data:') ? '' : i.image }));
      localStorage.setItem(CART_KEY, JSON.stringify(slim));
    } catch { /* storage full or blocked — bag still works for this visit */ }
  }, [cart]);

  // A bag saved on an earlier visit may hold old prices: refresh them from the catalogue once.
  useEffect(() => {
    if (!cart.length) return;
    storeService.getCatalog().then(({ products }) => {
      const now = new Map(products.map(p => [p.id, p]));
      setCart(prev => prev.map(i => {
        const p = now.get(i.id);
        return p && Number(p.price) > 0 && p.price !== i.price ? { ...i, price: p.price } : i;
      }));
    }).catch(() => { /* keep the saved prices */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addToCart = (product: Product, quantity = 1, options?: { size?: string; color?: string }) => {
    const value = Math.round(Number(product.price) * quantity);
    trackPixel('AddToCart', { content_ids: [product.id], content_name: product.name, content_type: 'product', value, currency: 'BDT' });
    gaEvent('add_to_cart', { currency: 'BDT', value, items: [{ item_id: product.id, item_name: product.name, price: product.price, quantity }] });
    setCart(prev => {
      const existing = prev.find(item => 
        item.id === product.id && 
        item.selectedSize === options?.size && 
        item.selectedColor === options?.color
      );
      if (existing) {
        return prev.map(item => 
          (item.id === product.id && item.selectedSize === options?.size && item.selectedColor === options?.color)
            ? { ...item, cartQuantity: item.cartQuantity + quantity }
            : item
        );
      }
      return [...prev, { ...product, cartQuantity: quantity, selectedSize: options?.size, selectedColor: options?.color }];
    });
  };

  const removeFromCart = (productId: string, options?: { size?: string; color?: string }) => {
    setCart(prev => prev.filter(item => 
      !(item.id === productId && item.selectedSize === options?.size && item.selectedColor === options?.color)
    ));
  };

  const updateQuantity = (productId: string, quantity: number, options?: { size?: string; color?: string }) => {
    if (quantity <= 0) {
      setCart(prev => prev.filter(item => 
        !(item.id === productId && item.selectedSize === options?.size && item.selectedColor === options?.color)
      ));
      return;
    }

    const roundedQuantity = parseFloat(quantity.toFixed(3));

    setCart(prev => prev.map(item => 
      (item.id === productId && item.selectedSize === options?.size && item.selectedColor === options?.color)
        ? { ...item, cartQuantity: roundedQuantity }
        : item
    ));
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.length;
  const totalPrice = Math.round(cart.reduce((acc, item) => acc + (item.price * item.cartQuantity), 0));

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, totalPrice }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
