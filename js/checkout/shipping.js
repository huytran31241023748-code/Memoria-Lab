import { apiRequest } from "../core/api-client.js";
// Quyên: hỏi phí giao theo tỉnh/thành bằng API của Vũ Huy (POST /api/shipping/quote).
// Miễn phí giao chỉ xét trên tiền hàng sau giảm; server xét lại khi tạo đơn.
export async function quoteCheckoutShipping(provinceCode) {
  const { data } = await apiRequest("shipping/quote", {
    method: "POST",
    body: JSON.stringify({ province_code: provinceCode }),
  });
  return {
    provinceName: data.province_name,
    zone: data.zone_code,
    fee: Number(data.fee),
    freeThreshold: data.free_shipping?.threshold == null ? null : Number(data.free_shipping.threshold),
  };
}

// Phí áp dụng cho tiền hàng sau giảm (giống quy tắc trong shipping/quote.service.js).
export function shippingFeeFor(quote, amountAfterDiscount) {
  if (!quote) return null;
  return quote.freeThreshold !== null && amountAfterDiscount >= quote.freeThreshold ? 0 : quote.fee;
}
