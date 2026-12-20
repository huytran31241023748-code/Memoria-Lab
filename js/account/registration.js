import { postAuth } from './request.js';

// Chỉ sao chép các trường đăng ký được phép gửi lên máy chủ.
export function submitRegistration(body) {
  return postAuth('register', {
    display_name: body.display_name.trim(), email: body.email.trim().toLowerCase(),
    // Quy đổi số điện thoại bỏ trống thành giá trị rỗng và giữ nguyên mật khẩu.
    phone: body.phone.trim() || null, password: body.password,
    confirm_password: body.confirm_password,
    // Chỉ đính kèm mã xác minh khi người dùng đã nhập mã nhận qua email.
    ...(body.otp ? { otp: body.otp.trim() } : {}),
  });
}
