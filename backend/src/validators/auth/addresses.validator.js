const { bodyFields, invalid, phoneNumber } = require('./input-rules');

function addressText(value, label, limit, optional = false) {
  if (optional && (value == null || (typeof value === 'string' && !value.trim()))) return null;
  if (typeof value !== 'string' || !value.isWellFormed() || /\p{Cc}/u.test(value)) invalid(label + ' không hợp lệ.');
  const text = value.trim();
  if (!text || text.length > limit) invalid(label + ' phải có từ 1 đến ' + limit + ' ký tự.');
  return text;
}

function addressId(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,9}$/.test(value) || Number(value) > 2147483647) {
    invalid('Mã địa chỉ không hợp lệ.');
  }
  return Number(value);
}

function saveAddress(body) {
  bodyFields(body, ['recipient_name', 'phone', 'province_code', 'district', 'ward', 'street_address', 'detail', 'is_default']);
  const phone = phoneNumber(body.phone);
  if (!phone) invalid('Vui lòng nhập số điện thoại người nhận.');
  if (typeof body.province_code !== 'string' || !/^[a-zA-Z0-9]{1,10}$/.test(body.province_code)) {
    invalid('Vui lòng chọn tỉnh/thành hợp lệ.');
  }
  if (body.is_default !== undefined && typeof body.is_default !== 'boolean') invalid('Giá trị địa chỉ mặc định không hợp lệ.');
  const street = addressText(body.street_address, 'Số nhà và tên đường', 255);
  const extra = addressText(body.detail, 'Thông tin bổ sung', 253, true);
  return {
    recipient_name: addressText(body.recipient_name, 'Tên người nhận', 200),
    phone,
    province_code: body.province_code,
    district: addressText(body.district, 'Quận/huyện', 200),
    ward: addressText(body.ward, 'Phường/xã', 200),
    street_address: street,
    detail: extra ? street + ', ' + extra : street,
    is_default: body.is_default ?? false,
  };
}

module.exports = { addressId, saveAddress };
