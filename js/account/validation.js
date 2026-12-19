export const passwordHint = 'Mật khẩu có 8–16 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.';

// Kiểm tra cấu trúc địa chỉ email trước khi gửi yêu cầu.
function validEmail(value) {
  const email = value.trim();
  const parts = email.split('@');
  const atom = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
  return email.length <= 254 && !/[^\x21-\x7e]/.test(email) && parts.length === 2
    && parts[0].length <= 64 && atom.test(parts[0]) && parts[1].includes('.')
    && parts[1].split('.').every(label => /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label));
}

// Áp dụng quy tắc của từng biểu mẫu và trả lỗi theo trường nhập.
export function validateAuthForm(mode, body) {
  const errors = {};
  if (['login', 'register', 'password-reset'].includes(mode)) {
    if (!body.email?.trim()) errors.email = 'Vui lòng nhập email.';
    else if (!validEmail(body.email)) errors.email = 'Email không đúng định dạng. Vui lòng kiểm tra lại.';
  }
  // Khi đăng ký, họ tên là bắt buộc còn số điện thoại chỉ cần kiểm tra nếu đã nhập.
  if (mode === 'register') {
    const name = body.display_name?.trim() || '';
    if (!name || !name.isWellFormed() || [...name].length > 100 || /\p{Cc}/u.test(name)) {
      errors.display_name = 'Họ và tên cần có từ 1 đến 100 ký tự.';
    }
    if (body.phone?.trim() && !/^0[0-9]{9}$/.test(body.phone.trim())) errors.phone = 'Số điện thoại cần có 10 chữ số, bắt đầu bằng 0.';
  }
  if (mode === 'login' && !body.password) errors.password = 'Vui lòng nhập mật khẩu.';
  // Đếm ký tự Unicode và kiểm tra đủ các nhóm ký tự trên mật khẩu gốc.
  if (['login', 'register', 'new-password'].includes(mode) && (body.password || mode !== 'login')) {
    const password = body.password || '';
    if (!password.isWellFormed() || [...password].length < 8 || [...password].length > 16 || /\p{Cc}/u.test(password)
      || !/\p{Lu}/u.test(password) || !/\p{Ll}/u.test(password) || !/[0-9]/.test(password) || !/[\p{P}\p{S}]/u.test(password)) {
      errors.password = mode === 'login' ? `Mật khẩu không đúng định dạng. ${passwordHint}` : passwordHint;
    }
    // Chỉ đối chiếu hai lần nhập khi tạo hoặc đặt lại mật khẩu.
    if (mode !== 'login' && (!body.confirm_password || body.confirm_password !== body.password)) errors.confirm_password = 'Mật khẩu xác nhận chưa khớp.';
  }
  return errors;
}
