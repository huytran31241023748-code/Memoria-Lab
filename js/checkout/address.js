// Quyên: đọc và kiểm tra thông tin người nhận trên form thanh toán.
// Cùng giới hạn với server (backend/src/validators/orders/checkout.validator.js); server vẫn kiểm tra lại.
const PHONE = /^0\d{9}$/;
const LIMITS = { recipient_name: 200, district: 200, ward: 200, address_detail: 510, delivery_note: 255, customer_note: 500 };
const REQUIRED = {
  recipient_name: "Vui lòng nhập họ tên người nhận.",
  ward: "Vui lòng nhập phường/xã.",
  address_detail: "Vui lòng nhập số nhà, tên đường.",
};

const clean = (value) => String(value ?? "").normalize("NFC").trim();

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
  const phone = clean(values.recipient_phone).replace(/[\s.-]/g, "");
  if (!PHONE.test(phone)) errors.recipient_phone = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.";
  body.recipient_phone = phone;
  const province = clean(values.province_code);
  if (!province) errors.province_code = "Vui lòng chọn tỉnh/thành.";
  body.province_code = province;
  return { body, errors };
}
