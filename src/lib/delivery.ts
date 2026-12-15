// Delivery charges (৳), set by the owner (Dec 2026): the first kg costs the area's base charge,
// every further kg (or part of one) adds EXTRA_PER_KG. Change here and both the shop checkout
// and the landing pages update together.
export type DeliveryArea = 'dhaka' | 'outside';

export const DELIVERY_FEES: Record<DeliveryArea, number> = {
  dhaka: 80,
  outside: 130,
};

export const EXTRA_PER_KG = 20;

export const DELIVERY_AREA_LABEL: Record<DeliveryArea, string> = {
  dhaka: 'ঢাকা সিটির ভেতরে',
  outside: 'ঢাকার বাইরে',
};

/** Weight in kg of one cart line. Quantities are already in the product's unit (kg, litre, piece). */
export function lineKg(unit: string | undefined, quantity: number): number {
  const u = String(unit || 'kg').toLowerCase();
  const q = Number(quantity) || 0;
  if (u === 'ml') return q / 1000;
  if ((u === 'g' || u === 'gm') && q >= 10) return q / 1000; // legacy grams-as-number
  return q; // kg, litre (≈1 kg), gm stored as kg fractions, pieces counted as 1 kg each
}

/** Delivery charge for a parcel of `kg` kilograms. */
export function deliveryFee(area: DeliveryArea, kg: number): number {
  const billable = Math.max(1, Math.ceil(Math.round((Number(kg) || 0) * 1000) / 1000));
  return DELIVERY_FEES[area] + (billable - 1) * EXTRA_PER_KG;
}
