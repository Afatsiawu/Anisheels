import { describe, expect, it } from 'vitest';
import { calculateTotals, validatePromo } from './promo';

describe('promo codes', () => {
  it('normalizes code casing and whitespace', () => {
    expect(validatePromo('  welcome10 ')?.code).toBe('WELCOME10');
  });

  it('rejects unknown codes', () => {
    expect(validatePromo('FREE100')).toBeNull();
  });
});

describe('calculateTotals', () => {
  it('charges standard shipping below the free-shipping threshold', () => {
    expect(calculateTotals(250, null)).toEqual({
      discount: 0,
      shippingCost: 30,
      total: 280,
    });
  });

  it('gives free shipping at the threshold', () => {
    expect(calculateTotals(300, null)).toEqual({
      discount: 0,
      shippingCost: 0,
      total: 300,
    });
  });

  it('applies percentage discounts before shipping', () => {
    expect(calculateTotals(250, validatePromo('WELCOME10'))).toEqual({
      discount: 25,
      shippingCost: 30,
      total: 255,
    });
  });

  it('rounds percentage discounts to two decimals', () => {
    expect(calculateTotals(99.99, validatePromo('WELCOME10'))).toEqual({
      discount: 10,
      shippingCost: 30,
      total: 119.99,
    });
  });

  it('uses FREESHIP only for the shipping charge', () => {
    expect(calculateTotals(250, validatePromo('FREESHIP'))).toEqual({
      discount: 30,
      shippingCost: 30,
      total: 250,
    });
    expect(calculateTotals(400, validatePromo('FREESHIP'))).toEqual({
      discount: 0,
      shippingCost: 0,
      total: 400,
    });
  });
});
