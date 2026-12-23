import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Package, Truck, CheckCircle2, ChevronLeft, MapPin, Phone, MessageSquare } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { recallOrder } from '../lib/lastOrder';


const STATUS_STEPS = [
  { id: 'pending', label: 'অর্ডার পেয়েছি', icon: Package },
  { id: 'processing', label: 'প্যাক হচ্ছে', icon: CheckCircle2 },
  { id: 'shipped', label: 'কুরিয়ারে', icon: Truck },
  { id: 'delivered', label: 'ডেলিভারি হয়েছে', icon: CheckCircle2 },
];

const STATUS_BN: Record<string, string> = {
  pending: 'অর্ডার পেয়েছি', processing: 'প্যাক হচ্ছে', shipped: 'কুরিয়ারে', out_for_delivery: 'কুরিয়ারে', delivered: 'ডেলিভারি হয়েছে', cancelled: 'বাতিল',
};

export default function OrderTracking() {
  const { orderId } = useParams();
  const [order, setOrder] = useState<any>(() => recallOrder(orderId));
  const [loading, setLoading] = useState(!order);
  const [justPlaced] = useState(!!order);
  const [readFailed, setReadFailed] = useState(false);

  // Simulated live location

  useEffect(() => {
    async function fetchOrder() {
      if (!orderId) return;
      try {
        const docRef = doc(db, 'orders', orderId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setOrder(docSnap.data());
        }
      } catch (err) {
        console.error(err);
        setReadFailed(true);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();

  }, [orderId]);

  if (loading) return <div className="p-8 text-center">অর্ডারের তথ্য আনা হচ্ছে…</div>;
  if (!order && readFailed) return (
    <div className="mx-auto max-w-lg px-6 py-12 text-center space-y-4">
      <p className="text-lg font-bold text-gray-900">অর্ডারের তথ্য এই মুহূর্তে দেখানো যাচ্ছে না</p>
      <p className="text-base leading-relaxed text-gray-700">সাময়িক সমস্যার কারণে তথ্যটি আনা যায়নি। আপনার অর্ডার নম্বর <b>#{orderId?.slice(-8).toUpperCase()}</b>। একটু পরে আবার দেখুন, অথবা কল / WhatsApp করুন।</p>
      <a href="tel:+8801796361024" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"><Phone size={16} /> ০১৭৯৬৩৬১০২৪</a>
    </div>
  );
  if (!order) return <div className="p-8 text-center uppercase font-bold text-slate-600">অর্ডারটি খুঁজে পাওয়া যায়নি</div>;

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.id === order.status);

  return (
    <div className="min-h-screen bg-surface pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-slate-700 hover:text-primary transition-colors text-sm font-bold">
            <ChevronLeft size={16} />
            হোমে ফিরুন
          </Link>
          {auth.currentUser && (
            <Link to="/profile" className="inline-flex items-center gap-2 text-slate-700 hover:text-primary transition-colors text-sm font-bold">
              আমার অর্ডারসমূহ
            </Link>
          )}
        </div>

        {justPlaced && (
          <div role="status" className="mb-6 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/10 p-5">
            <CheckCircle2 size={26} className="shrink-0 text-primary" />
            <div>
              <p className="text-lg font-bold text-primary">আলহামদুলিল্লাহ, আপনার অর্ডার আমরা পেয়েছি</p>
              <p className="mt-1 text-base leading-relaxed text-gray-700">আহরোণ থেকে শীঘ্রই ফোন করে অর্ডারটি নিশ্চিত করা হবে।</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Status Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card p-6 space-y-6 overflow-hidden">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-1">অর্ডার নম্বর</p>
                  <h1 className="text-xl font-bold font-display text-gray-900">#{orderId?.slice(-8).toUpperCase()}</h1>
                </div>
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold uppercase">
                  {STATUS_BN[order.status] || order.status}
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="relative pt-8 pb-4">
                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -translate-y-1/2" />
                <div 
                  className="absolute top-1/2 left-0 h-0.5 bg-primary -translate-y-1/2 transition-all duration-1000 ease-out" 
                  style={{ width: `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%` }}
                />
                <div className="relative flex justify-between">
                  {STATUS_STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const isCompleted = idx <= currentStepIndex;
                    const isActive = idx === currentStepIndex;
                    
                    return (
                      <div key={step.id} className="flex flex-col items-center gap-3">
                        <motion.div 
                          initial={false}
                          animate={{ 
                            scale: isActive ? 1.2 : 1,
                            backgroundColor: isCompleted ? 'var(--color-primary)' : '#fff'
                          }}
                          className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transition-colors border-2 ${isCompleted ? 'border-primary' : 'border-gray-100'}`}
                        >
                          <Icon size={20} className={isCompleted ? 'text-white' : 'text-gray-300'} />
                        </motion.div>
                        <span className={`text-[10px] font-bold uppercase tracking-tight ${isCompleted ? 'text-primary' : 'text-gray-400'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Status (no fake map / courier) */}
            <div className="glass-card p-6 md:p-8 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">অর্ডারের অবস্থা</h3>
              <p className="text-base text-gray-700 leading-relaxed">
                {order.status === 'pending' && 'আপনার অর্ডার আমরা পেয়েছি। আহরোণ থেকে শীঘ্রই আপনাকে ফোন করে অর্ডারটি নিশ্চিত করা হবে।'}
                {order.status === 'processing' && 'আপনার অর্ডার নিশ্চিত হয়েছে, এখন প্যাক করা হচ্ছে।'}
                {(order.status === 'shipped' || order.status === 'out_for_delivery') && 'আপনার পার্সেল কুরিয়ারে পাঠানো হয়েছে।'}
                {order.status === 'delivered' && 'আপনার অর্ডার ডেলিভারি হয়েছে। আহরোণের সঙ্গে থাকার জন্য ধন্যবাদ!'}
                {order.status === 'cancelled' && 'এই অর্ডারটি বাতিল করা হয়েছে। কোনো প্রশ্ন থাকলে আমাদের ফোন করুন।'}
              </p>
              {order.trackingCode && (
                <p className="text-sm text-gray-700 flex items-center gap-2">
                  <Truck size={16} className="text-primary" />
                  {order.courier || 'কুরিয়ার'} ট্র্যাকিং কোড: <span className="font-mono font-bold">{order.trackingCode}</span>
                </p>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                <a href="tel:+8801796361024" className="px-5 py-3 bg-primary rounded-xl text-white font-bold text-sm flex items-center gap-2 hover:brightness-110 transition-all">
                  <Phone size={16} /> কল করুন
                </a>
                <a href={`https://wa.me/8801796361024?text=${encodeURIComponent('আমার অর্ডার নম্বর ' + orderId + ' সম্পর্কে জানতে চাই।')}`} target="_blank" rel="noopener" className="px-5 py-3 bg-gray-50 rounded-xl text-gray-700 font-bold text-sm flex items-center gap-2 hover:text-primary transition-colors">
                  <MessageSquare size={16} /> WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Details Column */}
          <div className="space-y-6">
            <div className="glass-card p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">অর্ডারের বিবরণ</h3>
              <div className="space-y-3">
                {order.items?.map((item: any, idx: number) => {
                  const qty = item.cartQuantity || item.quantity || 1;
                  return (
                    <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0 font-sans">
                      <div>
                        <p className="text-sm font-bold text-gray-900 leading-none mb-1">{item.name}</p>
                        <p className="text-[10px] text-gray-400 font-bold">Qty: {qty} {item.unit || 'pcs'}</p>
                      </div>
                      <p className="text-sm font-bold text-gray-900">৳{item.price * qty}</p>
                    </div>
                  );
                })}
              </div>
              {!!order.deliveryCharge && (
                <div className="flex justify-between items-center text-sm text-gray-600">
                  <p>ডেলিভারি চার্জ{order.deliveryArea ? ` (${order.deliveryArea})` : ''}</p>
                  <p className="font-bold">৳{order.deliveryCharge}</p>
                </div>
              )}
              <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                <p className="text-sm font-bold text-gray-500 uppercase">সর্বমোট</p>
                <p className="text-xl font-bold text-primary">৳{order.total || order.items?.reduce((acc: number, it: any) => acc + (it.price * (it.cartQuantity || it.quantity || 1)), 0) || 0}</p>
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-gray-400">ডেলিভারির ঠিকানা</h3>
              <div className="space-y-1">
                <p className="text-sm font-bold text-gray-900">{order.customer?.name}</p>
                <p className="text-xs text-gray-500">{order.customer?.phone}</p>
                <p className="text-xs text-gray-500 italic leading-relaxed">{order.customer?.address}</p>
              </div>
            </div>

            <a href={`https://wa.me/8801796361024?text=${encodeURIComponent('আমার অর্ডার নম্বর ' + orderId + ' সম্পর্কে জানতে চাই।')}`} target="_blank" rel="noopener" className="w-full button-primary flex items-center justify-center gap-2 group">
              <Package size={18} className="transition-transform group-hover:scale-110" />
              সাহায্য দরকার?
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
