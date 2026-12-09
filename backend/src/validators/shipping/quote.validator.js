const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra đầu vào báo phí giao hàng.

const PROVINCE_CODE = /^[A-Za-z0-9]{1,10}$/;

function invalid(message) {
  return new AppError(400, "SHIPPING_ADDRESS_INVALID", message);
}

function normalizeProvinceCode(value) {
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    throw invalid("Vui lòng chọn tỉnh/thành nhận hàng.");
  }
  if (typeof value !== "string" || !PROVINCE_CODE.test(value.trim())) {
    throw invalid("Mã tỉnh/thành không hợp lệ.");
  }
  return value.trim();
}

// POST /api/shipping/quote. Chỉ cần province_code để tra vùng.
// Các trường địa chỉ khác (nếu gửi) phải đúng kiểu chuỗi; không dùng số tiền client gửi.
function quoteShipping(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("Thiếu dữ liệu địa chỉ nhận hàng.");
  }
  for (const field of ["province", "ward", "district", "address_detail"]) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== "string") {
      throw invalid(`Trường ${field} không hợp lệ.`);
    }
  }
  return { provinceCode: normalizeProvinceCode(body.province_code) };
}

// Hàm cho transaction tạo đơn của Quyên: số tiền sau voucher do backend tính, nguyên VND, >= 0.
function quoteShippingForOrder(input) {
  const provinceCode = normalizeProvinceCode(input?.provinceCode);
  const amount = input?.amountAfterDiscount;
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new AppError(400, "SHIPPING_AMOUNT_INVALID", "Số tiền sau voucher để xét miễn phí giao hàng không hợp lệ.");
  }
  return { provinceCode, amountAfterDiscount: amount };
}

module.exports = { quoteShipping, quoteShippingForOrder };
