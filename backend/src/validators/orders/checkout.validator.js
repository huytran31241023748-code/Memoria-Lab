const { AppError } = require("../../utils/app-error");
const { requireUser } = require("../cart/items.validator");
const { readWardCode } = require("../shipping/ward.validator");
// Quyên: kiểm tra đầu vào POST /api/orders (docs/api/README.md, mục "Giỏ hàng và đơn hàng", bước 2).
// Không nhận giá, tổng tiền, phí giao hay số giảm từ trình duyệt làm số chuẩn; expected_total chỉ để so sánh.

const { PHONE, normalizePhone, addressErrors } = require("../../../../js/checkout/address.js");
const PROVINCE_CODE = /^[A-Za-z0-9]{1,10}$/;
const VOUCHER_CODE = /^[A-Z0-9_-]{1,64}$/;
// Nhóm chốt 10/12: bỏ COD, demo chỉ thanh toán VNPay Sandbox.
const PAYMENT_METHODS = new Set(["VNPAY"]);

function invalid(code, message) {
  return new AppError(400, code, message);
}

function text(body, field, { required = false, max, label }) {
  const value = body[field];
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    if (required) throw invalid("ORDER_ADDRESS_INVALID", `Vui lòng nhập ${label}.`);
    return null;
  }
  if (typeof value !== "string") throw invalid("ORDER_INPUT_INVALID", `${label} không hợp lệ.`);
  const clean = value.normalize("NFC").trim().replace(/\s+/g, " ");
  if ([...clean].length > max) throw invalid("ORDER_INPUT_TOO_LONG", `${label} tối đa ${max} ký tự.`);
  return clean;
}

function note(body, field, max, label) {
  const value = body[field];
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw invalid("ORDER_INPUT_INVALID", `${label} không hợp lệ.`);
  const clean = value.normalize("NFC").trim();
  if ([...clean].length > max) throw invalid("ORDER_INPUT_TOO_LONG", `${label} tối đa ${max} ký tự.`);
  return clean || null;
}

function requireBody(input) {
  const body = input?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw invalid("ORDER_INPUT_INVALID", "Thiếu thông tin đặt hàng.");
  }
  return body;
}

function provinceCode(body) {
  const value = body.province_code;
  if (typeof value !== "string" || !PROVINCE_CODE.test(value.trim())) {
    throw invalid("ORDER_ADDRESS_INVALID", "Vui lòng chọn tỉnh/thành nhận hàng.");
  }
  return value.trim();
}

function voucherCode(body) {
  const value = body.voucher_code;
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !VOUCHER_CODE.test(value.trim().toUpperCase())) {
    throw invalid("VOUCHER_CODE_INVALID", "Mã giảm giá không hợp lệ.");
  }
  return value.trim().toUpperCase();
}

// Các dòng giỏ khách đã chọn để thanh toán (QUY TẮC THIẾT KẾ 8.5, 9.1). Bắt buộc, ít nhất 1 dòng, không trùng.
// Chỉ những dòng này được tính tiền và đưa vào đơn; các dòng không chọn vẫn ở giỏ.
const MAX_SELECTED_LINES = 100;
function cartItemIds(body) {
  const value = body.cart_item_ids;
  if (!Array.isArray(value) || value.length === 0) {
    throw invalid("ORDER_NO_ITEMS_SELECTED", "Vui lòng chọn ít nhất một sản phẩm đã hoàn thiện để thanh toán.");
  }
  if (value.length > MAX_SELECTED_LINES) {
    throw invalid("ORDER_INPUT_INVALID", `Mỗi đơn tối đa ${MAX_SELECTED_LINES} dòng hàng.`);
  }
  const ids = value.map((item) => (typeof item === "string" && /^\d+$/.test(item.trim()) ? Number(item.trim()) : item));
  if (ids.some((id) => !Number.isSafeInteger(id) || id <= 0 || id > 2147483647) || new Set(ids).size !== ids.length) {
    throw invalid("ORDER_INPUT_INVALID", "Danh sách sản phẩm được chọn không hợp lệ.");
  }
  return ids;
}

// POST /api/orders
function createOrder(input) {
  const userId = requireUser(input);
  const body = requireBody(input);
  const phone = typeof body.recipient_phone === "string" ? normalizePhone(body.recipient_phone) : "";
  if (!PHONE.test(phone)) {
    throw invalid("ORDER_PHONE_INVALID", "Vui lòng nhập số di động Việt Nam hợp lệ.");
  }
  const paymentMethod = typeof body.payment_method === "string" ? body.payment_method.trim().toUpperCase() : "";
  if (!PAYMENT_METHODS.has(paymentMethod)) {
    throw invalid("ORDER_PAYMENT_METHOD_INVALID", "Đơn hàng chỉ hỗ trợ thanh toán VNPay.");
  }
  const expected = body.expected_total;
  if (!Number.isSafeInteger(expected) || expected < 0) {
    throw invalid("ORDER_EXPECTED_TOTAL_REQUIRED", "Thiếu tổng tiền khách đã xem để đối chiếu.");
  }
  const wardCode = Object.hasOwn(body, "ward_code") ? readWardCode(body.ward_code) : null;
  const order = {
    userId,
    recipientName: text(body, "recipient_name", { required: true, max: 200, label: "họ tên người nhận" }),
    recipientPhone: phone,
    provinceCode: provinceCode(body),
    wardCode,
    // Tương thích với checkout cũ trong lúc cập nhật frontend và backend.
    district: wardCode ? null : text(body, "district", { max: 200, label: "quận/huyện" }),
    ward: wardCode ? null : text(body, "ward", { required: true, max: 200, label: "phường/xã" }),
    addressDetail: text(body, "address_detail", { required: true, max: 510, label: "địa chỉ chi tiết" }),
    deliveryNote: note(body, "delivery_note", 255, "Ghi chú giao hàng"),
    customerNote: note(body, "customer_note", 500, "Ghi chú cho cửa hàng"),
    paymentMethod,
    voucherCode: voucherCode(body),
    cartItemIds: cartItemIds(body),
    expectedTotal: expected,
  };
  const fields = {
    recipient_name: order.recipientName, address_detail: order.addressDetail,
    province_code: order.provinceCode,
  };
  const errors = addressErrors(fields);
  if (errors.province_code) throw invalid("SHIPPING_PROVINCE_UNKNOWN", errors.province_code);
  if (Object.keys(errors).length) throw invalid("ORDER_ADDRESS_INVALID", Object.values(errors)[0]);
  return order;
}

module.exports = { createOrder, provinceCode, voucherCode, cartItemIds, requireBody };
