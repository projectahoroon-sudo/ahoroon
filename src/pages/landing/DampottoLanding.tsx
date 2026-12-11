import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import { initMetaPixel, trackPixel } from '../../lib/metaPixel';
import { initAnalytics, trackPageView, gaEvent } from '../../lib/analytics';
import { DELIVERY_FEES, DELIVERY_AREA_LABEL, type DeliveryArea } from '../../lib/delivery';
import { Phone, MessageCircle, Minus, Plus, ShieldCheck, Truck, Leaf, Sun, Flame, Snowflake, Hand, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

/* ------------------------------------------------------------------
   দাম্পত্য আচার — landing page (ahoroon.com/dampotto)
   Everything that the owner may change lives in this block.
------------------------------------------------------------------- */
const PRODUCT = {
  id: 'SJzqFPEjqAg2g3wEtUMO',        // Firestore products/{id} for দাম্পত্য আচার
  name: 'দাম্পত্য আচার',
  jarGrams: 250,
  jarPrice: 1100,                    // ৳ per 250 g jar (owner, Dec 2026)
  maxJars: 10,
};
// Delivery charge in ৳ by area (shared with the shop checkout). null = not decided → "confirmed by phone".
const DELIVERY: Record<DeliveryArea, number | null> = DELIVERY_FEES;
const PHONE_DISPLAY = '০১৭৯৬-৩৬১০২৪';
const PHONE_TEL = '+8801796361024';
const WHATSAPP = 'https://wa.me/8801796361024?text=' + encodeURIComponent('আসসালামু আলাইকুম, দাম্পত্য আচার সম্পর্কে জানতে চাই।');
const IMG = '/lp/dampotto';

const bn = (n: number) => n.toLocaleString('bn-BD');
const taka = (n: number) => '৳' + bn(n);

type Area = DeliveryArea;

export default function DampottoLanding() {
  const [jars, setJars] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState<Area>('dhaka');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const checkoutTracked = useRef(false);
  const formRef = useRef<HTMLElement>(null);

  const subtotal = jars * PRODUCT.jarPrice;
  const delivery = DELIVERY[area];
  const total = subtotal + (delivery ?? 0);

  useEffect(() => {
    document.title = 'দাম্পত্য আচার — আহরোণ | হাতে বানানো ভেষজ আচার';
    const meta = document.querySelector('meta[name="description"]');
    const prev = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', 'বুনো শেকড়, বীজ, নির্যাস আর বনের কাঁচা মধুতে হাতে বানানো আহরোণের দাম্পত্য আচার। ২৫০ গ্রাম জার ৳১,১০০, ক্যাশ অন ডেলিভারি।');
    initMetaPixel();
    initAnalytics();
    window.setTimeout(() => trackPageView('/dampotto'), 300);
    trackPixel('ViewContent', { content_ids: [PRODUCT.id], content_name: PRODUCT.name, content_type: 'product', value: PRODUCT.jarPrice, currency: 'BDT' });
    return () => { if (meta && prev !== null) meta.setAttribute('content', prev); };
  }, []);

  const goToOrder = () => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const onFirstInput = () => {
    if (checkoutTracked.current) return;
    checkoutTracked.current = true;
    trackPixel('InitiateCheckout', { content_ids: [PRODUCT.id], value: subtotal, currency: 'BDT', num_items: jars });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    const cleanPhone = phone.replace(/[\s\-()]/g, '').replace(/^\+?88/, '');
    if (name.trim().length < 2) return setError('আপনার নাম লিখুন।');
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) return setError('সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।');
    if (address.trim().length < 8) return setError('পুরো ঠিকানা লিখুন (বাসা/রোড, এলাকা, থানা, জেলা)।');

    setSubmitting(true);
    try {
      const orderData = {
        items: [{
          id: PRODUCT.id,
          name: PRODUCT.name,
          price: PRODUCT.jarPrice * (1000 / PRODUCT.jarGrams), // per-kg price, same model as the shop
          unit: 'kg',
          cartQuantity: (jars * PRODUCT.jarGrams) / 1000,
          image: `${IMG}/jar-1-480.webp`,
          selectedSize: `${bn(PRODUCT.jarGrams)} গ্রাম জার × ${bn(jars)}`,
          variant: `${PRODUCT.jarGrams}g jar x ${jars}`,
        }],
        subtotal,
        deliveryCharge: delivery ?? 0,
        total,
        customer: {
          name: name.trim(),
          phone: cleanPhone,
          address: address.trim(),
          email: '',
        },
        deliveryArea: DELIVERY_AREA_LABEL[area],
        notes: note.trim(),
        paymentMethod: 'Cash on Delivery',
        source: 'landing',
        landingPage: 'dampotto',
        userId: auth.currentUser?.uid || 'guest',
        status: 'pending',
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'orders'), orderData);

      // Order e-mail to the shop (server). The order is already saved even if this fails.
      fetch('/api/orders/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ orderId: ref.id }),
      }).catch(() => {});

      trackPixel('Purchase', { content_ids: [PRODUCT.id], content_name: PRODUCT.name, content_type: 'product', value: total, currency: 'BDT', num_items: jars }, ref.id);
      gaEvent('purchase', { transaction_id: ref.id, value: total, currency: 'BDT', shipping: DELIVERY[area], items: [{ item_id: PRODUCT.id, item_name: PRODUCT.name, quantity: jars, price: PRODUCT.jarPrice }] });
      setOrderId(ref.id);
      requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      console.error('Landing order failed', err);
      setError('অর্ডারটি পাঠানো যায়নি। আবার চেষ্টা করুন, অথবা সরাসরি কল করুন ' + PHONE_DISPLAY + '।');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = useMemo(() => ([
    { icon: Leaf, title: 'শেকড় ও বীজ বাছাই', text: 'প্রতিটি শেকড় আর বীজ আহরোণের নিজস্ব তত্ত্বাবধানে সংগ্রহ করা, ভালো করে ধুয়ে নেওয়া হয়।' },
    { icon: Sun, title: 'কড়া রোদে শুকানো', text: 'ধোয়া উপাদান রোদে শুকিয়ে কড়কড়া করা হয়। কিছু বীজ ভিজিয়ে খোসা ছাড়িয়ে আবার শুকাতে হয়।' },
    { icon: Hand, title: 'পাটায় বাটা ও গুঁড়ো', text: 'কিছু উপাদান পাটায় বাটা হয়, বাকিগুলো গুঁড়ো করে পরিমাণমতো মেশানো হয়।' },
    { icon: Flame, title: 'প্রায় ৩ ঘণ্টা জ্বাল', text: 'বনের কাঁচা মধুর সঙ্গে মিশিয়ে চুলায় ধীরে ধীরে প্রায় তিন ঘণ্টা জ্বাল দেওয়া হয়।' },
    { icon: Snowflake, title: 'ঠান্ডা করে বয়ামে', text: 'দীর্ঘ সময় ঠান্ডা করে তারপর কাচের বয়ামে ভরে সংরক্ষণ করা হয়।' },
  ]), []);

  return (
    <div className="min-h-screen bg-[#FBF7EF] text-[#2A2A1C] font-sans pb-24 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FBF7EF]/95 backdrop-blur border-b border-[#2A2A1C]/10">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <a href="/" className="flex items-baseline gap-2" aria-label="আহরোণ — মূল সাইট">
            <span className="font-display text-2xl font-bold text-[#3E5A1E] leading-none">আহরোণ</span>
            <span className="hidden sm:inline text-xs tracking-widest uppercase text-[#2A2A1C]/50">Ahoroon</span>
          </a>
          <div className="flex items-center gap-2">
            <a href={`tel:${PHONE_TEL}`} className="hidden sm:flex items-center gap-2 text-sm font-semibold text-[#2A2A1C]/80 hover:text-[#3E5A1E] px-3 py-2">
              <Phone size={16} /> {PHONE_DISPLAY}
            </a>
            <button onClick={goToOrder} className="bg-[#B45309] hover:bg-[#9A4708] active:scale-[0.98] text-white text-sm font-bold px-4 py-2.5 rounded-xl transition">
              অর্ডার করুন
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 pt-8 md:pt-14 pb-12 md:pb-20 grid md:grid-cols-[1.05fr_0.95fr] gap-8 md:gap-12 items-center">
        <div>
          <p className="text-sm font-semibold text-[#3E5A1E] mb-3">আহরোণের হাতে বানানো ভেষজ আচার</p>
          <h1 className="font-display font-bold text-[2.6rem] leading-[1.15] md:text-6xl md:leading-[1.1] text-[#22220F]">দাম্পত্য আচার</h1>
          <p className="mt-4 text-lg md:text-xl leading-relaxed text-[#2A2A1C]/80 max-w-[34ch]">
            বুনো গাছের শেকড়, বীজ, নির্যাস আর বনের কাঁচা মধু — পুরোনো দিনের ভেষজ ধারায় হাতে বানানো এক বিশেষ আচার।
          </p>
          <div className="mt-6 flex items-end gap-3">
            <span className="font-display text-4xl font-bold text-[#22220F]">{taka(PRODUCT.jarPrice)}</span>
            <span className="pb-1 text-[#2A2A1C]/70">{bn(PRODUCT.jarGrams)} গ্রামের কাচের জার</span>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button onClick={goToOrder} className="bg-[#B45309] hover:bg-[#9A4708] active:scale-[0.98] text-white text-lg font-bold px-7 py-4 rounded-2xl shadow-lg shadow-[#B45309]/20 transition">
              এখনই অর্ডার করুন
            </button>
            <a href={WHATSAPP} target="_blank" rel="noopener" className="flex items-center justify-center gap-2 border-2 border-[#3E5A1E]/25 hover:border-[#3E5A1E] text-[#3E5A1E] font-bold px-6 py-4 rounded-2xl transition">
              <MessageCircle size={20} /> WhatsApp-এ জিজ্ঞেস করুন
            </a>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#2A2A1C]/75">
            <li className="flex items-center gap-1.5"><Truck size={16} className="text-[#3E5A1E]" /> ক্যাশ অন ডেলিভারি</li>
            <li className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-[#3E5A1E]" /> কৃত্রিম রং ও প্রিজারভেটিভ ছাড়া</li>
            <li className="flex items-center gap-1.5"><Leaf size={16} className="text-[#3E5A1E]" /> ছোট ব্যাচে হাতে বানানো</li>
          </ul>
        </div>
        <div className="rounded-[2.5rem] bg-[#E9DFC9] p-4 md:p-6">
          <img
            src={`${IMG}/jar-1-960.webp`}
            srcSet={`${IMG}/jar-1-480.webp 480w, ${IMG}/jar-1-960.webp 960w`}
            sizes="(min-width: 768px) 45vw, 90vw"
            width={960} height={1280}
            alt="আহরোণের দাম্পত্য আচারের ২৫০ গ্রামের কাচের জার, বাঁশের পাটির ওপর রাখা"
            className="w-full max-w-md mx-auto aspect-[3/4] object-cover rounded-[2rem]"
            fetchPriority="high"
          />
        </div>
      </section>

      {/* Why */}
      <section className="bg-[#22220F] text-[#F3EBDA]">
        <div className="max-w-6xl mx-auto px-5 py-14 md:py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold leading-snug">ব্যস্ত জীবনে শরীর ক্লান্ত হয়ে পড়ে</h2>
            <p className="mt-5 text-lg leading-relaxed text-[#F3EBDA]/85">
              অনিয়মিত খাওয়া, কম ঘুম আর সারাদিন মোবাইলের সামনে বসে থাকা — আজকের জীবনে শরীর সহজেই তার স্বাভাবিক শক্তি আর সতেজতা হারায়।
            </p>
            <p className="mt-4 text-lg leading-relaxed text-[#F3EBDA]/85">
              আমাদের বাপ-দাদারা এমন সময়ে ফার্মেসির ওষুধের চেয়ে প্রকৃতির শেকড়, বীজ আর কাঁচা মধুর ওপর বেশি ভরসা করতেন। দাম্পত্য আচার সেই পুরোনো ধারারই একটি রেসিপি — দাম্পত্য জীবনের এক প্রাকৃতিক সঙ্গী।
            </p>
          </div>
          <div className="grid gap-4">
            {[
              ['বুনো গাছের শেকড়', 'নিজস্ব তত্ত্বাবধানে সংগ্রহ করা, ধুয়ে রোদে শুকানো।'],
              ['উদ্ভিদের বীজ ও নির্যাস', 'কিছু বীজ ভিজিয়ে খোসা ছাড়িয়ে নেওয়া হয়।'],
              ['বনের কাঁচা মধু', 'কাঁচা মধু — যাতে মধুর প্রাকৃতিক গুণ অক্ষুণ্ণ থাকে।'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-[#F3EBDA]/[0.06] border border-[#F3EBDA]/10 p-5">
                <h3 className="font-display text-xl font-bold text-[#E7B866]">{t}</h3>
                <p className="mt-1.5 text-[#F3EBDA]/80">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it's made */}
      <section className="max-w-6xl mx-auto px-5 py-14 md:py-20">
        <div className="grid md:grid-cols-[0.9fr_1.1fr] gap-10 md:gap-14 items-start">
          <img
            src={`${IMG}/jar-open-960.webp`}
            srcSet={`${IMG}/jar-open-480.webp 480w, ${IMG}/jar-open-960.webp 960w`}
            sizes="(min-width: 768px) 40vw, 90vw"
            width={960} height={1280} loading="lazy"
            alt="খোলা জারে গাঢ় রঙের ঘন দাম্পত্য আচার"
            className="w-full max-w-md mx-auto aspect-[3/4] object-cover rounded-[2rem] md:sticky md:top-24"
          />
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold leading-snug text-[#22220F]">যেভাবে বানানো হয়</h2>
            <p className="mt-3 text-lg text-[#2A2A1C]/75">এই আচার বানানো সহজ কাজ নয় — প্রতিটি ধাপ হাতে, সময় নিয়ে করা হয়।</p>
            <ol className="mt-8 space-y-6">
              {steps.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="shrink-0 w-12 h-12 rounded-2xl bg-[#3E5A1E]/10 text-[#3E5A1E] flex items-center justify-center"><Icon size={22} /></span>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#22220F]">{title}</h3>
                    <p className="mt-1 text-[#2A2A1C]/75 leading-relaxed">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Maker */}
      <section className="bg-[#EFE6D2]">
        <div className="max-w-6xl mx-auto px-5 py-14 md:py-20 grid md:grid-cols-2 gap-10 items-center">
          <figure>
            <img
              src={`${IMG}/tv-meherun-960.webp`}
              width={960} height={540} loading="lazy"
              alt="টিভি টকশোতে আহরোণের স্বত্বাধিকারী মেহেরুন নেছা শাহেলী"
              className="w-full aspect-video object-cover rounded-[1.5rem]"
            />
            <figcaption className="mt-3 text-sm text-[#2A2A1C]/65">বাংলাদেশ মিডিয়ার টকশোতে দাম্পত্য আচার নিয়ে কথা বলছেন মেহেরুন নেছা শাহেলী</figcaption>
          </figure>
          <div>
            <h2 className="font-display text-3xl md:text-4xl font-bold leading-snug text-[#22220F]">যিনি বানান</h2>
            <p className="mt-5 text-lg leading-relaxed text-[#2A2A1C]/80">
              আহরোণের স্বত্বাধিকারী মেহেরুন নেছা শাহেলী ইংরেজি সাহিত্যে স্নাতকোত্তর শেষ করে শিক্ষকতা করতেন। প্রায় সাত বছর আগে সেই নিশ্চিন্ত জীবন ছেড়ে তিনি প্রান্তিক কৃষক ও কারিগরদের সঙ্গে কাজ শুরু করেন — বাংলার হারিয়ে যাওয়া আদি খাবার আর ভেষজ ঐতিহ্য ফিরিয়ে আনতে।
            </p>
            <p className="mt-4 text-lg leading-relaxed text-[#2A2A1C]/80">
              তাঁর এই উদ্যোগ নিয়ে প্রথম আলোতে প্রতিবেদন প্রকাশিত হয়েছে, আর টিভি টকশোতেও তিনি দাম্পত্য আচারের গল্প বলেছেন।
            </p>
          </div>
        </div>
      </section>

      {/* How to eat + caution */}
      <section className="max-w-6xl mx-auto px-5 py-14 md:py-20 grid md:grid-cols-2 gap-8">
        <div className="rounded-[1.75rem] bg-white border border-[#2A2A1C]/10 p-7">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#22220F]">কীভাবে খাবেন</h2>
          <p className="mt-4 text-lg leading-relaxed text-[#2A2A1C]/80">
            প্রাকৃতিক নানা উপাদানে তৈরি বলে এই আচার বেশ কড়া। তাই প্রতিদিন খুব অল্প পরিমাণে খান।
          </p>
          <p className="mt-3 text-[#2A2A1C]/70">খাওয়ার পরিমাণ নিয়ে প্রশ্ন থাকলে অর্ডারের সময় আমাদের জিজ্ঞেস করুন।</p>
        </div>
        <div className="rounded-[1.75rem] bg-[#FFF6E8] border border-[#B45309]/25 p-7">
          <h2 className="font-display text-2xl md:text-3xl font-bold text-[#22220F] flex items-center gap-2"><AlertTriangle size={24} className="text-[#B45309]" /> সতর্কতা</h2>
          <ul className="mt-4 space-y-2.5 text-[#2A2A1C]/80 leading-relaxed list-disc pl-5">
            <li>প্রাপ্তবয়স্কদের জন্য তৈরি; শিশুদের দেবেন না।</li>
            <li>গর্ভবতী বা স্তন্যদানকারী মায়েরা খাবেন না।</li>
            <li>নিয়মিত কোনো ওষুধ খেলে বা দীর্ঘমেয়াদি অসুখ থাকলে খাওয়ার আগে চিকিৎসকের পরামর্শ নিন।</li>
            <li>এটি খাবার, কোনো ওষুধ নয়; কোনো রোগের চিকিৎসার বিকল্প হিসেবে খাবেন না।</li>
          </ul>
        </div>
      </section>

      {/* Order */}
      <section ref={formRef} id="order" className="bg-[#22220F] scroll-mt-16">
        <div className="max-w-3xl mx-auto px-5 py-14 md:py-20">
          {orderId ? (
            <div className="bg-white rounded-[2rem] p-8 md:p-10 text-center" role="status">
              <CheckCircle2 size={56} className="mx-auto text-[#3E5A1E]" />
              <h2 className="mt-4 font-display text-3xl font-bold text-[#22220F]">ধন্যবাদ, আপনার অর্ডার পেয়েছি!</h2>
              <p className="mt-3 text-lg text-[#2A2A1C]/80">আমাদের প্রতিনিধি শীঘ্রই আপনাকে ফোন করে অর্ডারটি নিশ্চিত করবেন।</p>
              <p className="mt-5 text-sm text-[#2A2A1C]/60">অর্ডার নম্বর</p>
              <p className="font-mono text-lg font-bold text-[#22220F] break-all">{orderId}</p>
              <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                <a href={`/order-tracking/${orderId}`} className="bg-[#3E5A1E] hover:bg-[#33491A] text-white font-bold px-6 py-3.5 rounded-2xl transition">অর্ডার ট্র্যাক করুন</a>
                <a href="/" className="border-2 border-[#2A2A1C]/15 hover:border-[#2A2A1C]/40 font-bold px-6 py-3.5 rounded-2xl transition">আহরোণের আরও পণ্য দেখুন</a>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="bg-white rounded-[2rem] p-6 md:p-10" noValidate>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-[#22220F]">অর্ডার করুন</h2>
              <p className="mt-2 text-[#2A2A1C]/70">তথ্য দিয়ে অর্ডার কনফার্ম করুন। পণ্য হাতে পেয়ে টাকা দেবেন।</p>

              <div className="mt-7 flex items-center justify-between gap-4 rounded-2xl bg-[#FBF7EF] p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={`${IMG}/jar-2-480.webp`} width={56} height={75} alt="" className="w-14 h-[75px] object-cover rounded-xl" />
                  <div className="min-w-0">
                    <p className="font-bold text-[#22220F]">{PRODUCT.name}</p>
                    <p className="text-sm text-[#2A2A1C]/70">{bn(PRODUCT.jarGrams)} গ্রাম জার · {taka(PRODUCT.jarPrice)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" aria-label="জারের সংখ্যা">
                  <button type="button" onClick={() => setJars(j => Math.max(1, j - 1))} disabled={jars <= 1} className="w-10 h-10 rounded-xl border border-[#2A2A1C]/15 flex items-center justify-center disabled:opacity-40 hover:bg-white" aria-label="কমান"><Minus size={18} /></button>
                  <span className="w-9 text-center font-bold text-lg" aria-live="polite">{bn(jars)}</span>
                  <button type="button" onClick={() => setJars(j => Math.min(PRODUCT.maxJars, j + 1))} disabled={jars >= PRODUCT.maxJars} className="w-10 h-10 rounded-xl border border-[#2A2A1C]/15 flex items-center justify-center disabled:opacity-40 hover:bg-white" aria-label="বাড়ান"><Plus size={18} /></button>
                </div>
              </div>

              <div className="mt-6 grid gap-4">
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">আপনার নাম</span>
                  <input value={name} onChange={e => { setName(e.target.value); onFirstInput(); }} autoComplete="name" required
                    className="h-12 px-4 rounded-xl border border-[#2A2A1C]/20 bg-white focus:outline-none focus:ring-2 focus:ring-[#3E5A1E]/40 focus:border-[#3E5A1E]" placeholder="নাম লিখুন" />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">মোবাইল নম্বর</span>
                  <input value={phone} onChange={e => { setPhone(e.target.value); onFirstInput(); }} type="tel" inputMode="tel" autoComplete="tel" required
                    className="h-12 px-4 rounded-xl border border-[#2A2A1C]/20 bg-white focus:outline-none focus:ring-2 focus:ring-[#3E5A1E]/40 focus:border-[#3E5A1E]" placeholder="01XXXXXXXXX" />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">পূর্ণ ঠিকানা</span>
                  <textarea value={address} onChange={e => { setAddress(e.target.value); onFirstInput(); }} autoComplete="street-address" required rows={3}
                    className="px-4 py-3 rounded-xl border border-[#2A2A1C]/20 bg-white focus:outline-none focus:ring-2 focus:ring-[#3E5A1E]/40 focus:border-[#3E5A1E] resize-none" placeholder="বাসা/রোড, এলাকা, থানা, জেলা" />
                </label>
                <fieldset className="grid gap-2">
                  <legend className="text-sm font-semibold mb-1.5">ডেলিভারি এলাকা</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {(Object.keys(DELIVERY_AREA_LABEL) as Area[]).map(val => [val, DELIVERY_AREA_LABEL[val] + (DELIVERY[val] !== null ? ` · ${taka(DELIVERY[val] as number)}` : '')] as [Area, string]).map(([val, label]) => (
                      <label key={val} className={`h-12 px-4 rounded-xl border flex items-center gap-2 cursor-pointer transition ${area === val ? 'border-[#3E5A1E] bg-[#3E5A1E]/5 ring-1 ring-[#3E5A1E]' : 'border-[#2A2A1C]/20 hover:border-[#2A2A1C]/40'}`}>
                        <input type="radio" name="area" value={val} checked={area === val} onChange={() => setArea(val)} className="accent-[#3E5A1E]" />
                        <span className="text-sm font-medium">{label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">কিছু বলার থাকলে (ঐচ্ছিক)</span>
                  <input value={note} onChange={e => setNote(e.target.value)}
                    className="h-12 px-4 rounded-xl border border-[#2A2A1C]/20 bg-white focus:outline-none focus:ring-2 focus:ring-[#3E5A1E]/40 focus:border-[#3E5A1E]" placeholder="যেমন: বিকেলে ফোন দেবেন" />
                </label>
              </div>

              <dl className="mt-6 rounded-2xl bg-[#FBF7EF] p-5 space-y-2 text-[#2A2A1C]/85">
                <div className="flex justify-between"><dt>পণ্যের দাম ({bn(jars)} জার)</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
                <div className="flex justify-between gap-4"><dt>ডেলিভারি চার্জ</dt><dd className="font-semibold text-right">{delivery === null ? 'ফোনে কনফার্মের সময় জানানো হবে' : taka(delivery)}</dd></div>
                <div className="flex justify-between pt-2 border-t border-[#2A2A1C]/10 text-lg"><dt className="font-bold">মোট</dt><dd className="font-bold text-[#22220F]">{taka(total)}{delivery === null ? ' + ডেলিভারি' : ''}</dd></div>
              </dl>

              {error && <p className="mt-4 rounded-xl bg-red-50 text-red-700 px-4 py-3 text-sm font-semibold" role="alert">{error}</p>}

              <button type="submit" disabled={submitting}
                className="mt-6 w-full bg-[#B45309] hover:bg-[#9A4708] active:scale-[0.99] disabled:opacity-70 text-white text-lg font-bold py-4 rounded-2xl shadow-lg shadow-[#B45309]/20 transition flex items-center justify-center gap-2">
                {submitting ? <><Loader2 size={20} className="animate-spin" /> অর্ডার পাঠানো হচ্ছে…</> : 'অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি'}
              </button>
              <p className="mt-3 text-center text-sm text-[#2A2A1C]/60">অথবা কল করুন <a href={`tel:${PHONE_TEL}`} className="font-semibold text-[#3E5A1E] underline-offset-2 hover:underline">{PHONE_DISPLAY}</a></p>
            </form>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-5 py-14 md:py-20">
        <h2 className="font-display text-3xl font-bold text-[#22220F]">সাধারণ প্রশ্ন</h2>
        <div className="mt-6 divide-y divide-[#2A2A1C]/10 border-y border-[#2A2A1C]/10">
          {[
            ['টাকা কীভাবে দেব?', 'ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে ডেলিভারি দেওয়া ব্যক্তির কাছে টাকা দেবেন।'],
            ['অর্ডার কীভাবে নিশ্চিত হয়?', 'অর্ডার করার পর আহরোণ থেকে আপনাকে ফোন করে ঠিকানা আর পরিমাণ মিলিয়ে নেওয়া হবে।'],
            ['এটা কি ওষুধ?', 'না। এটি প্রাকৃতিক উপাদানে বানানো একটি আচার, কোনো ওষুধ নয়।'],
            ['আরও কিছু জানার থাকলে?', `WhatsApp বা ফোনে ${PHONE_DISPLAY} নম্বরে যোগাযোগ করুন।`],
          ].map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="cursor-pointer list-none flex justify-between items-center gap-4 font-bold text-lg text-[#22220F]">
                {q}<span className="text-2xl leading-none text-[#3E5A1E] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-[#2A2A1C]/75 leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#2A2A1C]/10">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row gap-3 justify-between text-sm text-[#2A2A1C]/65">
          <p>© ২০২৬ আহরোণ (Ahoroon) · <a href="/" className="hover:text-[#3E5A1E]">ahoroon.com</a></p>
          <p><a href="/privacy-policy" className="hover:text-[#3E5A1E]">প্রাইভেসি পলিসি</a> · <a href="/refund-policy" className="hover:text-[#3E5A1E]">রিফান্ড পলিসি</a></p>
        </div>
      </footer>

      {/* Mobile sticky action bar */}
      {!orderId && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur border-t border-[#2A2A1C]/10 px-4 py-3 flex gap-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <a href={`tel:${PHONE_TEL}`} className="w-14 shrink-0 rounded-2xl border-2 border-[#3E5A1E]/25 text-[#3E5A1E] flex items-center justify-center" aria-label="কল করুন"><Phone size={22} /></a>
          <button onClick={goToOrder} className="flex-1 bg-[#B45309] active:scale-[0.99] text-white font-bold text-lg rounded-2xl py-3.5">
            অর্ডার করুন · {taka(PRODUCT.jarPrice)}
          </button>
        </div>
      )}
    </div>
  );
}
