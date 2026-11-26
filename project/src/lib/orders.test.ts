import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

vi.mock('./supabase', () => ({
  supabase: { rpc },
}));

import { placeOrder } from './orders';
import { validatePromo } from './promo';

const shipping = {
  email: 'customer@example.com',
  fullName: 'Ama Serwaa',
  phone: '+233200000000',
  address: '12 Test Street',
  city: 'Accra',
  region: 'Greater Accra',
  country: 'Ghana',
  notes: '',
};

const items = [
  {
    id: 1,
    name: 'Seraphina Stiletto',
    price: 480,
    image: 'https://example.com/product.jpg',
    category: 'Classic Heels',
    size: '38',
    quantity: 2,
  },
];

describe('placeOrder', () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it('sends only product identifiers and lets the database calculate totals', async () => {
    rpc.mockResolvedValue({
      data: {
        orderNumber: 'ANI-20261125-ABC123',
        orderId: 'order-id',
        subtotal: 960,
        shipping: 0,
        discount: 96,
        total: 864,
      },
      error: null,
    });

    const result = await placeOrder({
      shipping,
      items,
      promo: validatePromo('WELCOME10'),
      paymentMethod: 'cod',
    });

    expect(rpc).toHaveBeenCalledWith('place_order', {
      payload: {
        shipping: {
          email: shipping.email,
          full_name: shipping.fullName,
          phone: shipping.phone,
          address: shipping.address,
          city: shipping.city,
          region: shipping.region,
          country: shipping.country,
          notes: shipping.notes,
        },
        items: [{ product_id: 1, quantity: 2, size: '38' }],
        promo_code: 'WELCOME10',
        payment_method: 'cod',
      },
    });
    expect(result.total).toBe(864);
  });

  it('surfaces database errors', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: 'Product is no longer available.' },
    });

    await expect(
      placeOrder({ shipping, items, promo: null, paymentMethod: 'card' })
    ).rejects.toThrow('Product is no longer available.');
  });
});
