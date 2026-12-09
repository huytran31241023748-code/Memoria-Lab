const rules = require('./input-rules');
function registerAccount(input) {
  rules.bodyFields(input, ['email', 'password', 'confirm_password', 'display_name', 'phone']);
  const password = rules.newPassword(input.password);
  if (input.confirm_password !== undefined && input.confirm_password !== password) {
    rules.invalid('Xác nhận mật khẩu không khớp.');
  }
  return { email: rules.normalizeEmail(input.email), password,
    display_name: rules.displayName(input.display_name), phone: rules.phoneNumber(input.phone) };
}
module.exports = { registerAccount };
