import { postAuth } from './request.js';

// Bước đầu chỉ cần email để yêu cầu liên kết khôi phục.
export function submitPasswordReset(body) {
  return postAuth('password-reset', { email: body.email.trim().toLowerCase() });
}

// Gửi mã từ liên kết cùng hai trường mật khẩu để hoàn tất việc đặt lại.
export function completePasswordReset(body) {
  return postAuth('password-reset/complete', {
    token: body.token, password: body.password, confirm_password: body.confirm_password,
  });
}
