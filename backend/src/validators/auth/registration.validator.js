const rules = require('./input-rules');
function registerAccount(input) {
  // Không nhận vai trò hoặc trạng thái tài khoản do người đăng ký tự đặt.
  rules.bodyFields(input, ['email', 'password', 'confirm_password', 'display_name', 'phone']);
  const password = rules.newPassword(input.password);
  // Đối chiếu trường xác nhận khi có gửi kèm để tránh lưu mật khẩu nhập nhầm.
  if (input.confirm_password !== undefined && input.confirm_password !== password) {
    rules.invalid('Xác nhận mật khẩu không khớp.');
  }
  // Chuẩn hóa thông tin liên hệ trước khi kiểm tra email trùng.
  return { email: rules.normalizeEmail(input.email), password,
    display_name: rules.displayName(input.display_name), phone: rules.phoneNumber(input.phone) };
}
module.exports = { registerAccount };
