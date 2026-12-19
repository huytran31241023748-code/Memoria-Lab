const { AppError } = require('../../utils/app-error');
const validator = require('../../validators/auth/registration.validator');
const accounts = require('../../models/auth/account.model');
const { hashPassword } = require('../../utils/auth/password');
const codes = require('./registration-code');
const store = require('../../models/auth/identity.model');
const transactions = require('../../models/auth/transaction');
// Tách mã xác minh khỏi thông tin hồ sơ trước khi kiểm tra dữ liệu đăng ký.
async function registerAccount(command) {
  const enabled = process.env.REGISTRATION_OTP === 'true';
  const { otp, ...fields } = command.body ?? {};
  const data = validator.registerAccount(enabled ? fields : command.body);
  // Kiểm tra email đã tồn tại trước khi phát mã hoặc tạo tài khoản.
  if (await accounts.findAccountByEmail({ email: data.email })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'Email đã được sử dụng.');
  }
  // Khi bật OTP, lần gửi đầu chỉ yêu cầu gửi mã xác minh qua email.
  if (enabled && otp === undefined) {
    await codes.send(data.email);
    return null;
  }
  // Dùng chung một lỗi cho mã sai định dạng và mã không còn hợp lệ.
  const invalid = () => new AppError(400, 'OTP_INVALID', 'Mã không đúng hoặc đã hết hạn.');
  if (enabled && (typeof otp !== 'string' || !/^\d{6}$/.test(otp))) throw invalid();
  // Dùng cùng cách băm mật khẩu và tạo hồ sơ cho cả hai chế độ đăng ký.
  const insert = async tx => accounts.insertAccount({
    email: data.email, password_hash: await hashPassword(data.password),
    display_name: data.display_name, phone: data.phone,
  }, tx);
  // Khi mã sai, trả về để giao dịch ghi nhận lần thử trước khi báo lỗi. Khi mã đúng, tạo tài khoản trong cùng giao dịch.
  const account = enabled ? await transactions.authTransaction(async tx => {
    if (!await store.consume(data.email, codes.digest(data.email, otp), tx)) return null;
    return insert(tx);
  }) : await insert();
  if (!account) throw invalid();
  // Chỉ trả các trường hồ sơ được phép công khai cho chủ tài khoản, loại giá trị băm mật khẩu.
  return { id: account.user_id, email: account.email, role: account.role,
    display_name: account.display_name, phone: account.phone };
}
module.exports = { registerAccount };
