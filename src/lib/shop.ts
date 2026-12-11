import type { Product } from '../types';

/** A product can be bought when stock is unknown or above zero and it has a real price. */
export function isInStock(p: Pick<Product, 'stock'>): boolean {
  return p.stock === undefined || p.stock === null || Number(p.stock) > 0;
}

/** Prices of 0 or 1 are placeholders in the catalogue; never show them as a price. */
export function hasRealPrice(p: Pick<Product, 'price'>): boolean {
  return Number(p.price) > 1;
}

export function isBuyable(p: Product): boolean {
  return isInStock(p) && hasRealPrice(p);
}

const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export function toBn(n: number | string): string {
  return String(n).replace(/\d/g, d => bnDigits[Number(d)]);
}

export function formatTaka(n: number): string {
  return '৳' + toBn(Math.round(n).toLocaleString('en-IN'));
}

/** Catalogue prices are per kg / litre / piece; a product is sold in packs of `size` (e.g. 0.25 kg). */
export function packSize(p: Product): number {
  const s = Number(p.size || p.moq || 1);
  return s > 0 ? s : 1;
}

/** Quantity step for the +/- buttons: one pack at a time. */
export function packStep(p: Product): number {
  const s = packSize(p);
  return s < 1 ? s : Number(p.step || 1);
}

export function packPrice(p: Product): number {
  return Math.round(Number(p.price) * packSize(p));
}

export function priceLabel(p: Product): string {
  return hasRealPrice(p) ? formatTaka(packPrice(p)) : 'দাম শীঘ্রই';
}

const UNIT_BN: Record<string, string> = {
  kg: 'কেজি', gm: 'গ্রাম', g: 'গ্রাম', pcs: 'পিস', pc: 'পিস', ltr: 'লিটার', l: 'লিটার', ml: 'মিলি',
};

/** Pack size in Bangla: "1 kg" → "১ কেজি"; legacy "0.25 kg/gm" → "২৫০ গ্রাম". */
export function unitLabel(p: Product): string {
  if (!p.unit && !p.size) return '';
  const raw = (p.unit || '').toLowerCase();
  const size = Number(p.size || 1);
  if ((raw === 'kg' || raw === 'gm' || raw === 'g') && size < 1) return `${toBn(Math.round(size * 1000))} গ্রাম`;
  const unit = UNIT_BN[raw] || p.unit || '';
  return `${toBn(size)} ${unit}`.trim();
}

/** Shop ordering: buyable first, then in stock without price, then the rest. Stable within groups. */
export function sortForShop<T extends Product>(list: T[]): T[] {
  const rank = (p: T) => (isBuyable(p) ? 0 : isInStock(p) ? 1 : 2);
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i)
    .map(x => x.p);
}

export const SHOP = {
  phone: '01796361024',
  phoneIntl: '+8801796361024',
  whatsapp: '8801796361024',
  email: 'ahorooon@gmail.com',
  facebook: 'https://facebook.com/ahoroonbd',
  youtube: 'https://www.youtube.com/@%E0%A6%86%E0%A6%B9%E0%A6%B0%E0%A7%8B%E0%A6%A3',
  address: 'মোহাম্মদপুর, বসিলা, ঢাকা ১২০৭',
};
