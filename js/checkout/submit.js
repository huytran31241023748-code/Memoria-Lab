import { apiRequest } from "../core/api-client.js";
// Quyên: gửi yêu cầu tạo đơn (POST /api/orders). Không gửi giá/tổng làm số chuẩn;
// expected_total là tổng khách đang thấy để server so sánh (khác thì trả PRICE_CHANGED).
// Chống gửi lặp: nút bị khóa trong lúc gửi; server cũng khóa giỏ nên lần gửi thứ hai báo CART_EMPTY.
let pending = null;

export function submitCheckout(body) {
  if (pending) return pending;
  pending = apiRequest("orders", { method: "POST", body: JSON.stringify(body) })
    .then((payload) => payload.data)
    .finally(() => { pending = null; });
  return pending;
}
