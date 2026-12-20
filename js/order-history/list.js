import { apiRequest } from '../core/api-client.js';

export async function loadOrderHistory({ signal, request = apiRequest } = {}) {
  // Luôn lấy lịch sử đơn hàng mới nhất từ máy chủ để tránh hiển thị trạng thái đã lưu trong bộ nhớ đệm.
  const result = await request('orders', { signal, cache: 'no-store' });
  if (!result?.success || !Array.isArray(result.data?.orders)) throw new Error('INVALID_ORDER_LIST');
  // Kiểm tra mã của từng đơn hàng trước khi sử dụng để truy xuất thông tin chi tiết.
  if (result.data.orders.some(order => !Number.isSafeInteger(order.order_id) || order.order_id < 1)) {
    throw new Error('INVALID_ORDER_LIST');
  }
  return result.data.orders;
}
