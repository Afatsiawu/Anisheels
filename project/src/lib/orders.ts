import { supabase, type OrderItemRow, type OrderRow } from './supabase';
import type { CartItem } from '../context/CartContext';
import type { PromoCode } from './promo';

export type ShippingInfo = {
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  country: string;
  notes: string;
};

export type PaymentMethod = 'card' | 'mobile_money' | 'cod';

export type PlaceOrderInput = {
  shipping: ShippingInfo;
  items: CartItem[];
  promo: PromoCode | null;
  paymentMethod: PaymentMethod;
};

export type PlaceOrderResult = {
  orderNumber: string;
  orderId: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
};

export type LoadedOrder = {
  order: OrderRow;
  items: OrderItemRow[];
};

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const { data, error } = await supabase.rpc('place_order', {
    payload: {
      shipping: {
        email: input.shipping.email,
        full_name: input.shipping.fullName,
        phone: input.shipping.phone,
        address: input.shipping.address,
        city: input.shipping.city,
        region: input.shipping.region,
        country: input.shipping.country,
        notes: input.shipping.notes,
      },
      items: input.items.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
        size: item.size,
      })),
      promo_code: input.promo?.code ?? null,
      payment_method: input.paymentMethod,
    },
  });

  if (error) throw error;
  if (!data) throw new Error('Failed to create order');
  return data as PlaceOrderResult;
}

export async function fetchOrder(
  orderNumber: string,
  email: string
): Promise<LoadedOrder | null> {
  const { data, error } = await supabase.rpc('get_order', {
    p_order_number: orderNumber,
    p_email: email,
  });

  if (error) throw error;
  return data as LoadedOrder | null;
}
