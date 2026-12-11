import { useEffect } from 'react';

export const SITE_URL = 'https://www.ahoroon.com';
export const SITE_NAME = 'আহরোণ (Ahoroon)';
export const DEFAULT_IMAGE = `${SITE_URL}/brand/og-default.jpg`;
export const DEFAULT_DESCRIPTION =
  'আহরোণ — প্রান্তিক কৃষক ও কারিগরদের কাছ থেকে সরাসরি সংগ্রহ করা আদি জাতের চাল, দেশি মশলা, ঘানির তেল, মধু, গুড় ও ঐতিহ্যবাহী খাবার। সারাদেশে ক্যাশ অন ডেলিভারি।';

interface PageMeta {
  title: string;
  description?: string;
  path?: string;          // canonical path, e.g. "/product/abc"
  image?: string;         // absolute or site-relative
  type?: 'website' | 'product' | 'article';
  noindex?: boolean;
  jsonLd?: object | object[] | null;
}

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  el.href = href;
}

const abs = (u: string) => (u.startsWith('http') ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

/** Per-page <title>, description, canonical, Open Graph / Twitter tags and JSON-LD. */
export function usePageMeta(meta: PageMeta | null) {
  const key = meta ? JSON.stringify(meta) : '';
  useEffect(() => {
    if (!meta) return;
    const title = meta.title.includes('আহরোণ') ? meta.title : `${meta.title} | আহরোণ`;
    const description = (meta.description || DEFAULT_DESCRIPTION).replace(/\s+/g, ' ').trim().slice(0, 300);
    const url = abs(meta.path ?? window.location.pathname);
    const image = meta.image && !meta.image.startsWith('data:') ? abs(meta.image) : DEFAULT_IMAGE;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    setLink('canonical', url);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:type', meta.type === 'product' ? 'product' : meta.type || 'website');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', image);

    document.head.querySelectorAll('script[data-page-ld]').forEach(s => s.remove());
    const blocks = meta.jsonLd ? (Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd]) : [];
    for (const b of blocks) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-page-ld', '');
      s.text = JSON.stringify(b);
      document.head.appendChild(s);
    }
  }, [key]);
}
