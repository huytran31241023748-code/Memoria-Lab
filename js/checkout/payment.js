import { apiRequest } from "../core/api-client.js";
// Quyên: phương thức thanh toán ở trang checkout.
// Nhóm chốt 10/12: bỏ COD, demo chỉ thanh toán VNPay Sandbox (phần cổng VNPay do Vũ Huy làm).
export const PAYMENT_METHODS = [
  { value: "VNPAY", label: "VNPay (thẻ ATM, QR ngân hàng)", enabled: true },
];

export function selectCheckoutPayment(value) {
  const method = PAYMENT_METHODS.find((item) => item.value === value && item.enabled);
  if (!method) throw Object.assign(new Error("Vui lòng chọn phương thức thanh toán."), { code: "PAYMENT_METHOD_REQUIRED" });
  return method.value;
}

// Xin link thanh toán VNPay cho đơn vừa tạo (POST /api/payments/vnpay/create của Vũ Huy).
// Số tiền do server đọc từ đơn, trình duyệt chỉ gửi order_id.
export async function requestVnpayUrl(orderId) {
  const payload = await apiRequest("payments/vnpay/create", {
    method: "POST",
    body: JSON.stringify({ order_id: Number(orderId) }),
  });
  const url = payload?.data?.payment_url;
  if (typeof url !== "string" || !/^https:\/\//.test(url)) throw new Error("Chưa lấy được đường dẫn thanh toán VNPay.");
  return url;
}
