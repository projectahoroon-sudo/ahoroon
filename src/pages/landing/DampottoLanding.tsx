import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { notifyShop, rememberOrder, normalizeBdPhone } from '../../lib/lastOrder';
import { auth, db } from '../../lib/firebase';
import { initMetaPixel, trackPixel } from '../../lib/metaPixel';
import { initAnalytics, trackPageView, gaEvent } from '../../lib/analytics';
import { DELIVERY_AREA_LABEL, deliveryFee, type DeliveryArea } from '../../lib/delivery';
import { Phone, MessageCircle, Minus, Plus, ShieldCheck, Truck, Leaf, Sun, Flame, Snowflake, Hand, CheckCircle2, AlertTriangle, Loader2, Heart } from 'lucide-react';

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
  const submittingRef = useRef(false);
  const formRef = useRef<HTMLElement>(null);

  const subtotal = jars * PRODUCT.jarPrice;
  const parcelKg = (jars * PRODUCT.jarGrams) / 1000;
  const delivery: number | null = deliveryFee(area, parcelKg);
  const total = subtotal + (delivery ?? 0);

  useEffect(() => {
    document.title = 'দাম্পত্য আচার — দাম্পত্যে ফিরুক উষ্ণতা | আহরোণ';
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
    if (submittingRef.current) return;
    setError('');
    const cleanPhone = normalizeBdPhone(phone);
    if (name.trim().length < 2) return setError('আপনার নাম লিখুন।');
    if (!cleanPhone) return setError('সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।');
    if (address.trim().length < 8) return setError('পুরো ঠিকানা লিখুন (বাসা/রোড, এলাকা, থানা, জেলা)।');

    submittingRef.current = true;
    setSubmitting(true);
    const slowTimer = window.setTimeout(() => setError('ইন্টারনেট একটু ধীর, অর্ডার পাঠানো হচ্ছে। পাতাটি বন্ধ করবেন না। বেশি দেরি হলে কল করুন ' + PHONE_DISPLAY + '।'), 10000);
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
          name: name.trim().slice(0, 200),
          phone: cleanPhone,
          address: address.trim().slice(0, 1000),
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
      void notifyShop(ref.id, orderData);
      rememberOrder(ref.id, orderData);

      trackPixel('Purchase', { content_ids: [PRODUCT.id], content_name: PRODUCT.name, content_type: 'product', value: total, currency: 'BDT', num_items: jars }, ref.id);
      gaEvent('purchase', { transaction_id: ref.id, value: total, currency: 'BDT', shipping: delivery, items: [{ item_id: PRODUCT.id, item_name: PRODUCT.name, quantity: jars, price: PRODUCT.jarPrice }] });
      setError('');
      setOrderId(ref.id);
      requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      console.error('Landing order failed', err);
      setError('অর্ডারটি পাঠানো যায়নি। আবার চেষ্টা করুন, অথবা সরাসরি কল করুন ' + PHONE_DISPLAY + '।');
    } finally {
      window.clearTimeout(slowTimer);
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const steps = useMemo(() => ([
    { icon: Leaf, title: 'শেকড়, ফুল, পাতা ও বীজ বাছাই', text: 'ভেষজ গাছের শেকড়, ফুল, পাতা আর বীজ আহরোণের নিজস্ব তত্ত্বাবধানে সংগ্রহ করে ভালো করে ধুয়ে নেওয়া হয়।' },
    { icon: Sun, title: 'কড়া রোদে শুকানো', text: 'সব উপাদান রোদে শুকিয়ে কড়কড়া করা হয়। কিছু বীজ ভিজিয়ে খোসা ছাড়িয়ে আবার শুকাতে হয়।' },
    { icon: Hand, title: 'পাটায় বাটা ও গুঁড়ো', text: 'কিছু উপাদান আলাদা করে জ্বাল দেওয়া হয়, কিছু পাটায় বাটা বা গুঁড়ো করা হয়।' },
    { icon: Flame, title: 'ঘি, মধু ও দুধে ধীরে জ্বাল', text: 'খাঁটি দুধের ঘি, বনের কাঁচা মধু আর গরুর খাঁটি দুধের সঙ্গে মিশিয়ে ধীরে ধীরে লম্বা সময় জ্বাল দেওয়া হয়।' },
    { icon: Snowflake, title: 'ঠান্ডা করে কাচের জারে', text: 'দীর্ঘ সময় ঠান্ডা করে তারপর কাচের জারে ভরে সংরক্ষণ করা হয়।' },
  ]), []);

  return (
    <div className="min-h-screen bg-[#FBF5EC] font-sans text-[#2A1A16] pb-24 md:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#4A1418]/10 bg-[#FBF5EC]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <a href="/" aria-label="আহরোণ — হোম"><img src="/brand/logo.webp" alt="আহরোণ" width={140} height={47} className="h-9 w-auto md:h-10" /></a>
          <div className="flex items-center gap-2">
            <a href={`tel:${PHONE_TEL}`} className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[#4A1418] hover:bg-[#4A1418]/5 sm:flex"><Phone size={16} /> {PHONE_DISPLAY}</a>
            <button onClick={goToOrder} className="rounded-full bg-[#4A1418] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#2E0B0E]">অর্ডার করুন</button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#2E0B0E] text-white">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[520px] w-[520px] rounded-full bg-[#D9A441]/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-[420px] w-[420px] rounded-full bg-[#7A2329]/40 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-[1.1fr_0.9fr] md:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/40 px-3.5 py-1.5 text-sm font-semibold text-[#E9C46A]"><Heart size={15} fill="currentColor" /> শুধু বিবাহিত প্রাপ্তবয়স্কদের জন্য</p>
            <h1 className="mt-5 font-heritage text-[44px] font-semibold leading-[1.15] text-white md:text-7xl">দাম্পত্য আচার</h1>
            <p className="mt-3 font-heritage text-2xl leading-snug text-[#E9C46A] md:text-3xl">দাম্পত্যে ফিরুক আগের সেই উষ্ণতা</p>
            <p className="mt-5 max-w-[36ch] text-lg leading-relaxed text-white/85">
              স্বামী-স্ত্রীর একান্ত রাতের পাতে পুরোনো দিনের এক বিশেষ আচার। দাদি-নানিরা যেমন যত্ন করে বয়মে তুলে রাখতেন — পাহাড়ি কালোজিরা, ভেষজ গাছের শেকড়-বীজ, বনের কাঁচা মধু আর খাঁটি ঘিয়ে সেই ধারায় হাতে বানানো।
            </p>
            <div className="mt-7 flex items-end gap-3">
              <span className="font-display text-4xl font-bold text-white">{taka(PRODUCT.jarPrice)}</span>
              <span className="pb-1 text-white/70">{bn(PRODUCT.jarGrams)} গ্রামের কাচের জার</span>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button onClick={goToOrder} className="rounded-full bg-[#D9A441] px-8 py-4 text-lg font-bold text-[#2E0B0E] shadow-[0_14px_30px_-12px_rgba(217,164,65,0.7)] transition hover:bg-[#E9B655] active:scale-[0.98]">
                এখনই অর্ডার করুন
              </button>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-4 font-bold text-white transition hover:bg-white/10">
                <MessageCircle size={20} /> WhatsApp-এ জিজ্ঞেস করুন
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/75">
              <li className="flex items-center gap-1.5"><Truck size={16} className="text-[#E9C46A]" /> ক্যাশ অন ডেলিভারি</li>
              <li className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-[#E9C46A]" /> কৃত্রিম রং ও প্রিজারভেটিভ ছাড়া</li>
              <li className="flex items-center gap-1.5"><Leaf size={16} className="text-[#E9C46A]" /> ছোট ব্যাচে হাতে বানানো</li>
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-sm md:mr-0">
            <div className="overflow-hidden rounded-[999px_999px_2rem_2rem] ring-8 ring-[#D9A441]/25">
              <img src={`${IMG}/meherun-jar-526.webp`} width={526} height={701} sizes="(min-width: 768px) 380px, 85vw"
                alt="হাতে দাম্পত্য আচারের জার নিয়ে আহরোণের প্রতিষ্ঠাতা মেহেরুন নেছা শাহেলী" fetchPriority="high" className="aspect-[3/4] w-full object-cover" />
            </div>
            <div className="absolute -bottom-5 -left-4 rounded-2xl bg-[#FBF5EC] px-4 py-3 text-[#2A1A16] shadow-2xl sm:-left-8">
              <p className="text-xs font-semibold text-[#7A2329]">উপাদান</p>
              <p className="font-heritage text-[15px] font-semibold leading-snug">কালোজিরা · শেকড় · বীজ<br />কাঁচা মধু · খাঁটি ঘি</p>
            </div>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <div className="relative">
          <img src={`${IMG}/couple-1280.webp`} srcSet={`${IMG}/couple-640.webp 640w, ${IMG}/couple-1280.webp 1280w`} sizes="(min-width: 768px) 50vw, 92vw"
            width={1280} height={720} loading="lazy" alt="হাসিখুশি এক বাঙালি দম্পতির ইলাস্ট্রেশন" className="aspect-video w-full rounded-[2rem] object-cover shadow-[0_40px_80px_-40px_rgba(74,20,24,0.6)]" />
        </div>
        <div>
          <Ornament />
          <h2 className="mt-4 font-heritage text-3xl font-semibold leading-snug text-[#4A1418] md:text-[40px]">বিয়ের সাত বছর পেরোলে কি ভালোবাসা ফিকে হয়ে যায়?</h2>
          <p className="mt-5 text-lg leading-[1.85] text-[#2A1A16]/80">
            বিয়ের সাত বছর পর তানিয়া হঠাৎ খেয়াল করলেন, স্বামী নজরুল যেন বদলে গেছেন — অল্পতেই খিটখিটে, ক্লান্ত। আগের সেই আদর, আবেগ আর খুনসুটি যেন কোথায় হারিয়ে গেছে, দুজনের মাঝে জমেছে দূরত্বের পাহাড়।
          </p>
          <p className="mt-4 text-lg leading-[1.85] text-[#2A1A16]/80">
            দাম্পত্যের স্বাভাবিক নিয়ম হলো ভালোবেসে কাছে আসা। কিন্তু অফিসের চাপ, তাড়াহুড়োর খাবার আর রাত জেগে মোবাইল — এসবের ভিড়ে দুজনের একান্ত সময়টাই সবার আগে হারিয়ে যায়। অথচ একটু যত্ন, একটু ভালো খাবার আর একসঙ্গে কাটানো সময়ই দাম্পত্যকে আবার উষ্ণ করে তোলে।
          </p>
          <p className="mt-4 text-lg font-semibold leading-[1.85] text-[#4A1418]">আমাদের পূর্বপুরুষেরা দাম্পত্যের যত্ন শুরু করতেন রান্নাঘর থেকেই — ঘি, মধু, কালোজিরা আর বাছাই করা শেকড়-বীজে বানানো বিশেষ আচার থাকত আলাদা বয়মে, শুধু ঘরের কর্তা-গিন্নির জন্য। দাম্পত্য আচার সেই ধারারই রেসিপি।</p>
        </div>
      </section>

      {/* For whom */}
      <section className="bg-[#F1E6D4]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <h2 className="text-center font-heritage text-3xl font-semibold text-[#4A1418] md:text-[40px]">দাম্পত্য আচার আপনার জন্য, যদি…</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['ব্যস্ত দিনের শেষে', 'সারাদিনের ছোটাছুটির পর রাতের খাবারে চান একটু ঘরোয়া, যত্নের ছোঁয়া।'],
              ['দুজনের একান্ত সময়', 'স্বামী-স্ত্রীর একসঙ্গে কাটানো রাতগুলোকে আবার বিশেষ করে তুলতে চান।'],
              ['পুরোনো দিনের স্বাদ', 'দাদি-নানিদের হাতের সেই ঐতিহ্যবাহী ভেষজ আচারের স্বাদ খুঁজছেন।'],
              ['প্রকৃতির উপাদান', 'কৃত্রিম রং বা প্রিজারভেটিভ নয় — প্রকৃতির উপাদানে বানানো খাবারে ভরসা রাখেন।'],
            ].map(([t, d], i) => (
              <div key={t} className="rounded-3xl bg-[#FBF5EC] p-6 ring-1 ring-[#4A1418]/10">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4A1418] font-heritage text-lg font-semibold text-[#E9C46A]">{bn(i + 1)}</span>
                <h3 className="mt-4 font-display text-xl font-bold text-[#2A1A16]">{t}</h3>
                <p className="mt-2 leading-relaxed text-[#2A1A16]/75">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ingredients */}
      <section className="bg-[#2E0B0E] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1fr_1fr] md:py-24">
          <div>
            <Ornament light />
            <h2 className="mt-4 font-heritage text-3xl font-semibold leading-snug text-white md:text-[40px]">যা দিয়ে তৈরি</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/80">পাহাড় আর বন থেকে বাছাই করা গাছগাছালির শেকড়, বীজ আর বাদাম — সঙ্গে খাঁটি ঘি, দুধ আর বনের কাঁচা মধু। দাদি-নানিদের আমলের সেই চেনা উপাদান।</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                ['পাহাড়ি কালোজিরা', 'যুগ যুগ ধরে বাঙালির রান্নাঘরে কদর পাওয়া বীজ।'],
                ['ভেষজ গাছের শেকড়', 'শেকড়, ফুল, পাতা — রোদে শুকিয়ে পাটায় বাটা।'],
                ['বীজ ও বাদাম', 'বাছাই করা বীজ আর বাদাম, ভিজিয়ে খোসা ছাড়ানো।'],
                ['বনের কাঁচা মধু', 'পাহাড়ি বনের কাঁচা মধু, আচারে আনে মোলায়েম মিষ্টতা।'],
                ['খাঁটি দুধের ঘি ও দুধ', 'গরুর খাঁটি দুধ আর নিজস্ব ঘিয়ে জ্বাল দেওয়া।'],
                ['পাহাড়ি মশলা', 'স্বাদ আর উষ্ণতার জন্য।'],
              ].map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <h3 className="font-display text-lg font-bold text-[#E9C46A]">{t}</h3>
                  <p className="mt-1 text-[15px] text-white/75">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <img src={`${IMG}/ingredients-1280.webp`} srcSet={`${IMG}/ingredients-640.webp 384w, ${IMG}/ingredients-1280.webp 576w`} sizes="(min-width: 768px) 50vw, 92vw"
            width={576} height={720} loading="lazy" alt="কালোজিরা, শেকড়, মধু, ঘি ও বীজ — দাম্পত্য আচারের উপাদান" className="mx-auto aspect-[4/5] w-full max-w-md rounded-[2rem] object-cover md:mr-0" />
        </div>
      </section>

      {/* Customer words */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1fr]">
          <div>
            <Ornament />
            <h2 className="mt-4 font-heritage text-3xl font-semibold leading-snug text-[#4A1418] md:text-[40px]">যাঁরা খেয়েছেন, তাঁরা যা বলছেন</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#2A1A16]/75">একজন গ্রাহকের সঙ্গে WhatsApp কথোপকথনের অংশ। গোপনীয়তার জন্য নাম দেখানো হয়নি।</p>
            <p className="mt-3 text-sm text-[#2A1A16]/55">ব্যক্তিভেদে অভিজ্ঞতা ভিন্ন হতে পারে।</p>
          </div>
          <div className="rounded-[2rem] bg-[#EAE1D3] p-4 shadow-inner sm:p-6" aria-label="গ্রাহকের সঙ্গে WhatsApp কথোপকথন">
            {[
              ['in', 'আমি অলরেডি একটা নিয়েছি, এটা শেষ হলে আবার নিব।'],
              ['out', 'আলহামদুলিল্লাহ!'],
              ['in', 'হুম, আমি কিছুদিন পরে আরও একটা নিব।'],
            ].map(([who, t], i) => (
              <p key={i} className={`mb-2.5 max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm ${who === 'in' ? 'rounded-tl-sm bg-white' : 'ml-auto rounded-tr-sm bg-[#D9FDD3]'}`}>{t}</p>
            ))}
          </div>
        </div>
      </section>

      {/* How it's made */}
      <section className="bg-[#F1E6D4]">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-16 md:grid-cols-[0.9fr_1.1fr] md:gap-14 md:py-24">
          <img src={`${IMG}/jar-open-960.webp`} srcSet={`${IMG}/jar-open-480.webp 480w, ${IMG}/jar-open-960.webp 960w`} sizes="(min-width: 768px) 40vw, 90vw"
            width={960} height={1280} loading="lazy" alt="খোলা জারে গাঢ় রঙের ঘন দাম্পত্য আচার" className="mx-auto aspect-[3/4] w-full max-w-md rounded-[2rem] object-cover md:sticky md:top-24" />
          <div>
            <h2 className="font-heritage text-3xl font-semibold text-[#4A1418] md:text-[40px]">যেভাবে বানানো হয়</h2>
            <p className="mt-3 text-lg text-[#2A1A16]/75">খুব সময়সাপেক্ষ কাজ — প্রতিটি ধাপ হাতে, ধৈর্য নিয়ে করা হয়।</p>
            <ol className="mt-8 space-y-6">
              {steps.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#4A1418] text-[#E9C46A]"><Icon size={22} /></span>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#2A1A16]">{title}</h3>
                    <p className="mt-1 leading-relaxed text-[#2A1A16]/75">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Maker */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
        <figure>
          <img src={`${IMG}/tv-meherun-960.webp`} width={960} height={540} loading="lazy" alt="টিভি টকশোতে দাম্পত্য আচার নিয়ে কথা বলছেন মেহেরুন নেছা শাহেলী"
            className="aspect-video w-full rounded-[2rem] object-cover ring-8 ring-[#D9A441]/20" />
          <figcaption className="mt-3 text-sm text-[#2A1A16]/60">টিভি টকশোতে দাম্পত্য আচারের গল্প বলছেন মেহেরুন নেছা শাহেলী</figcaption>
        </figure>
        <div>
          <Ornament />
          <h2 className="mt-4 font-heritage text-3xl font-semibold text-[#4A1418] md:text-[40px]">যিনি নিজ হাতে বানান</h2>
          <p className="mt-5 text-lg leading-[1.85] text-[#2A1A16]/80">
            আহরোণের প্রতিষ্ঠাতা মেহেরুন নেছা শাহেলী ইংরেজি সাহিত্যে স্নাতকোত্তর শেষ করে শিক্ষকতা করতেন। প্রায় সাত বছর আগে সেই জীবন ছেড়ে প্রান্তিক কৃষক ও কারিগরদের সঙ্গে কাজ শুরু করেন — বাংলার আদি খাবার আর ভেষজ ঐতিহ্য ফিরিয়ে আনতে।
          </p>
          <blockquote className="mt-6 border-l-4 border-[#D9A441] pl-5 font-heritage text-xl leading-relaxed text-[#4A1418]">
            “প্রতিটি উপাদান একদম রুট প্রান্ত থেকে নিজেরা সংগ্রহ করি — একদম ‘র’ আকারে। তাই দাম্পত্য আচার আলাদা।”
          </blockquote>
          <p className="mt-6 text-[15px] text-[#2A1A16]/70">তাঁর উদ্যোগ নিয়ে প্রতিবেদন ছেপেছে প্রথম আলো।</p>
        </div>
      </section>

      {/* How to eat + caution */}
      <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-16 md:grid-cols-2 md:pb-24">
        <div className="rounded-[1.75rem] bg-white p-7 ring-1 ring-[#4A1418]/10">
          <h2 className="font-display text-2xl font-bold text-[#2A1A16] md:text-3xl">কীভাবে খাবেন</h2>
          <p className="mt-4 text-lg leading-relaxed text-[#2A1A16]/80">সপ্তাহে ২–৩ দিন, রাতে ভরা পেটে, আধা চা-চামচ করে খান। ২৫০ গ্রামের এক জারে প্রায় এক মাস চলে।</p>
          <p className="mt-3 text-[#2A1A16]/70">সঙ্গে পর্যাপ্ত ঘুম, প্রোটিনসমৃদ্ধ খাবার আর মানসিক প্রশান্তি রাখুন।</p>
        </div>
        <div className="rounded-[1.75rem] bg-[#FFF4E2] p-7 ring-1 ring-[#B45309]/25">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-[#2A1A16] md:text-3xl"><AlertTriangle size={24} className="text-[#B45309]" /> সতর্কতা</h2>
          <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-relaxed text-[#2A1A16]/80">
            <li>শুধু বিবাহিত প্রাপ্তবয়স্কদের জন্য; শিশু ও কিশোরদের দেবেন না।</li>
            <li>উচ্চ রক্তচাপ, হৃদরোগ, ডায়াবেটিস বা দীর্ঘমেয়াদি অসুখ থাকলে, অথবা নিয়মিত কোনো ওষুধ খেলে, খাওয়ার আগে চিকিৎসকের পরামর্শ নিন।</li>
            <li>এটি একটি খাবার (ভেষজ আচার), কোনো ওষুধ নয়; কোনো রোগের চিকিৎসার বিকল্প হিসেবে খাবেন না।</li>
          </ul>
        </div>
      </section>

      {/* Order */}
      <section ref={formRef} id="order" className="scroll-mt-16 bg-[#2E0B0E]">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          {orderId ? (
            <div className="rounded-[2rem] bg-white p-8 text-center md:p-10" role="status">
              <CheckCircle2 size={56} className="mx-auto text-[#3E5A1E]" />
              <h2 className="mt-4 font-display text-3xl font-bold text-[#2A1A16]">ধন্যবাদ, আপনার অর্ডার পেয়েছি!</h2>
              <p className="mt-3 text-lg text-[#2A1A16]/80">আমাদের প্রতিনিধি শীঘ্রই আপনাকে ফোন করে অর্ডারটি নিশ্চিত করবেন।</p>
              <p className="mt-5 text-sm text-[#2A1A16]/60">অর্ডার নম্বর</p>
              <p className="break-all font-mono text-lg font-bold text-[#2A1A16]">{orderId}</p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <a href={`/order-tracking/${orderId}`} className="rounded-full bg-[#4A1418] px-6 py-3.5 font-bold text-white transition hover:bg-[#2E0B0E]">অর্ডার ট্র্যাক করুন</a>
                <a href="/" className="rounded-full border-2 border-[#2A1A16]/15 px-6 py-3.5 font-bold transition hover:border-[#2A1A16]/40">আহরোণের আরও পণ্য দেখুন</a>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="rounded-[2rem] bg-white p-6 md:p-10" noValidate>
              <h2 className="font-heritage text-3xl font-semibold text-[#4A1418] md:text-4xl">অর্ডার করুন</h2>
              <p className="mt-2 text-[#2A1A16]/70">তথ্য দিয়ে অর্ডার কনফার্ম করুন। পণ্য হাতে পেয়ে টাকা দেবেন।</p>

              <div className="mt-7 flex items-center justify-between gap-4 rounded-2xl bg-[#FBF5EC] p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img src={`${IMG}/jar-2-480.webp`} width={56} height={75} alt="" className="h-[75px] w-14 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <p className="font-bold text-[#2A1A16]">{PRODUCT.name}</p>
                    <p className="text-sm text-[#2A1A16]/70">{bn(PRODUCT.jarGrams)} গ্রাম জার · {taka(PRODUCT.jarPrice)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1" aria-label="জারের সংখ্যা">
                  <button type="button" onClick={() => setJars(j => Math.max(1, j - 1))} disabled={jars <= 1} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2A1A16]/15 hover:bg-white disabled:opacity-40" aria-label="কমান"><Minus size={18} /></button>
                  <span className="w-9 text-center text-lg font-bold" aria-live="polite">{bn(jars)}</span>
                  <button type="button" onClick={() => setJars(j => Math.min(PRODUCT.maxJars, j + 1))} disabled={jars >= PRODUCT.maxJars} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2A1A16]/15 hover:bg-white disabled:opacity-40" aria-label="বাড়ান"><Plus size={18} /></button>
                </div>
              </div>

              <div className="mt-6 grid gap-4">
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">আপনার নাম</span>
                  <input value={name} onChange={e => { setName(e.target.value); onFirstInput(); }} autoComplete="name" required className={INPUT} placeholder="নাম লিখুন" />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">মোবাইল নম্বর</span>
                  <input value={phone} onChange={e => { setPhone(e.target.value); onFirstInput(); }} type="tel" inputMode="tel" autoComplete="tel" required className={INPUT} placeholder="01XXXXXXXXX" />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">পূর্ণ ঠিকানা</span>
                  <textarea value={address} onChange={e => { setAddress(e.target.value); onFirstInput(); }} autoComplete="street-address" required rows={3} className={`${INPUT} h-auto resize-none py-3`} placeholder="বাসা/রোড, এলাকা, থানা, জেলা" />
                </label>
                <fieldset className="grid gap-2">
                  <legend className="mb-1.5 text-sm font-semibold">ডেলিভারি এলাকা</legend>
                  <div className="grid grid-cols-2 gap-3">
                    {(Object.keys(DELIVERY_AREA_LABEL) as Area[]).map(val => (
                      <label key={val} className={`flex h-12 cursor-pointer items-center gap-2 rounded-xl border px-4 transition ${area === val ? 'border-[#4A1418] bg-[#4A1418]/5 ring-1 ring-[#4A1418]' : 'border-[#2A1A16]/20 hover:border-[#2A1A16]/40'}`}>
                        <input type="radio" name="area" value={val} checked={area === val} onChange={() => setArea(val)} className="accent-[#4A1418]" />
                        <span className="text-sm font-medium">{DELIVERY_AREA_LABEL[val]} · {taka(deliveryFee(val, parcelKg))}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="grid gap-1.5">
                  <span className="text-sm font-semibold">কিছু বলার থাকলে (ঐচ্ছিক)</span>
                  <input value={note} onChange={e => setNote(e.target.value)} className={INPUT} placeholder="যেমন: বিকেলে ফোন দেবেন" />
                </label>
              </div>

              <dl className="mt-6 space-y-2 rounded-2xl bg-[#FBF5EC] p-5 text-[#2A1A16]/85">
                <div className="flex justify-between"><dt>পণ্যের দাম ({bn(jars)} জার)</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
                <div className="flex justify-between gap-4"><dt>ডেলিভারি চার্জ</dt><dd className="text-right font-semibold">{delivery === null ? 'ফোনে জানানো হবে' : taka(delivery)}</dd></div>
                <div className="flex justify-between border-t border-[#2A1A16]/10 pt-2 text-lg"><dt className="font-bold">মোট</dt><dd className="font-bold text-[#2A1A16]">{taka(total)}</dd></div>
              </dl>

              {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}

              <button type="submit" disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#4A1418] py-4 text-lg font-bold text-white shadow-lg shadow-[#4A1418]/25 transition hover:bg-[#2E0B0E] active:scale-[0.99] disabled:opacity-70">
                {submitting ? <><Loader2 size={20} className="animate-spin" /> অর্ডার পাঠানো হচ্ছে…</> : 'অর্ডার কনফার্ম করুন — ক্যাশ অন ডেলিভারি'}
              </button>
              <p className="mt-3 text-center text-sm text-[#2A1A16]/60">অথবা কল করুন <a href={`tel:${PHONE_TEL}`} className="font-semibold text-[#4A1418] underline-offset-2 hover:underline">{PHONE_DISPLAY}</a></p>
            </form>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-14 md:py-20">
        <h2 className="font-heritage text-3xl font-semibold text-[#4A1418]">সাধারণ প্রশ্ন</h2>
        <div className="mt-6 divide-y divide-[#2A1A16]/10 border-y border-[#2A1A16]/10">
          {[
            ['কারা খাবেন?', 'বিবাহিত প্রাপ্তবয়স্ক পুরুষদের কথা ভেবে এই আচার বানানো। অসুখ থাকলে বা নিয়মিত ওষুধ খেলে আগে চিকিৎসকের পরামর্শ নিন।'],
            ['কীভাবে খাব, এক জারে কতদিন চলে?', 'সপ্তাহে ২–৩ দিন রাতে ভরা পেটে আধা চা-চামচ করে। ২৫০ গ্রামের এক জারে প্রায় এক মাস চলে।'],
            ['টাকা কীভাবে দেব?', 'ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে ডেলিভারি দেওয়া ব্যক্তির কাছে টাকা দেবেন।'],
            ['অর্ডার কীভাবে নিশ্চিত হয়?', 'অর্ডার করার পর আহরোণ থেকে আপনাকে ফোন করে ঠিকানা আর পরিমাণ মিলিয়ে নেওয়া হবে।'],
            ['এটা কি ওষুধ?', 'না। এটি প্রাকৃতিক উপাদানে বানানো একটি ভেষজ আচার — খাবার, কোনো ওষুধ নয়।'],
            ['ডেলিভারিতে কি গোপনীয়তা রক্ষা করা হয়?', 'হ্যাঁ, অবশ্যই। আপনার ব্যক্তিগত বিষয়ের প্রতি আমরা পূর্ণ সম্মান রাখি। অর্ডার থেকে ডেলিভারি পর্যন্ত আপনার তথ্য কারও সঙ্গে শেয়ার করা হয় না, আর পণ্যটি সর্বোচ্চ গোপনীয়তা রক্ষা করে যত্নের সঙ্গে প্যাক করে সরাসরি আপনার হাতে পৌঁছে দেওয়া হয়।'],
          ].map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold text-[#2A1A16]">
                {q}<span className="text-2xl leading-none text-[#4A1418] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 leading-relaxed text-[#2A1A16]/75">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#2A1A16]/10">
        <p className="mx-auto max-w-6xl px-5 pt-7 text-center font-heritage text-[15px] leading-relaxed text-[#4A1418] sm:text-base">বাংলার হারিয়ে যাওয়া আদি খাদ্য পুনরুদ্ধারের উদ্যোগ,<br className="sm:hidden" /> সঠিক তথ্যে জনসচেতনতার অঙ্গীকার</p>
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-5 py-8 text-sm text-[#2A1A16]/65 sm:flex-row">
          <p>© ২০২৬ আহরোণ (Ahoroon) · <a href="/" className="hover:text-[#4A1418]">ahoroon.com</a></p>
          <p><a href="/privacy-policy" className="hover:text-[#4A1418]">গোপনীয়তা নীতিমালা</a> · <a href="/refund-policy" className="hover:text-[#4A1418]">রিটার্ন নীতিমালা</a></p>
        </div>
      </footer>

      {/* Mobile sticky action bar */}
      {!orderId && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex gap-3 border-t border-[#2A1A16]/10 bg-white/95 px-4 py-3 backdrop-blur md:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <a href={`tel:${PHONE_TEL}`} className="flex w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#4A1418]/25 text-[#4A1418]" aria-label="কল করুন"><Phone size={22} /></a>
          <button onClick={goToOrder} className="flex-1 rounded-full bg-[#4A1418] py-3.5 text-lg font-bold text-white active:scale-[0.99]">
            অর্ডার করুন · {taka(PRODUCT.jarPrice)}
          </button>
        </div>
      )}
    </div>
  );
}

const INPUT = 'h-12 rounded-xl border border-[#2A1A16]/20 bg-white px-4 focus:border-[#4A1418] focus:outline-none focus:ring-2 focus:ring-[#4A1418]/30';

/** Small alpana-style ornament used above section titles. */
function Ornament({ light = false }: { light?: boolean }) {
  const c = light ? '#E9C46A' : '#B7832F';
  return (
    <svg width="96" height="20" viewBox="0 0 96 20" aria-hidden="true">
      <path d="M2 10h30M64 10h30" stroke={c} strokeWidth="1.5" strokeLinecap="round" />
      <g fill="none" stroke={c} strokeWidth="1.5">
        <path d="M48 2c3 4 3 12 0 16c-3-4-3-12 0-16z" />
        <path d="M40 10c4-3 12-3 16 0c-4 3-12 3-16 0z" />
      </g>
      <circle cx="48" cy="10" r="2" fill={c} />
      <circle cx="35" cy="10" r="1.5" fill={c} />
      <circle cx="61" cy="10" r="1.5" fill={c} />
    </svg>
  );
}
