import { getUserDoc } from '../lib/userDoc';
import { useState, useEffect, useRef } from 'react';
import { DELIVERY_FEES, DELIVERY_AREA_LABEL, EXTRA_PER_KG, deliveryFee as feeFor, lineKg, type DeliveryArea } from '../lib/delivery';
import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShoppingBag, ChevronLeft, Truck, CreditCard, ShieldCheck, User } from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useLoyalty } from '../context/LoyaltyContext';
import { auth, db } from '../lib/firebase';
import { rememberOrder, notifyShop, normalizeBdPhone } from '../lib/lastOrder';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { getGmailAccessToken } from '../lib/workspaceAuth';
import { trackPixel } from '../lib/metaPixel';
import { gaEvent } from '../lib/analytics';

export default function Checkout() {
  const { cart, totalPrice: total, clearCart } = useCart();
  const { loyalty, addPoints } = useLoyalty();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [slow, setSlow] = useState(false);
  const submittingRef = useRef(false);
  const [deliveryArea, setDeliveryArea] = useState<DeliveryArea>('dhaka');
  const parcelKg = cart.reduce((kg, i) => kg + lineKg(i.unit, i.cartQuantity), 0);
  const deliveryFee = feeFor(deliveryArea, parcelKg);
  const grandTotal = total + deliveryFee;
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    email: '',
  });

  useEffect(() => {
    const fetchUserData = async () => {
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          const data = await getUserDoc(currentUser.uid);
          if (data) {
            setFormData({
              name: data.name || currentUser.displayName || '',
              phone: data.phone || '',
              address: data.address || '',
              email: data.email || currentUser.email || '',
            });
          } else {
            setFormData(prev => ({
              ...prev,
              name: currentUser.displayName || '',
              email: currentUser.email || '',
            }));
          }
        } catch (err) {
          console.error("Error loading user profile in checkout:", err);
        }
      }
    };
    fetchUserData();
  }, []);

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 space-y-4">
        <ShoppingBag size={64} className="text-gray-200" />
        <h2 className="text-xl font-bold text-gray-900">আপনার ব্যাগ এখনো খালি</h2>
        <Link to="/" className="button-primary">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return; // a second tap must never create a second order
    setFormError('');
    if (!formData.name.trim() || !formData.phone.trim() || !formData.address.trim()) {
      setFormError('অনুগ্রহ করে আপনার নাম, ফোন নম্বর এবং ডেলিভারি ঠিকানা পূরণ করুন।');
      setLoading(false);
      return;
    }
    const normalizedPhone = normalizeBdPhone(formData.phone);
    if (!normalizedPhone) {
      setFormError('সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।');
      setLoading(false);
      return;
    }
    submittingRef.current = true;
    setLoading(true);
    const slowTimer = window.setTimeout(() => setSlow(true), 10000);

    try {
      const orderData = {
        // Slim line items: full product objects (with photos) can push the order past Firestore's 1 MB limit.
        items: cart.map(i => ({
          id: i.id,
          name: i.name || '',
          price: Number(i.price) || 0,
          cartQuantity: Number(i.cartQuantity) || 1,
          unit: i.unit || '',
          size: i.size ?? null,
          category: i.category || '',
          image: i.image && !i.image.startsWith('data:') ? i.image : '',
          ...(i.selectedSize ? { selectedSize: i.selectedSize } : {}),
          ...(i.selectedColor ? { selectedColor: i.selectedColor } : {}),
        })),
        subtotal: total,
        deliveryCharge: deliveryFee,
        deliveryArea: DELIVERY_AREA_LABEL[deliveryArea],
        total: grandTotal,
        customer: {
          name: formData.name.trim().slice(0, 200),
          phone: normalizedPhone,
          address: formData.address.trim().slice(0, 1000),
          email: formData.email.trim(),
        },
        userId: auth.currentUser?.uid || 'guest',
        status: 'pending',
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'orders'), orderData);

      // The order is saved. Show the confirmation straight away; nothing below may delay or undo it.
      const orderedItems = [...cart];
      rememberOrder(docRef.id, orderData);
      trackPixel('Purchase', { value: grandTotal, currency: 'BDT', num_items: cart.length, content_ids: cart.map(i => i.id), content_type: 'product' }, docRef.id);
      gaEvent('purchase', { transaction_id: docRef.id, value: grandTotal, currency: 'BDT', shipping: deliveryFee, items: cart.map(i => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.cartQuantity })) });
      clearCart();
      navigate(`/order-tracking/${docRef.id}`);

      const afterOrder = async () => {
        // Trigger automatic order notification email immediately on backend (with keepalive + retry)
        try {
          const gmailToken = getGmailAccessToken();
          const headers: Record<string, string> = {};
          if (gmailToken) {
            headers['Authorization'] = `Bearer ${gmailToken}`;
          }

          await notifyShop(docRef.id, orderData, headers);
        } catch (notifyErr) {
          console.error("Failed to trigger order notification API:", notifyErr);
        }

        // Decrement product stock in Firestore
        for (const item of orderedItems) {
          if (item.id) {
            try {
              const productRef = doc(db, 'products', item.id);
              const productDoc = await getDoc(productRef);
              if (productDoc.exists()) {
                const productData = productDoc.data();
                if (productData && typeof productData.stock === 'number' && productData.stock > 0) {
                  const currentStock = productData.stock;
                  const newStock = Math.max(0, currentStock - item.cartQuantity);
                  if (newStock < currentStock) {
                    await updateDoc(productRef, { stock: newStock });
                  }
                }
              }
            } catch (stockErr) {
              console.error("Failed to decrement stock for item:", item.id, stockErr);
            }
          }
        }

        // Stock shown in the shop comes from the cached catalogue; nothing to clear here.
      
        // Add to public activity for Social Proof
        await addDoc(collection(db, 'public_activity'), {
          userName: formData.name.split(' ')[0], // Only first name for privacy
          productName: orderedItems[0].name,
          type: 'purchase',
          createdAt: serverTimestamp()
        });
      
        // Add loyalty points (1 point for every ৳100)
        if (auth.currentUser) {
          await addPoints(Math.floor(total / 100));
        }
      };
      afterOrder().catch(err => console.error('Post-order step failed (the order itself is saved):', err));
    } catch (err) {
      console.error(err);
      setFormError('অর্ডারটি পাঠানো যায়নি। আবার চেষ্টা করুন, অথবা কল / WhatsApp করুন ০১৭৯৬৩৬১০২৪ নম্বরে।');
    } finally {
      window.clearTimeout(slowTimer);
      submittingRef.current = false;
      setSlow(false);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-24">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/cart" className="p-2 bg-white rounded-xl shadow-sm">
            <ChevronLeft size={20} />
          </Link>
          <h1 className="text-2xl font-bold font-display">অর্ডার নিশ্চিত করুন</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <User size={18} className="text-primary" />
                <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">আপনার তথ্য</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">আপনার নাম</label>
                  <input 
                    required
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    placeholder="যেমন: আবির খান"
                    className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-sm focus:border-primary transition-all shadow-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">মোবাইল নম্বর</label>
                  <input 
                    required
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-sm focus:border-primary transition-all shadow-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">ইমেইল (ঐচ্ছিক)</label>
                <input 
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  placeholder="name@example.com"
                  className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-sm focus:border-primary transition-all shadow-sm"
                />
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Truck size={18} className="text-primary" />
                <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">ডেলিভারির ঠিকানা</h3>
              </div>
              <textarea 
                required
                rows={3}
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
                placeholder="বাসা/রোড, এলাকা, থানা, জেলা"
                className="w-full bg-white border border-gray-100 rounded-2xl p-4 text-sm focus:border-primary transition-all shadow-sm resize-none"
              />
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="ডেলিভারি এলাকা">
                {(Object.keys(DELIVERY_FEES) as DeliveryArea[]).map(area => (
                  <label key={area} className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-2 ${deliveryArea === area ? 'border-primary bg-primary/5' : 'border-gray-100 bg-white hover:border-gray-200'}`}>
                    <span className="flex items-center gap-2">
                      <input type="radio" name="deliveryArea" value={area} checked={deliveryArea === area} onChange={() => setDeliveryArea(area)} className="accent-[#5A5A40]" />
                      <span className="text-sm font-bold text-gray-900">{DELIVERY_AREA_LABEL[area]}</span>
                    </span>
                    <span className="text-sm font-bold text-primary">৳{feeFor(area, parcelKg)}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500">প্রথম ১ কেজি ঢাকায় ৳{DELIVERY_FEES.dhaka}, ঢাকার বাইরে ৳{DELIVERY_FEES.outside}; এরপর প্রতি কেজিতে ৳{EXTRA_PER_KG} যোগ হয়।</p>
            </section>

            <section className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard size={18} className="text-primary" />
                <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">মূল্য পরিশোধ</h3>
              </div>
              <div className="p-4 bg-primary/5 border-2 border-primary rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <Truck className="text-primary" size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">ক্যাশ অন ডেলিভারি</h4>
                    <p className="text-[10px] text-gray-500 font-bold uppercase">পণ্য হাতে পেয়ে মূল্য দিন</p>
                  </div>
                </div>
                <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                  <div className="w-2.5 h-2.5 bg-white rounded-full" />
                </div>
              </div>
            </section>
          </form>

          {/* Order Summary */}
          <div className="space-y-8">
            <div className="glass-card p-8 space-y-6">
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">অর্ডারের হিসাব</h3>
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between items-center group">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-50">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900 leading-none mb-1">{item.name}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest cursor-default">Qty: {item.cartQuantity}</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-gray-900">৳{item.price * item.cartQuantity}</p>
                  </div>
                ))}
              </div>

              <div className="pt-6 border-t border-gray-100 space-y-3">
                <div className="flex justify-between text-sm text-gray-500 font-medium uppercase tracking-tight">
                  <p>পণ্যের মূল্য</p>
                  <p>৳{total}</p>
                </div>
                <div className="flex justify-between text-sm text-gray-500 font-medium uppercase tracking-tight">
                  <p>Delivery Fee ({DELIVERY_AREA_LABEL[deliveryArea]})</p>
                  <p className="text-primary">৳{deliveryFee}</p>
                </div>
                <div className="flex justify-between items-end pt-4">
                  <p className="text-lg font-bold text-gray-900 uppercase">সর্বমোট</p>
                  <p className="text-3xl font-black text-primary">৳{grandTotal}</p>
                </div>
              </div>

              {auth.currentUser ? (
                <div className="bg-primary/5 p-4 rounded-2xl flex items-center gap-4">
                  <div className="text-primary w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-gray-900">লয়্যালটি পয়েন্ট</h4>
                    <p className="text-[10px] text-gray-500">এই অর্ডারে পাবেন <span className="text-primary font-bold">{Math.floor(total / 100)} points</span></p>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 p-4 rounded-2xl text-center">
                  <p className="text-xs font-bold text-gray-500">Login to earn reward points!</p>
                </div>
              )}

              {slow && (
                <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-semibold">
                  ইন্টারনেট একটু ধীর, অর্ডার পাঠানো হচ্ছে। পাতাটি বন্ধ করবেন না। বেশি দেরি হলে কল করুন ০১৭৯৬৩৬১০২৪।
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {formError}
                </div>
              )}

              <button 
                onClick={handleSubmit}
                disabled={loading}
                className="w-full button-primary py-5 text-base flex items-center justify-center gap-3 relative overflow-hidden group shadow-xl"
              >
                {loading ? 'অর্ডার পাঠানো হচ্ছে…' : (
                  <>
                    অর্ডার কনফার্ম করুন
                    <motion.div
                      animate={{ x: [0, 5, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                      <ChevronLeft className="rotate-180" size={20} />
                    </motion.div>
                  </>
                )}
              </button>
            </div>
            
            <div className="flex items-center gap-4 justify-center text-gray-400">
               <div className="flex items-center gap-1">
                 <ShieldCheck size={14} />
                 <span className="text-[10px] font-bold uppercase tracking-widest">Safe Payment</span>
               </div>
               <div className="w-1 h-1 bg-gray-200 rounded-full" />
               <div className="flex items-center gap-1">
                 <Truck size={14} />
                 <span className="text-[10px] font-bold uppercase tracking-widest">Fast Delivery</span>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
