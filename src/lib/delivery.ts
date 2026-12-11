// Delivery charges (৳), set by the owner. Change here and both the shop checkout
// and the landing pages update together.
export type DeliveryArea = 'dhaka' | 'outside';

export const DELIVERY_FEES: Record<DeliveryArea, number> = {
  dhaka: 80,
  outside: 130,
};

export const DELIVERY_AREA_LABEL: Record<DeliveryArea, string> = {
  dhaka: 'ঢাকা সিটির ভেতরে',
  outside: 'ঢাকার বাইরে',
};
