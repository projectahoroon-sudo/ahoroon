import { CATEGORIES as STATIC_CATEGORIES } from '../data';
import type { Category } from '../types';

const nfc = (s: string) => (s || '').normalize('NFC');

/** Category photos made from Ahoroon's own product photos (public/img/cat). */
const AVAILABLE = new Set([
  'baby-food', 'dairy-products', 'dry-fish', 'edible-oils', 'flour-and-grains', 'fresh-protein',
  'herbal-remedies', 'natural-extracts', 'natural-sweeteners', 'organic-fertilizer', 'organic-rice',
  'organic-spices', 'others', 'pulses-and-seeds',
]);

const SLUG_BY_ID = new Map(STATIC_CATEGORIES.map(c => [nfc(c.id), c.slug || '']));

/** Short names for menus where the full category name is too long. */
const SHORT: Record<string, string> = {
  'প্রাকৃতিক-গুল্মলতার-পুনর্জীবনদায়ী-প্রাচীন-প্রতিকার': 'ভেষজ ও প্রাচীন প্রতিকার',
  'নিরাপদ-আবাদের-পাহাড়ি-ফল-এবং-সবজী': 'পাহাড়ি ফল ও সবজি',
  'নিরাপদ-আবাদের-দেশি-ডাল-ও-বিচি': 'দেশি ডাল ও বিচি',
  'নিরাপদ-আবাদের-দেশি-মশলা': 'দেশি মশলা',
  'নিরাপদ-আবাদের-চাল': 'আদি জাতের চাল',
  'নিরাপদ-তরতাজা-আমিষ': 'তরতাজা আমিষ',
  'নিরাপদ-ভোজ্য-তেল': 'ঘানির তেল',
  'নিরাপদ-ড্রাই-ফিশ': 'শুটকি',
  'নিরাপদ-প্রাকৃতিক-সার': 'প্রাকৃতিক সার',
  'আদরের-শিশুদের-খাদ্য': 'শিশুদের খাবার',
  'দুগ্ধজাত-পন্য': 'দুগ্ধজাত পণ্য',
};
const SHORT_N = new Map(Object.entries(SHORT).map(([k, v]) => [nfc(k), v]));

export function categorySlug(cat: Pick<Category, 'id' | 'slug'>): string {
  return SLUG_BY_ID.get(nfc(cat.id)) || cat.slug || '';
}

export function categoryImage(cat: Category): string | undefined {
  const slug = categorySlug(cat);
  if (slug && AVAILABLE.has(slug)) return `/img/cat/${slug}.webp`;
  return cat.image && !cat.image.includes('unsplash.com') ? cat.image : undefined;
}

export function categoryShortName(cat: Pick<Category, 'id' | 'name'>): string {
  return SHORT_N.get(nfc(cat.id)) || cat.name;
}

/** Shop order for categories: everyday staples first, "অন্যান্য" last. */
const ORDER = ['organic-rice', 'pulses-and-seeds', 'organic-spices', 'edible-oils', 'natural-sweeteners',
  'natural-extracts', 'dairy-products', 'fresh-protein', 'dry-fish', 'flour-and-grains', 'baby-food',
  'herbal-remedies', 'fruits-and-vegetables', 'organic-fertilizer', 'others'];

export function sortCategories<T extends Category>(list: T[]): T[] {
  const idx = (c: T) => { const i = ORDER.indexOf(categorySlug(c)); return i === -1 ? 99 : i; };
  return [...list].sort((a, b) => idx(a) - idx(b));
}
