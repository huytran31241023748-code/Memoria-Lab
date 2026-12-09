const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/auth/registration.validator');
const accounts = require('../../models/auth/account.model');
const { hashPassword } = require('../../utils/auth/password');
async function registerAccount(command) {
  const data = validator.registerAccount(command.body);
  if (await accounts.findAccountByEmail({ email: data.email })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
  }
  const account = await accounts.insertAccount({
    email: data.email, password_hash: await hashPassword(data.password),
    display_name: data.display_name, phone: data.phone,
  });
  // Allowlist response; không trả hash dù model được bổ sung cột ở lần triển khai sau.
  return { id: account.user_id, email: account.email, role: account.role,
    display_name: account.display_name, phone: account.phone };
}
module.exports = { registerAccount };
