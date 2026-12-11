import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Sprout, HandHeart, ShieldCheck, Newspaper, Play } from 'lucide-react';
import { adminService } from '../services/adminService';
import { Producer, PressCoverage } from '../types';
import { usePageMeta } from '../lib/seo';

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.5 } };

export default function About() {
  const [producers, setProducers] = useState<Producer[]>([]);
  const [press, setPress] = useState<PressCoverage[]>([]);
  const [play, setPlay] = useState(false);

  usePageMeta({
    title: 'আমাদের গল্প',
    description: 'আহরোণের গল্প — মেহেরুন নেছা শাহেলীর উদ্যোগে প্রান্তিক কৃষক ও কারিগরদের কাছ থেকে খাঁটি, নিরাপদ ও ঐতিহ্যবাহী খাবার সংগ্রহ করে শহরের পরিবারগুলোর কাছে পৌঁছে দেওয়া।',
    path: '/about',
  });

  useEffect(() => {
    adminService.getProducers().then(p => p && setProducers(p)).catch(() => {});
    adminService.getPress().then(p => p && setPress(p)).catch(() => {});
  }, []);

  const founder = producers[0];
  const paras = (founder?.story || '').split('\n').map(s => s.trim()).filter(Boolean);
  const photo = founder?.img && !founder.img.startsWith('data:') ? founder.img : '/img/home/meherun-640.webp';

  return (
    <div className="pb-24">
      <section className="paper-grain border-b border-sand">
        <div className="container-site py-12 md:py-20">
          <motion.div {...fade} className="max-w-3xl">
            <p className="eyebrow-rule mb-3">আমাদের গল্প</p>
            <h1 className="font-heritage text-[32px] font-semibold leading-snug text-accent-deep md:text-[52px] md:leading-tight">
              হারিয়ে যেতে বসা খাঁটি খাবার ফিরিয়ে আনার উদ্যোগ — <span className="text-primary">আহরোণ</span>
            </h1>
            <p className="mt-5 text-[17px] leading-[1.85] text-slate-700">
              বাংলার প্রত্যন্ত অঞ্চলের কৃষক ও কারিগরদের কাছ থেকে খাঁটি, ঐতিহ্যবাহী ও পুষ্টিকর খাবার সরাসরি সংগ্রহ করে শহরের পরিবারগুলোর কাছে পৌঁছে দেওয়াই আমাদের কাজ। মাঝে কোনো মধ্যস্বত্বভোগী নেই — তাই কৃষক পান ন্যায্য দাম, আর আপনি পান আসল জিনিস।
            </p>
          </motion.div>
        </div>
      </section>

      <section className="container-site grid items-center gap-12 py-14 md:grid-cols-[0.85fr_1.15fr] md:py-20 lg:gap-16">
        <motion.div {...fade} className="relative mx-auto w-full max-w-sm">
          <div className="arch aspect-[4/5] overflow-hidden bg-sand ring-8 ring-white shadow-[0_40px_80px_-40px_rgba(7,63,34,0.5)]">
            <img src={photo} alt={founder?.name || 'মেহেরুন নেছা শাহেলী'} className="h-full w-full object-cover" />
          </div>
        </motion.div>
        <motion.div {...fade}>
          <p className="eyebrow-rule mb-3">প্রতিষ্ঠাতা</p>
          <h2 className="font-heritage text-[28px] font-semibold text-accent-deep md:text-[40px]">{founder?.name || 'মেহেরুন নেছা শাহেলী'}</h2>
          <div className="mt-5 space-y-4 text-[16px] leading-[1.85] text-slate-700 md:text-[17px]">
            {paras.length ? paras.map((p, i) => <p key={i}>{p}</p>) : <p>ইংরেজি সাহিত্যে পড়াশোনা আর শিক্ষকতার পর তিনি বেছে নিয়েছেন মাঠের পথ।</p>}
          </div>
        </motion.div>
      </section>

      <section className="container-site">
        <div className="grid gap-3 md:grid-cols-3 md:gap-5">
          {[
            { icon: Sprout, t: 'আমাদের লক্ষ্য', d: 'রাসায়নিক বা প্রিজারভেটিভমুক্ত প্রাকৃতিক খাবার যেন প্রতিটি পরিবারের কাছে সহজলভ্য হয় — আর বাংলার ঐতিহ্যবাহী খাদ্যাভ্যাস আবার ফিরে আসে।' },
            { icon: HandHeart, t: 'আমাদের অঙ্গীকার', d: 'সৎ কৃষক ও ঐতিহ্যবাহী উৎপাদকদের কাছ থেকে সরাসরি সংগ্রহ, আর তাদের পরিশ্রমের ন্যায্য মূল্য নিশ্চিত করা।' },
            { icon: ShieldCheck, t: 'যা আমরা করি না', d: 'কৃত্রিম রং, স্বাদ বাড়ানোর রাসায়নিক বা দীর্ঘদিন রাখার ক্ষতিকর পদ্ধতি — এগুলো আমাদের পণ্যে নেই।' },
          ].map(({ icon: I, t, d }) => (
            <motion.div key={t} {...fade} className="rounded-3xl bg-white p-7 ring-1 ring-sand">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-honey/20 text-secondary"><I size={24} /></span>
              <h3 className="mt-4 font-display text-xl font-semibold text-accent-deep">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="container-site pt-16 md:pt-24">
        <p className="eyebrow-rule mb-2">গণমাধ্যমে</p>
        <h2 className="mb-8 font-heritage text-[26px] font-semibold text-accent-deep md:text-[38px]">টিভি ও পত্রিকায় আহরোণ</h2>
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <div className="relative aspect-video overflow-hidden rounded-[1.75rem] bg-primary-deep">
            {play ? (
              <iframe className="h-full w-full" src="https://www.youtube-nocookie.com/embed/IwzzVbuxav0?autoplay=1&rel=0" title="আহরোণ — প্রতিবেদন" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : (
              <button onClick={() => setPlay(true)} className="group absolute inset-0" aria-label="ভিডিও চালু করুন">
                <img src="https://i.ytimg.com/vi/IwzzVbuxav0/hqdefault.jpg" alt="" loading="lazy" className="h-full w-full object-cover opacity-85" />
                <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow-2xl transition-transform group-hover:scale-105"><Play size={26} className="ml-1" fill="currentColor" /></span>
              </button>
            )}
          </div>
          {press.map(item => (
            <article key={item.id} className="flex flex-col rounded-[1.75rem] bg-white p-6 ring-1 ring-sand">
              <p className="flex items-center gap-2 text-sm font-semibold text-secondary"><Newspaper size={17} /> {item.source === 'Prothom Alo' ? 'প্রথম আলো' : item.source}{item.date && <span className="font-normal text-slate-500">· {item.date}</span>}</p>
              <h3 className="mt-3 font-heritage text-xl font-semibold leading-snug text-accent-deep">{item.title}</h3>
              <p className="mt-3 line-clamp-6 text-[15px] leading-relaxed text-slate-600">{item.excerpt}</p>
              {item.link && item.link !== '#' && <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-auto pt-4 text-sm font-semibold text-primary hover:underline">পুরো প্রতিবেদন পড়ুন</a>}
            </article>
          ))}
        </div>
      </section>

      <section className="container-site pt-16 md:pt-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-primary-deep p-8 text-white md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="font-heritage text-2xl font-semibold md:text-3xl">খাঁটি খাবারের যাত্রায় আমাদের সাথে থাকুন</h2>
            <p className="mt-2 text-white/80">আজই অর্ডার করুন — সারাদেশে ক্যাশ অন ডেলিভারি।</p>
          </div>
          <Link to="/category/all" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-semibold text-primary-deep hover:bg-honey">পণ্য দেখুন <ArrowRight size={18} /></Link>
        </div>
      </section>
    </div>
  );
}
