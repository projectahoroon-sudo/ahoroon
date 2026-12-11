import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowRight, Truck, HandCoins, Sprout, Phone, Mountain, Wheat, Droplets, Flower2, Play, X, Newspaper } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { storeService } from '../services/storeService';
import { adminService } from '../services/adminService';
import { Product, Category, SliderImage, Producer, PressCoverage } from '../types';
import { CategoryIcon } from '../components/CategoryIcon';
import { categoryImage, categoryShortName, sortCategories } from '../lib/categoryArt';
import { isBuyable, sortForShop, SHOP, toBn } from '../lib/shop';
import { usePageMeta, SITE_URL, DEFAULT_DESCRIPTION } from '../lib/seo';
import { cn } from '../lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;
const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: EASE },
};

function SectionHead({ kicker, title, sub, action }: { kicker?: string; title: string; sub?: string; action?: { to: string; label: string } }) {
  return (
    <div className="mb-7 flex flex-col gap-4 md:mb-9 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {kicker && <p className="eyebrow-rule mb-2">{kicker}</p>}
        <h2 className="font-heritage text-[26px] font-semibold leading-snug text-accent-deep md:text-[38px] md:leading-tight">{title}</h2>
        {sub && <p className="mt-2 text-[15px] leading-relaxed text-slate-600 md:text-base">{sub}</p>}
      </div>
      {action && (
        <Link to={action.to} className="group flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-primary/25 px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white">
          {action.label} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/** Slowly turning round seal — the small "wow" detail of the hero. */
function Seal() {
  const reduce = useReducedMotion();
  return (
    <div className="relative h-28 w-28 md:h-32 md:w-32">
      <motion.svg
        viewBox="0 0 120 120"
        className="absolute inset-0 h-full w-full drop-shadow-lg"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        <defs><path id="sealCircle" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" /></defs>
        <circle cx="60" cy="60" r="59" fill="#FAF6EE" />
        <circle cx="60" cy="60" r="55.5" fill="none" stroke="#0B6335" strokeOpacity=".22" />
        <text fontSize="11" fill="#0B6335" fontFamily="Anek Bangla, sans-serif" fontWeight="600" letterSpacing="1">
          <textPath href="#sealCircle">খাঁটি · নিরাপদ · ঐতিহ্যবাহী · খাঁটি · নিরাপদ · ঐতিহ্যবাহী ·</textPath>
        </text>
      </motion.svg>
      <div className="absolute inset-[25%] flex items-center justify-center rounded-full bg-primary text-center text-[11px] font-semibold leading-[1.3] text-white">
        সরাসরি<br />কৃষকের<br />কাছ থেকে
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="paper-grain relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-honey/15 blur-3xl" />
      <div className="container-site relative grid items-center gap-10 py-10 md:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-20">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <p className="eyebrow-rule mb-4">নিরাপদ খাবারের ঘরোয়া ঠিকানা</p>
          <h1 className="font-heritage text-[34px] font-semibold leading-[1.3] text-accent-deep sm:text-5xl sm:leading-[1.22] lg:text-[56px]">
            মাটির কাছ থেকে{' '}
            <span className="relative inline-block text-primary">
              সরাসরি
              <svg aria-hidden viewBox="0 0 200 12" className="absolute -bottom-1.5 left-0 h-2.5 w-full text-honey" preserveAspectRatio="none"><path d="M2 9 C 50 2, 150 2, 198 8" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            </span>
            <br />আপনার রান্নাঘরে
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-slate-600 md:text-lg">
            পাহাড়ের জুমের চাল, আদি জাতের দেশি ধান, ঘানিতে ভাঙা তেল, চাকের মধু আর ঘরে তৈরি ঐতিহ্যবাহী খাবার — কৃষক ও কারিগরের হাত থেকে সংগ্রহ করে পৌঁছে দিই আপনার দরজায়।
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/category/all" className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(11,99,53,0.8)] transition hover:bg-primary-deep active:scale-[0.98]">
              পণ্য দেখুন <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href={`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent('আসসালামু আলাইকুম, আহরোণ থেকে অর্ডার করতে চাই।')}`} target="_blank" rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-accent-deep ring-1 ring-sand transition hover:ring-primary/40">
              <Phone size={17} className="text-primary" /> WhatsApp-এ অর্ডার
            </a>
          </div>
          <ul className="mt-8 grid max-w-xl grid-cols-1 gap-3 text-[14px] text-slate-700 sm:grid-cols-3">
            {[
              { icon: Sprout, t: 'কৃষক ও কারিগরের কাছ থেকে সরাসরি' },
              { icon: HandCoins, t: 'পণ্য হাতে পেয়ে মূল্য পরিশোধ' },
              { icon: Truck, t: 'ঢাকায় ৳৮০ · সারাদেশে ৳১৩০' },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><I size={17} /></span>
                <span className="leading-snug">{t}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Collage: temple-arch photo + two cards + seal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="relative mx-auto w-full max-w-[500px] pb-6 pl-8 pr-4 sm:pl-12"
        >
          <div className="arch relative aspect-[4/5] overflow-hidden bg-sand shadow-[0_40px_80px_-40px_rgba(7,63,34,0.55)] ring-8 ring-white">
            <img src="/img/home/hero-rice-800.webp" srcSet="/img/home/hero-rice-420.webp 420w, /img/home/hero-rice-800.webp 800w" sizes="(max-width: 640px) 80vw, 440px"
              width={800} height={800} alt="পাহাড়ি জুমের সাদা বিন্নি চাল" fetchPriority="high" className="h-full w-full object-cover" />
          </div>
          <div className="absolute bottom-0 left-0 w-[42%] rounded-3xl bg-white p-1.5 shadow-xl">
            <img src="/img/home/hero-chili-420.webp" width={420} height={420} alt="জুমের পাহাড়ি মরিচের গুড়া" className="aspect-square w-full rounded-[1.2rem] object-cover" />
          </div>
          <div className="absolute right-0 top-[12%] w-[30%] rounded-full bg-white p-1.5 shadow-xl">
            <img src="/img/home/hero-kalijira-420.webp" width={420} height={420} alt="আদি কালিজিরা চাল" className="aspect-square w-full rounded-full object-cover" />
          </div>
          <div className="absolute -right-1 bottom-[16%] hidden sm:block"><Seal /></div>
        </motion.div>
      </div>
    </section>
  );
}

function CategoryRail({ categories }: { categories: Category[] }) {
  return (
    <section className="container-site pt-14 md:pt-20">
      <SectionHead kicker="ক্যাটাগরি" title="কী খুঁজছেন আজ?" action={{ to: '/categories', label: 'সব ক্যাটাগরি' }} />
      {categories.length === 0 ? (
        <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-7 md:gap-4">
          {Array.from({ length: 7 }).map((_, i) => <div key={i} className="arch aspect-[4/5] w-[34%] shrink-0 animate-pulse bg-sand md:w-auto" />)}
        </div>
      ) : (
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-7">
          {categories.map((cat, i) => {
            const img = categoryImage(cat);
            return (
              <motion.div key={cat.id} {...fadeUp} transition={{ ...fadeUp.transition, delay: Math.min(i, 8) * 0.03 }} className="w-[34%] shrink-0 snap-start sm:w-[24%] md:w-auto">
                <Link to={`/category/${cat.id}`} className="group block text-center">
                  <span className="arch mx-auto block aspect-[4/5] overflow-hidden bg-sand ring-1 ring-black/5 transition-shadow group-hover:shadow-[0_16px_30px_-18px_rgba(7,63,34,0.6)]">
                    {img ? (
                      <img src={img} alt="" loading="lazy" width={360} height={360} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-primary"><CategoryIcon name={cat.icon || 'Tag'} size={30} strokeWidth={1.5} /></span>
                    )}
                  </span>
                  <span className="mt-2.5 block text-[14px] font-medium leading-snug text-accent-deep group-hover:text-primary md:text-[15px]">{categoryShortName(cat)}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ProductGrid({ products, loading }: { products: Product[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-[1.25rem] bg-white ring-1 ring-sand">
            <div className="aspect-square rounded-t-[1.25rem] bg-sand" />
            <div className="space-y-2 p-4"><div className="h-4 w-3/4 rounded bg-sand" /><div className="h-5 w-1/3 rounded bg-sand" /></div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {products.map(p => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

function DampottoFeature() {
  return (
    <section className="container-site pt-16 md:pt-24">
      <motion.div {...fadeUp} className="relative grid overflow-hidden rounded-[2rem] bg-primary-deep text-white md:grid-cols-2">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-honey/20 blur-3xl" />
        <div className="relative z-10 p-7 sm:p-10 lg:p-14">
          <span className="inline-block rounded-full bg-honey px-3 py-1 text-xs font-semibold text-accent-deep">নতুন সংযোজন</span>
          <h2 className="mt-4 font-heritage text-3xl font-semibold leading-tight md:text-[42px]">দাম্পত্য আচার</h2>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/85">
            বুনো গাছের শেকড়, বীজ, নির্যাস আর বনের কাঁচা মধু — পুরোনো দিনের ভেষজ ধারায় হাতে বানানো এক বিশেষ আচার।
          </p>
          <p className="mt-5 font-display text-2xl font-semibold text-honey">২৫০ গ্রাম · ৳১,১০০</p>
          <Link to="/dampotto" className="group mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-primary-deep transition hover:bg-honey">
            বিস্তারিত দেখুন ও অর্ডার করুন <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="relative min-h-[280px] md:min-h-full">
          <img src="/lp/dampotto/jar-open-960.webp" srcSet="/lp/dampotto/jar-open-480.webp 480w, /lp/dampotto/jar-open-960.webp 960w" sizes="(max-width: 768px) 100vw, 50vw"
            alt="দাম্পত্য আচারের খোলা জার" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-primary-deep via-transparent to-transparent md:bg-gradient-to-r" />
        </div>
      </motion.div>
    </section>
  );
}

const PILLARS = [
  { icon: Mountain, title: 'পাহাড় ও জুমের ফসল', text: 'পার্বত্য অঞ্চলের জুমে ফলানো লাল, সাদা ও কালো বিন্নি, কাউন আর জালার চাল।' },
  { icon: Wheat, title: 'আদি জাতের দেশি ধান', text: 'হিজলদীঘা, টেপাবোরো, চামারা, বিরই — হারিয়ে যেতে বসা ধানের চাল।' },
  { icon: Droplets, title: 'ঘানিতে ভাঙা তেল', text: 'রিফাইনারি নয় — ঘানিতে ভাঙা দেশি সরিষা, তিল ও কালোজিরার তেল।' },
  { icon: Flower2, title: 'চাকের মধু, খাঁটি গুড়', text: 'চাকের কাঁচা মধু, তালের ও গোলপাতার গুড় — প্রকৃতির নিজের মিষ্টি।' },
];

function Pillars() {
  return (
    <section className="container-site pt-16 md:pt-24">
      <SectionHead kicker="কেন আহরোণ" title="যে খাবার হারিয়ে যাচ্ছিল, তা ফিরিয়ে আনছি" sub="বাজারের ভিড়ে খাঁটি খাবার খুঁজে পাওয়া কঠিন। তাই আমরা নিজেরাই যাই উৎসে — মাটি, পাহাড় আর গ্রামের কারিগরদের কাছে।" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {PILLARS.map(({ icon: I, title, text }, i) => (
          <motion.div key={title} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }} className="rounded-3xl bg-white p-6 ring-1 ring-sand">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-honey/20 text-secondary"><I size={24} strokeWidth={1.7} /></span>
            <h3 className="mt-4 font-display text-lg font-semibold text-accent-deep">{title}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Story({ producer, press }: { producer?: Producer; press?: PressCoverage }) {
  const [open, setOpen] = useState(false);
  const name = producer?.name || 'মেহেরুন নেছা শাহেলী';
  const story = producer?.story || '';
  const paras = story.split('\n').map(s => s.trim()).filter(Boolean);
  const lead = paras[0] || 'ইংরেজি সাহিত্যে পড়াশোনা আর শিক্ষকতার পর মেহেরুন নেছা শাহেলী বেছে নিয়েছেন মাঠের পথ — প্রান্তিক কৃষক ও কারিগরদের কাছ থেকে খাঁটি খাবার সংগ্রহ করে শহরের পরিবারগুলোর কাছে পৌঁছে দেওয়া।';
  const photo = producer?.img && !producer.img.startsWith('data:') ? producer.img : '/img/home/meherun-640.webp';
  return (
    <section className="paper-grain mt-16 md:mt-24">
      <div className="container-site grid items-center gap-12 py-14 md:grid-cols-[0.9fr_1.1fr] md:py-20 lg:gap-16">
        <motion.div {...fadeUp} className="relative mx-auto w-full max-w-sm">
          <div className="arch aspect-[4/5] overflow-hidden bg-sand shadow-[0_40px_80px_-40px_rgba(7,63,34,0.5)] ring-8 ring-white">
            <img src={photo} alt={name} loading="lazy" width={640} height={800} className="h-full w-full object-cover" />
          </div>
          <div className="absolute -bottom-5 right-0 max-w-[75%] rounded-2xl bg-white px-5 py-3.5 shadow-xl ring-1 ring-sand sm:-right-6">
            <p className="font-heritage text-lg font-semibold text-accent-deep">{name}</p>
            <p className="text-sm text-slate-500">প্রতিষ্ঠাতা, আহরোণ</p>
          </div>
        </motion.div>
        <motion.div {...fadeUp}>
          <p className="eyebrow-rule mb-3">যার হাত ধরে আহরোণ</p>
          <h2 className="font-heritage text-[28px] font-semibold leading-snug text-accent-deep md:text-[40px] md:leading-tight">শ্রেণিকক্ষ ছেড়ে মাঠের পথে</h2>
          <p className="mt-5 text-[16px] leading-[1.85] text-slate-700 md:text-[17px]">{lead}</p>
          {press && (
            <figure className="mt-6 flex items-start gap-3 rounded-2xl bg-white/85 p-4 ring-1 ring-sand">
              <Newspaper className="mt-0.5 shrink-0 text-secondary" size={20} />
              <figcaption className="text-[15px] leading-relaxed text-slate-700">
                <span className="font-semibold text-accent-deep">{press.source === 'Prothom Alo' ? 'প্রথম আলো' : press.source}</span>-তে প্রকাশিত প্রতিবেদন: “{press.title}”
              </figcaption>
            </figure>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            {paras.length > 1 && (
              <button onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-deep">পুরো গল্প পড়ুন <ArrowRight size={16} /></button>
            )}
            <Link to="/about" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-accent-deep ring-1 ring-sand hover:ring-primary/40">আমাদের সম্পর্কে</Link>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-accent-deep/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={name}>
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} onClick={e => e.stopPropagation()}
              className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-surface p-7 shadow-2xl md:p-10">
              <button onClick={() => setOpen(false)} className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-sand" aria-label="বন্ধ করুন"><X size={18} /></button>
              <p className="eyebrow-rule mb-2">প্রতিষ্ঠাতার গল্প</p>
              <h3 className="font-heritage text-3xl font-semibold text-accent-deep">{name}</h3>
              <div className="mt-5 space-y-4 text-[16px] leading-[1.85] text-slate-700">
                {paras.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/** YouTube loads only when the visitor presses play — keeps the home page fast. */
function VideoFeature() {
  const [play, setPlay] = useState(false);
  const id = 'IwzzVbuxav0';
  return (
    <section className="container-site pt-16 md:pt-24">
      <SectionHead kicker="গণমাধ্যমে আহরোণ" title="টিভি ও সোশ্যাল মিডিয়ায় আমাদের যাত্রা" />
      <motion.div {...fadeUp} className="relative aspect-video overflow-hidden rounded-[1.75rem] bg-primary-deep ring-1 ring-sand">
        {play ? (
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title="আহরোণ — প্রতিবেদন"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        ) : (
          <button onClick={() => setPlay(true)} className="group absolute inset-0 h-full w-full" aria-label="ভিডিও চালু করুন">
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-[1.02]" />
            <span className="absolute inset-0 bg-gradient-to-t from-primary-deep/85 via-primary-deep/10 to-transparent" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-2xl transition-transform group-hover:scale-105 md:h-20 md:w-20">
              <Play size={28} className="ml-1" fill="currentColor" />
            </span>
            <span className="absolute bottom-4 left-5 right-5 text-left font-heritage text-base font-semibold text-white md:bottom-6 md:left-7 md:text-2xl">আহরোণ ও এর প্রতিষ্ঠাতাকে নিয়ে প্রতিবেদন</span>
          </button>
        )}
      </motion.div>
    </section>
  );
}

function CampaignStrip({ sliders }: { sliders: SliderImage[] }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (sliders.length < 2 || reduce) return;
    const t = setInterval(() => setI(v => (v + 1) % sliders.length), 5000);
    return () => clearInterval(t);
  }, [sliders.length, reduce]);
  if (!sliders.length) return null;
  const s = sliders[Math.min(i, sliders.length - 1)];
  const img = (
    <AnimatePresence mode="wait">
      <motion.img key={s.id} src={s.imageUrl} alt={s.title || 'আহরোণ ক্যাম্পেইন'} loading="lazy"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}
        className="h-full w-full object-cover" />
    </AnimatePresence>
  );
  return (
    <section className="container-site pt-16 md:pt-24">
      <div className="relative aspect-[1200/509] overflow-hidden rounded-[1.75rem] bg-sand ring-1 ring-sand">
        {s.link ? <Link to={s.link} className="block h-full">{img}</Link> : img}
        {sliders.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 backdrop-blur">
            {sliders.map((_, k) => (
              <button key={k} onClick={() => setI(k)} aria-label={`ব্যানার ${toBn(k + 1)}`} className={cn('h-2 rounded-full transition-all', k === i ? 'w-5 bg-white' : 'w-2 bg-white/60')} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sliders, setSliders] = useState<SliderImage[]>([]);
  const [producers, setProducers] = useState<Producer[]>([]);
  const [press, setPress] = useState<PressCoverage[]>([]);
  const [loading, setLoading] = useState(true);

  usePageMeta({
    title: 'আহরোণ (Ahoroon) — বাংলার খাঁটি ও নিরাপদ ঐতিহ্যবাহী খাবার',
    description: DEFAULT_DESCRIPTION,
    path: '/',
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'Organization', name: 'আহরোণ (Ahoroon)', alternateName: 'Ahoroon',
        url: SITE_URL, logo: `${SITE_URL}/brand/icon-512.png`, email: SHOP.email, telephone: SHOP.phoneIntl,
        founder: { '@type': 'Person', name: 'মেহেরুন নেছা শাহেলী' },
        sameAs: [SHOP.facebook],
        address: { '@type': 'PostalAddress', streetAddress: 'Mohammadpur, Bosila', addressLocality: 'Dhaka', postalCode: '1207', addressCountry: 'BD' },
      },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'আহরোণ (Ahoroon)', url: SITE_URL, inLanguage: 'bn-BD' },
    ],
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      const [p, c, s, pr, ps] = await Promise.all([
        storeService.getProducts().catch(() => [] as Product[]),
        storeService.getCategories().catch(() => [] as Category[]),
        adminService.getSliders().catch(() => [] as SliderImage[]),
        adminService.getProducers().catch(() => [] as Producer[]),
        adminService.getPress().catch(() => [] as PressCoverage[]),
      ]);
      if (!alive) return;
      setProducts(p || []);
      setCategories(sortCategories(c || []));
      setSliders([...(s || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
      setProducers(pr || []);
      setPress(ps || []);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  const available = useMemo(() => {
    const buyable = products.filter(isBuyable);
    return [...buyable.filter(p => p.isFeatured), ...buyable.filter(p => !p.isFeatured)].slice(0, 8);
  }, [products]);

  const comingSoon = useMemo(() => sortForShop(products).filter(p => !isBuyable(p)).slice(0, 4), [products]);

  return (
    <div className="pb-20 md:pb-24">
      <Hero />
      <CategoryRail categories={categories} />

      <section className="container-site pt-16 md:pt-24">
        <SectionHead kicker="এখন পাওয়া যাচ্ছে" title="আজই অর্ডার করুন" sub="স্টকে থাকা এই পণ্যগুলো এখনই অর্ডার করা যাবে — মূল্য পরিশোধ পণ্য হাতে পেয়ে।" action={{ to: '/category/all', label: 'সব পণ্য দেখুন' }} />
        <ProductGrid products={available} loading={loading} />
      </section>

      <DampottoFeature />
      <Pillars />
      <Story producer={producers[0]} press={press[0]} />
      <CampaignStrip sliders={sliders} />

      {comingSoon.length > 0 && (
        <section className="container-site pt-16 md:pt-24">
          <SectionHead kicker="শীঘ্রই আসছে" title="মৌসুম এলেই আবার পাওয়া যাবে" sub="এই পণ্যগুলো এখন স্টকে নেই। আগে জানতে চাইলে ফোন বা WhatsApp করুন।" action={{ to: '/category/all', label: 'পুরো তালিকা' }} />
          <ProductGrid products={comingSoon} loading={false} />
        </section>
      )}

      <VideoFeature />
    </div>
  );
}
