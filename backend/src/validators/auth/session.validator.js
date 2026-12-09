const rules = require('./input-rules');
function login(input) {
  rules.bodyFields(input, ['email', 'password']);
  const email = rules.normalizeEmail(input.email);
  if (input.password === '' || input.password === undefined) rules.invalid('Vui lòng nhập mật khẩu.');
  return { email, password: rules.newPassword(input.password) };
}
function logout(input) {
  if (input !== undefined) rules.bodyFields(input, []);
  return {};
}
module.exports = { login, logout };
