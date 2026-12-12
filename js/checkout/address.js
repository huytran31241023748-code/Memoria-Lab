// Quyên: đọc và kiểm tra thông tin người nhận trên form thanh toán.
// Cùng giới hạn với server (backend/src/validators/orders/checkout.validator.js); server vẫn kiểm tra lại.
import { PROVINCES } from "./provinces.js";
export const PHONE = /^0[35789]\d{8}$/;
const LIMITS = { recipient_name: 200, district: 200, ward: 200, address_detail: 510, delivery_note: 255, customer_note: 500 };
const REQUIRED = {
  recipient_name: "Vui lòng nhập họ tên người nhận.",
  ward: "Vui lòng nhập phường/xã.",
  address_detail: "Vui lòng nhập số nhà, tên đường.",
};

const clean = (value) => String(value ?? "").normalize("NFC").trim();

export function normalizePhone(value) {
  return clean(value).replace(/[\s.-]/g, "").replace(/^\+84/, "0");
}

export function addressErrors(body) {
  const errors = {};
  const { recipient_name: name, address_detail: detail, province_code: code } = body;
  if (name && (!/^\p{L}[\p{L}\p{M} .’'·\p{Pd}]*$/u.test(name)
      || !/[\p{L}\p{M}.]$/u.test(name)
      || (/\p{Script=Latin}/u.test(name) && !/\p{L}.*[ ’'\p{Pd}]\p{L}/u.test(name)))) {
    errors.recipient_name = "Nhập đầy đủ họ và tên, ví dụ Nguyễn Minh Anh hoặc Anne O’Neill. Không dùng số hay ký hiệu lạ.";
  }
  if (detail && (!/\p{L}/u.test(detail) || !/^[\p{L}\p{M}\p{N} .,#’'()\/\p{Pd}]+$/u.test(detail)
      || !/\p{L}.*[ ,].*\p{L}|\d.*\p{L}|\p{L}.*\d/u.test(detail) || detail.length < 4)) {
    errors.address_detail = "Nhập số nhà và tên đường hoặc thôn, ấp. Ví dụ 59C Nguyễn Đình Chiểu.";
  }
  if (code && !PROVINCES.some(item => item.code === code)) errors.province_code = "Vui lòng chọn tỉnh/thành trong danh sách.";
  return errors;
}

// values: { recipient_name, recipient_phone, province_code, district, ward, address_detail, delivery_note, customer_note }
// Trả { body, errors } – errors là { tên trường: lời nhắc }.
export function selectCheckoutAddress(values) {
  const errors = {};
  const body = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = clean(values[field]);
    if (!value && REQUIRED[field]) errors[field] = REQUIRED[field];
    else if ([...value].length > max) errors[field] = `Tối đa ${max} ký tự.`;
    if (value) body[field] = value;
  }
  const phone = normalizePhone(values.recipient_phone);
  if (!PHONE.test(phone)) errors.recipient_phone = "Nhập số di động Việt Nam, ví dụ 0901234567 hoặc +84901234567.";
  body.recipient_phone = phone;
  const province = clean(values.province_code);
  if (!province) errors.province_code = "Vui lòng chọn tỉnh/thành.";
  body.province_code = province;
  Object.assign(errors, addressErrors(body));
  return { body, errors };
}
