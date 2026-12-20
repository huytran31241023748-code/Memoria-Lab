import { apiRequest } from "../core/api-client.js";

// Xem trước trên đúng các dòng đã chọn. Khi áp mã, checkout vẫn dùng orders/quote.
export async function loadCheckoutWallet(cartItemIds) {
  const { data } = await apiRequest("vouchers/available", { cache: "no-store" });
  const vouchers = (data?.vouchers || []).filter(v => typeof v?.code === "string");
  const previews = new Map();
  await Promise.all(vouchers.filter(v => v.state === "available").map(async ({ code }) => {
    try {
      const response = await apiRequest("cart/voucher-preview", {
        method: "POST",
        body: JSON.stringify({ voucher_code: code, cart_item_ids: cartItemIds }),
      });
      previews.set(code, response.data);
    } catch {
      previews.set(code, { valid: false });
    }
  }));
  return { vouchers, previews };
}

// Quyên: kiểm tra mã giảm giá ở trang thanh toán.
// Gọi POST /api/orders/quote (xem trước tổng tiền của Quyên) với đúng các dòng được chọn; server gọi evaluateVoucher của Cường
// trong cùng công thức với lúc tạo đơn. Trình duyệt không tự tính giảm giá.
export async function applyCheckoutVoucher(code, provinceCode, cartItemIds = []) {
  const voucherCode = String(code ?? "").trim().toUpperCase();
  if (!voucherCode) return null;
  if (!provinceCode) {
    throw Object.assign(new Error("Vui lòng chọn tỉnh/thành trước khi áp dụng mã giảm giá."), { code: "PROVINCE_REQUIRED" });
  }
  const { data } = await apiRequest("orders/quote", {
    method: "POST",
    body: JSON.stringify({ province_code: provinceCode, voucher_code: voucherCode, cart_item_ids: cartItemIds }),
  });
  const discount = Number(data?.discount_total);
  if (!Number.isSafeInteger(discount) || discount < 0) {
    throw Object.assign(new Error("Không tính được giảm giá của mã này."), { code: "VOUCHER_RESULT_INVALID" });
  }
  return { code: data.voucher_code || voucherCode, discountTotal: discount };
}
