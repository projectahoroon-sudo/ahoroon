import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Facebook, Youtube, Truck, HandCoins, MessageCircle } from 'lucide-react';
import { LOGO_SRC } from './Navigation';
import { SHOP, toBn } from '../lib/shop';

const COLS = [
  {
    title: 'কেনাকাটা',
    links: [
      { to: '/category/all', label: 'সব পণ্য' },
      { to: '/categories', label: 'ক্যাটাগরি' },
      { to: '/dampotto', label: 'দাম্পত্য আচার' },
      { to: '/cart', label: 'আপনার ব্যাগ' },
      { to: '/wishlist', label: 'পছন্দের তালিকা' },
    ],
  },
  {
    title: 'সহায়তা',
    links: [
      { to: '/about', label: 'আমাদের গল্প' },
      { to: '/contact', label: 'যোগাযোগ' },
      { to: '/delivery-policy', label: 'ডেলিভারি নীতিমালা' },
      { to: '/refund-policy', label: 'রিটার্ন ও রিফান্ড নীতিমালা' },
      { to: '/privacy-policy', label: 'গোপনীয়তা নীতিমালা' },
    ],
  },
];

export const Footer = () => (
  <footer className="mt-auto bg-primary-deep text-white/80">
    {/* service strip */}
    <div className="border-b border-white/10">
      <div className="container-site grid gap-4 py-6 text-[14px] sm:grid-cols-3">
        {[
          { icon: HandCoins, t: 'ক্যাশ অন ডেলিভারি', s: 'পণ্য হাতে পেয়ে মূল্য পরিশোধ' },
          { icon: Truck, t: 'সারাদেশে ডেলিভারি', s: 'ঢাকায় ৳৮০ · বাইরে ৳১৩০ (১ কেজি), প্রতি কেজি +৳২০' },
          { icon: MessageCircle, t: 'সরাসরি কথা বলুন', s: `ফোন / WhatsApp: ${toBn(SHOP.phone)}` },
        ].map(({ icon: I, t, s }) => (
          <div key={t} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-honey"><I size={19} /></span>
            <span><span className="block font-semibold text-white">{t}</span><span className="text-white/70">{s}</span></span>
          </div>
        ))}
      </div>
    </div>

    <div className="container-site grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr_1.2fr] md:py-14">
      <div>
        <Link to="/" className="inline-flex rounded-2xl bg-surface px-4 py-3" aria-label="আহরোণ — হোম">
          <img src={LOGO_SRC} alt="আহরোণ" width={150} height={50} loading="lazy" className="h-10 w-auto" />
        </Link>
        <p className="mt-5 max-w-xs text-[15px] leading-relaxed">
          বাংলার ঐতিহ্যবাহী খাবার ভেজালমুক্তভাবে আপনার পরিবারের কাছে পৌঁছে দেওয়ার একটি বিশ্বস্ত উদ্যোগ।
        </p>
        <div className="mt-5 flex gap-2.5">
          <a href={SHOP.facebook} target="_blank" rel="noopener noreferrer" aria-label="ফেসবুক পেজ" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-primary-deep"><Facebook size={18} /></a>
          <a href={SHOP.youtube} target="_blank" rel="noopener noreferrer" aria-label="ইউটিউব চ্যানেল" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-primary-deep"><Youtube size={18} /></a>
        </div>
      </div>

      {COLS.map(col => (
        <nav key={col.title} aria-label={col.title}>
          <h2 className="font-display text-base font-semibold text-white">{col.title}</h2>
          <ul className="mt-4 space-y-2.5 text-[15px]">
            {col.links.map(l => <li key={l.to}><Link to={l.to} className="transition-colors hover:text-honey">{l.label}</Link></li>)}
          </ul>
        </nav>
      ))}

      <div>
        <h2 className="font-display text-base font-semibold text-white">যোগাযোগ</h2>
        <ul className="mt-4 space-y-3 text-[15px]">
          <li><a href={`tel:${SHOP.phoneIntl}`} className="flex items-center gap-3 hover:text-honey"><Phone size={17} className="shrink-0 text-honey" />{toBn(SHOP.phone)}</a></li>
          <li><a href={`mailto:${SHOP.email}`} className="flex items-center gap-3 break-all hover:text-honey"><Mail size={17} className="shrink-0 text-honey" />{SHOP.email}</a></li>
          <li className="flex items-start gap-3"><MapPin size={17} className="mt-1 shrink-0 text-honey" />{SHOP.address}</li>
        </ul>
      </div>
    </div>

    <div className="border-t border-white/10">
      <div className="container-site flex flex-col items-center justify-between gap-2 py-5 text-[13px] text-white/60 md:flex-row">
        <p>© {toBn(new Date().getFullYear())} আহরোণ। সর্বস্বত্ব সংরক্ষিত।</p>
        <p>খাঁটি · নিরাপদ · ঐতিহ্যবাহী</p>
      </div>
    </div>
  </footer>
);
