import { apiRequest } from '../core/api-client.js';

export async function loadOrderHistory({ signal, request = apiRequest } = {}) {
  const result = await request('orders', { signal, cache: 'no-store' });
  if (!result?.success || !Array.isArray(result.data?.orders)) throw new Error('INVALID_ORDER_LIST');
  if (result.data.orders.some(order => !Number.isSafeInteger(order.order_id) || order.order_id < 1)) {
    throw new Error('INVALID_ORDER_LIST');
  }
  return result.data.orders;
}
