// Promo codes for the storefront. Kept simple — no DB round-trip needed.
export type PromoCode = {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  label: string;
};

export const promoCodes: Record<string, PromoCode> = {
  WELCOME10: { code: 'WELCOME10', type: 'percent', value: 10, label: '10% off your first order' },
  FREESHIP: { code: 'FREESHIP', type: 'fixed', value: 30, label: 'Free shipping (GHS 30 off)' },
  LUXE15: { code: 'LUXE15', type: 'percent', value: 15, label: '15% off luxury edit' },
};

export function validatePromo(code: string): PromoCode | null {
  return promoCodes[code.toUpperCase().trim()] ?? null;
}

const promoStorageKey = 'anisheels-promo';

export function loadPromo(): PromoCode | null {
  try {
    const code = sessionStorage.getItem(promoStorageKey);
    return code ? validatePromo(code) : null;
  } catch {
    return null;
  }
}

export function savePromo(promo: PromoCode | null) {
  try {
    if (promo) sessionStorage.setItem(promoStorageKey, promo.code);
    else sessionStorage.removeItem(promoStorageKey);
  } catch {
    return;
  }
}

export function calculateTotals(subtotal: number, promo: PromoCode | null) {
  const shippingCost = subtotal >= 300 || subtotal === 0 ? 0 : 30;
  const discount =
    !promo || subtotal === 0
      ? 0
      : promo.code === 'FREESHIP'
        ? shippingCost
        : promo.type === 'percent'
          ? Math.round(subtotal * promo.value) / 100
          : Math.min(promo.value, subtotal);

  return {
    discount: Math.round(discount * 100) / 100,
    shippingCost,
    total: Math.round((subtotal - discount + shippingCost) * 100) / 100,
  };
}
