import { apiRequest } from '../core/api-client.js';

export async function loadOrderDetail({ orderId, signal, request = apiRequest }) {
  const result = await request('orders/' + orderId, { signal, cache: 'no-store' });
  if (!result?.success || result.data?.order_id !== orderId || !Array.isArray(result.data.items)) throw new Error('INVALID_ORDER');
  let shipment = null;
  let shippingUnavailable = false;
  try {
    const response = await request('shipping/' + orderId, { signal, cache: 'no-store' });
    if (!response?.success || !response.data) throw new Error('INVALID_SHIPMENT');
    shipment = response.data;
  } catch (error) {
    // Chuyển tiếp lỗi phiên và quyền truy cập để giao diện không coi đó là lỗi vận chuyển thông thường.
    if (signal?.aborted || error.status === 401 || error.status === 403) throw error;
    shippingUnavailable = true;
  }
  return { order: result.data, shipment, shippingUnavailable };
}
