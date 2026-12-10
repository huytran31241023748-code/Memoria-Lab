const { notImplemented } = require("../../utils/app-error");
const { bodyFields, displayName, phoneNumber, newPassword, invalid } = require('./input-rules');
const genders = new Set(['male', 'female', 'other']);

function optionalBirthDate(value) {
  if (value === null || value === '') return null;
  const message = 'Ngày sinh phải là ngày hợp lệ và không được ở tương lai.';
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000')) invalid(message);
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value || date.getTime() > Date.now()) invalid(message);
  return value;
}

function optionalGender(value) {
  if (value === null || value === '') return null;
  if (!genders.has(value)) invalid('Giới tính không hợp lệ.');
  return value;
}
// Quang: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function getProfile(input) {
  throw notImplemented("kiểm tra đầu vào hồ sơ tài khoản hiện tại");
}
function updateProfile(input) {
  bodyFields(input, ['display_name', 'phone', 'birth_date', 'gender']);
  if (Object.keys(input).length === 0) invalid('Vui lòng nhập thông tin cần cập nhật.');
  const profile = {};
  if (Object.hasOwn(input, 'display_name')) profile.displayName = displayName(input.display_name);
  if (Object.hasOwn(input, 'phone')) profile.phone = phoneNumber(input.phone);
  if (Object.hasOwn(input, 'birth_date')) profile.birthDate = optionalBirthDate(input.birth_date);
  if (Object.hasOwn(input, 'gender')) profile.gender = optionalGender(input.gender);
  return profile;
}
function changePassword(input) {
  bodyFields(input, ['current_password', 'password', 'confirm_password']);
  if (typeof input.current_password !== 'string' || !input.current_password
    || input.current_password.length > 256 || !input.current_password.isWellFormed()) {
    invalid('Vui lòng nhập mật khẩu hiện tại hợp lệ.');
  }
  const password = newPassword(input.password);
  if (input.confirm_password !== password) invalid('Mật khẩu xác nhận chưa khớp.');
  return { currentPassword: input.current_password, password };
}

module.exports = { getProfile, updateProfile, changePassword };
