const rules = require('./input-rules');
function login(input) {
  // Giới hạn đầu vào đăng nhập ở email và mật khẩu, kiểm tra trước khi tra tài khoản.
  rules.bodyFields(input, ['email', 'password']);
  const email = rules.normalizeEmail(input.email);
  if (input.password === '' || input.password === undefined) rules.invalid('Vui lòng nhập mật khẩu.');
  return { email, password: rules.newPassword(input.password) };
}
// Khi đăng xuất, lấy phiên từ cookie nên không cần thông tin tài khoản trong nội dung gửi lên.
function logout(input) {
  if (input !== undefined) rules.bodyFields(input, []);
  return {};
}
module.exports = { login, logout };
