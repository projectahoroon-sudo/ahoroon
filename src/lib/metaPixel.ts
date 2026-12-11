// Meta (Facebook) Pixel helper.
// The pixel loads only when VITE_META_PIXEL_ID is set (Vercel → Environment Variables).
// Every call is a no-op without it, so the site works the same with or without a pixel.

declare global {
  interface Window {
    fbq?: (...args: any[]) => void;
    _fbq?: unknown;
  }
}

const PIXEL_ID = (import.meta as any).env?.VITE_META_PIXEL_ID as string | undefined;
let initialised = false;

export function initMetaPixel() {
  if (initialised || !PIXEL_ID || typeof window === 'undefined') return;
  initialised = true;
  /* eslint-disable */
  (function (f: any, b: Document, e: string, v: string) {
    if (f.fbq) return;
    const n: any = (f.fbq = function (...args: any[]) {
      n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
    });
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    const t = b.createElement(e) as HTMLScriptElement;
    t.async = true;
    t.src = v;
    const s = b.getElementsByTagName(e)[0];
    s.parentNode!.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq!('init', PIXEL_ID);
  window.fbq!('track', 'PageView');
}

/** Standard event. `eventId` lets a later server-side (Conversions API) event be de-duplicated. */
export function trackPixel(event: string, params?: Record<string, unknown>, eventId?: string) {
  if (!PIXEL_ID || !window.fbq) return;
  if (eventId) window.fbq('track', event, params || {}, { eventID: eventId });
  else window.fbq('track', event, params || {});
}

export const metaPixelEnabled = !!PIXEL_ID;
