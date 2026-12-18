import { apiRequest } from '../core/api-client.js';

// Dùng chung cách gửi dữ liệu cho các biểu mẫu xác thực.
export async function postAuth(operation, body) {
  const response = await apiRequest(`auth/${operation}`, {
    method: 'POST', body: JSON.stringify(body), cache: 'no-store',
    signal: AbortSignal.timeout(120000),
  });
  if (response?.success !== true) throw new Error('INVALID_AUTH_RESPONSE');
  if (operation === 'register' && response.data?.otp_required === true) return response.data;
  if (['register', 'login'].includes(operation) && !response.data?.user?.id) throw new Error('INVALID_AUTH_RESPONSE');
  return response.data;
}

// Chuyển lỗi từ máy chủ thành thông báo phù hợp với người đang nhập biểu mẫu.
export function authErrorMessage(error) {
  const messages = {
    OTP_INVALID: 'Mã không đúng, đã hết hạn hoặc đã nhập sai 5 lần. Hãy kiểm tra hoặc yêu cầu mã mới.',
    OTP_COOLDOWN: 'Vui lòng đợi 60 giây kể từ lần gửi trước rồi thử lại.',
    EMAIL_IN_USE: 'Email này đã được đăng ký. Bạn có thể đăng nhập bằng tài khoản đã có.',
    INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
    AUTH_BUSY: 'Có nhiều yêu cầu cùng lúc. Vui lòng thử lại sau ít phút.',
    AUTH_CONFIG_REQUIRED: 'Đăng nhập và đăng ký đang tạm thời chưa sẵn sàng. Vui lòng thử lại sau.',
    AUTH_STORAGE_UNAVAILABLE: 'Chưa thể xử lý tài khoản lúc này. Vui lòng thử lại sau.',
    CSRF_REJECTED: 'Yêu cầu chưa được chấp nhận. Vui lòng tải lại trang và thử lại.',
    RESET_LINK_INVALID: 'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.',
    EMAIL_SERVICE_UNAVAILABLE: 'Dịch vụ email chưa sẵn sàng. Vui lòng thử lại sau.',
    VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại các trường đã nhập.',
    NOT_IMPLEMENTED: 'Chức năng này hiện chưa sẵn sàng. Vui lòng thử lại sau.',
  };
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'Yêu cầu mất quá nhiều thời gian. Vui lòng thử lại.';
  return messages[error?.code] || 'Không thể kết nối lúc này. Vui lòng kiểm tra kết nối và thử lại.';
}
