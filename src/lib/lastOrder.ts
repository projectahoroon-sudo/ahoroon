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
