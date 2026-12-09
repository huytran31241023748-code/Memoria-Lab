import { apiRequest } from '../core/api-client.js';

export async function postAuth(operation, body) {
  const response = await apiRequest(`auth/${operation}`, {
    method: 'POST', body: JSON.stringify(body), cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (response?.success !== true) throw new Error('INVALID_AUTH_RESPONSE');
  if (['register', 'login'].includes(operation) && !response.data?.user?.id) throw new Error('INVALID_AUTH_RESPONSE');
  if (operation === 'password-reset' && response.data?.requested !== true) throw new Error('INVALID_AUTH_RESPONSE');
  if (operation === 'password-reset/complete' && (response.data?.passwordChanged !== true
    || !['accepted', 'pending'].includes(response.data?.notification))) throw new Error('INVALID_AUTH_RESPONSE');
  return response.data;
}

export function authErrorMessage(error) {
  const messages = {
    EMAIL_IN_USE: 'Email này đã được đăng ký. Bạn có thể đăng nhập hoặc khôi phục mật khẩu.',
    INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
    LOGIN_THROTTLED: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.',
    AUTH_BUSY: 'Có nhiều yêu cầu cùng lúc. Vui lòng thử lại sau ít phút.',
    AUTH_CONFIG_REQUIRED: 'Đăng nhập và đăng ký đang tạm thời chưa sẵn sàng. Vui lòng thử lại sau.',
    AUTH_STORAGE_UNAVAILABLE: 'Chưa thể xử lý tài khoản lúc này. Vui lòng thử lại sau.',
    CSRF_REJECTED: 'Yêu cầu chưa được chấp nhận. Vui lòng tải lại trang và thử lại.',
    VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại các trường đã nhập.',
    EMAIL_SERVICE_UNAVAILABLE: 'Chưa thể gửi email lúc này. Vui lòng thử lại sau.',
    RESET_LINK_INVALID: 'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.',
    NOT_IMPLEMENTED: 'Chức năng này hiện chưa sẵn sàng. Vui lòng thử lại sau.',
  };
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.';
  return messages[error?.code] || 'Không thể kết nối lúc này. Vui lòng kiểm tra kết nối và thử lại.';
}
