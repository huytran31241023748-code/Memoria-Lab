const { bodyFields, invalid } = require('./input-rules');
const { readWardCode, readProvinceCode } = require('../shipping/ward.validator');
const { selectCheckoutAddress } = require('../../../../js/checkout/address.js');

// Tách trường bổ sung được phép để trống khỏi trường địa chỉ bắt buộc.
function addressText(value, label, limit, optional = false) {
  if (optional && (value == null || (typeof value === 'string' && !value.trim()))) return null;
  if (typeof value !== 'string' || !value.isWellFormed() || /\p{Cc}/u.test(value)) invalid(label + ' không hợp lệ.');
  const text = value.normalize('NFC').trim();
  if (!text || text.length > limit) invalid(label + ' phải có từ 1 đến ' + limit + ' ký tự.');
  return text;
}

// Chỉ nhận mã địa chỉ nguyên dương phù hợp kiểu dữ liệu SQL.
function addressId(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,9}$/.test(value) || Number(value) > 2147483647) {
    invalid('Mã địa chỉ không hợp lệ.');
  }
  return Number(value);
}

// Giới hạn các trường có thể lưu và kiểm tra kiểu của cờ mặc định.
function saveAddress(body) {
  bodyFields(body, ['recipient_name', 'phone', 'province_code', 'ward_code', 'street_address', 'detail', 'is_default']);
  if (body.is_default !== undefined && typeof body.is_default !== 'boolean') invalid('Giá trị địa chỉ mặc định không hợp lệ.');
  const street = addressText(body.street_address, 'Số nhà và tên đường', 255);
  const extra = addressText(body.detail, 'Thông tin bổ sung', 253, true);
  const detail = extra ? street + ', ' + extra : street;
  // Dùng lại quy tắc của trang thanh toán để địa chỉ đã lưu có thể điền vào đơn hàng.
  const checked = selectCheckoutAddress({
    recipient_name: addressText(body.recipient_name, 'Tên người nhận', 200),
    recipient_phone: addressText(body.phone, 'Số điện thoại', 32),
    province_code: readProvinceCode(body.province_code),
    ward_code: readWardCode(body.ward_code),
    address_detail: detail,
  });
  const error = Object.values(checked.errors)[0];
  if (error) invalid(error);
  return {
    recipient_name: checked.body.recipient_name,
    phone: checked.body.recipient_phone,
    province_code: checked.body.province_code,
    ward_code: checked.body.ward_code,
    street_address: street,
    detail,
    is_default: body.is_default ?? false,
  };
}

module.exports = { addressId, saveAddress };
