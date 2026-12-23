/**
 * Keeps a copy of an order this visitor just placed, so the confirmation page can always show it,
 * even when the database cannot be read at that moment (for example, when the daily read limit is used up).
 */
const KEY = 'ahoroon_last_order';
let inMemory: { id: string; order: any } | null = null;

export function rememberOrder(id: string, orderData: any) {
  const { createdAt: _ignored, ...order } = orderData;
  inMemory = { id, order };
  try { sessionStorage.setItem(KEY, JSON.stringify(inMemory)); } catch { /* private mode: memory copy is enough */ }
}

export function recallOrder(id?: string): any | null {
  if (!id) return null;
  if (inMemory?.id === id) return inMemory.order;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    return saved?.id === id ? saved.order : null;
  } catch { return null; }
}

/** The order as plain JSON for the notification API, which uses it only when it cannot read the database. */
export function orderForNotify(orderData: any) {
  const { createdAt: _ignored, ...order } = orderData;
  return order;
}

/** "০১৭১২-৩৪৫৬৭৮", "+880 1712345678" or "1712345678" -> "01712345678"; null when it is not a Bangladeshi mobile number. */
export function normalizeBdPhone(input: string): string | null {
  const p = String(input || '')
    .replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/[^\d]/g, '')
    .replace(/^(00)?88(?=01)/, '')
    .replace(/^8801?(?=1[3-9]\d{8}$)/, '0')
    .replace(/^(?=1[3-9]\d{8}$)/, '0');
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}

/** Asks the server to e-mail the shop about a new order; tries again if the e-mail did not go out. */
export async function notifyShop(orderId: string, orderData: any, headers: Record<string, string> = {}): Promise<boolean> {
  const body = JSON.stringify({ orderId, order: orderForNotify(orderData) });
  for (const wait of [0, 2000, 8000]) {
    if (wait) await new Promise(r => setTimeout(r, wait));
    try {
      const r = await fetch('/api/orders/notify', {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, keepalive: true, body,
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.success && !j.error) return true;
      console.error('[order e-mail] not sent yet:', j?.error || r.status);
    } catch (e) { console.error('[order e-mail] request failed:', e); }
  }
  return false;
}
