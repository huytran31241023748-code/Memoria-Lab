const { AppError } = require('../../utils/app-error');

function invalid(message) { throw new AppError(400, 'VALIDATION_ERROR', message); }

function bodyFields(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('Dữ liệu gửi lên không hợp lệ.');
  if (Object.keys(body).some(key => !allowed.includes(key))) invalid('Yêu cầu chứa trường không được phép.');
}

function normalizeEmail(value) {
  if (typeof value !== 'string') invalid('Email không hợp lệ.');
  const email = value.trim();
  if (!email || email.length > 254 || /[^\x21-\x7e]/.test(email)) invalid('Email không hợp lệ.');
  const parts = email.split('@');
  const atom = /^[A-Za-z0-9!#$%&'*+/=?^_\x60{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_\x60{|}~-]+)*$/;
  if (parts.length !== 2 || parts[0].length > 64 || !atom.test(parts[0])) invalid('Email không hợp lệ.');
  const labels = parts[1].split('.');
  if (labels.length < 2 || labels.some(label => !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))) {
    invalid('Email không hợp lệ.');
  }
  return email.toLowerCase();
}

function newPassword(value) {
  const message = 'Mật khẩu phải có 8–16 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.';
  if (typeof value !== 'string' || !value.isWellFormed()) invalid(message);
  const size = [...value].length;
  if (size < 8 || size > 16 || /\p{Cc}/u.test(value) || !/\p{Lu}/u.test(value)
    || !/\p{Ll}/u.test(value) || !/[0-9]/.test(value) || !/[\p{P}\p{S}]/u.test(value)) invalid(message);
  return value; // Không trim, đổi chữ hoặc cắt ngắn mật khẩu.
}

function displayName(value) {
  if (typeof value !== 'string' || !value.isWellFormed()) invalid('Vui lòng nhập tên hiển thị hợp lệ.');
  const name = value.trim();
  if (!name || [...name].length > 100 || /\p{Cc}/u.test(name)) invalid('Tên hiển thị phải có 1–100 ký tự.');
  return name;
}

function phoneNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') invalid('Số điện thoại không hợp lệ.');
  const phone = value.trim();
  if (!phone) return null;
  if (!/^0[0-9]{9}$/.test(phone)) invalid('Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.');
  return phone;
}

module.exports = { bodyFields, normalizeEmail, newPassword, displayName, phoneNumber, invalid };
