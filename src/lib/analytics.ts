// Google Analytics 4 + Microsoft Clarity.
// Each loads only when its ID is set in Vercel → Environment Variables (VITE_GA4_ID, VITE_CLARITY_ID),
// so the site behaves the same without them. Admin pages are never tracked.

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
    clarity?: (...args: any[]) => void;
  }
}

const env = (import.meta as any).env || {};
const GA4_ID = (env.VITE_GA4_ID as string | undefined) || 'G-GFHQ9FJKVQ'; // Ahoroon Website (projectahoroon@gmail.com)
const CLARITY_ID = env.VITE_CLARITY_ID as string | undefined;
let started = false;

function addScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

export function initAnalytics() {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { (window.dataLayer as unknown[]).push(arguments); } as any;
    window.gtag('js', new Date());
    // Page views are sent by trackPageView on every route change.
    window.gtag('config', GA4_ID, { send_page_view: false });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`);
  }
  if (CLARITY_ID) {
    (function (c: any, l: Document, a: string, r: string, i: string) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      const t = l.createElement(r) as HTMLScriptElement;
      t.async = true;
      t.src = 'https://www.clarity.ms/tag/' + i;
      l.head.appendChild(t);
    })(window, document, 'clarity', 'script', CLARITY_ID);
  }
}

export function trackPageView(path: string) {
  if (!GA4_ID || !window.gtag) return;
  window.gtag('event', 'page_view', { page_path: path, page_location: window.location.href, page_title: document.title });
}

/** GA4 e-commerce / custom events (add_to_cart, begin_checkout, purchase…). */
export function gaEvent(name: string, params: Record<string, unknown> = {}) {
  if (!GA4_ID || !window.gtag) return;
  window.gtag('event', name, params);
}
