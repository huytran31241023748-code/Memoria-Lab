import { postAuth } from './request.js';

// Chỉ gửi hai trường dùng để xác thực tài khoản.
export function submitLogin(body) {
  // Loại khoảng trắng ở hai đầu email và giữ nguyên mật khẩu đã nhập.
  return postAuth('login', { email: body.email.trim().toLowerCase(), password: body.password });
}
