import { requireSupabase } from '@/lib/supabase';

export type FashionOrderStatus = 'awaiting_confirmation' | 'confirmed' | 'cancelled';

export type FashionOrderItem = {
  productId: string;
  name: string;
  collection: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type FashionShippingAddress = {
  fullName: string;
  address: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
};

export type FashionOrder = {
  id: string;
  request_reference: string;
  items: FashionOrderItem[];
  shipping_address: FashionShippingAddress;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: FashionOrderStatus;
  created_at: string;
};

type CreateFashionOrder = Omit<FashionOrder, 'id' | 'created_at'> & {
  user_id: string;
};

export async function createFashionOrder(order: CreateFashionOrder) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('fashion_orders')
    .upsert(order, { onConflict: 'request_reference', ignoreDuplicates: true })
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (data) return data.id as string;

  const { data: existingOrder, error: lookupError } = await client
    .from('fashion_orders')
    .select('id')
    .eq('user_id', order.user_id)
    .eq('request_reference', order.request_reference)
    .single();

  if (lookupError) throw lookupError;
  return existingOrder.id as string;
}

export async function getFashionOrders(userId: string) {
  const { data, error } = await requireSupabase()
    .from('fashion_orders')
    .select('id, request_reference, items, shipping_address, subtotal, shipping, tax, total, status, created_at')
    .eq('user_id', userId)
    .in('status', ['awaiting_confirmation', 'confirmed', 'cancelled'])
    .order('created_at', { ascending: false })
    .returns<FashionOrder[]>();

  if (error) throw error;
  return data;
}
