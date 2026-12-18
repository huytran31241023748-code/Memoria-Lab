const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/auth/registration.validator');
const accounts = require('../../models/auth/account.model');
const { hashPassword } = require('../../utils/auth/password');
const codes = require('./registration-code');
const store = require('../../models/auth/identity.model');
const transactions = require('../../models/auth/transaction');
async function registerAccount(command) {
  const enabled = process.env.REGISTRATION_OTP === 'true';
  const { otp, ...fields } = command.body ?? {};
  const data = validator.registerAccount(enabled ? fields : command.body);
  if (await accounts.findAccountByEmail({ email: data.email })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
  }
  if (enabled && otp === undefined) {
    await codes.send(data.email);
    return null;
  }
  const invalid = () => new AppError(400, 'OTP_INVALID', 'Mã không đúng hoặc đã hết hạn.');
  if (enabled && (typeof otp !== 'string' || !/^\d{6}$/.test(otp))) throw invalid();
  const insert = async tx => accounts.insertAccount({
    email: data.email, password_hash: await hashPassword(data.password),
    display_name: data.display_name, phone: data.phone,
  }, tx);
  // Commit failed attempts before reporting the error to the client.
  const account = enabled ? await transactions.authTransaction(async tx => {
    if (!await store.consume(data.email, codes.digest(data.email, otp), tx)) return null;
    return insert(tx);
  }) : await insert();
  if (!account) throw invalid();
  // Allowlist response; không trả hash dù model được bổ sung cột ở lần triển khai sau.
  return { id: account.user_id, email: account.email, role: account.role,
    display_name: account.display_name, phone: account.phone };
}
module.exports = { registerAccount };
