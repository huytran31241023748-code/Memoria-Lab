import { apiRequest } from '../core/api-client.js';

// Dùng chung hộp thoại cho hai thao tác, mỗi thao tác chỉ lấy dữ liệu cần xác minh.
export function mountRemoval(doc, request = apiRequest, navigate = url => doc.defaultView.location.replace(url)) {
  const dialog = doc.querySelector('[data-removal-dialog]');
  if (!dialog) return;
  const field = selector => dialog.querySelector(selector);
  const form = field('form');
  const password = field('#unlink-password');
  const otp = field('#delete-otp');
  const confirm = field('[type="submit"]');
  const cancel = field('[data-cancel-removal]');
  const resend = field('[data-resend-delete]');
  const error = field('[role="alert"]');
  const info = field('[data-removal-info]');
  const next = field('[data-removal-next]');
  let step, busy = false, retryAt = 0, validUntil = 0, timer;

  // Chỉ trường thuộc bước hiện tại mới tham gia kiểm tra biểu mẫu.
  function render() {
    const unlink = step === 'unlink';
    const verify = step === 'verify';
    field('#removal-title').textContent = unlink ? 'Hủy liên kết Google?' : 'Xóa tài khoản?';
    field('#removal-warning').textContent = unlink
      ? 'Bạn sẽ cần email và mật khẩu Memoria Lab để đăng nhập. Tài khoản Google của bạn vẫn được giữ nguyên.'
      : 'Thao tác này không thể hoàn tác. Bạn sẽ mất quyền truy cập vào tài khoản, thiết kế và đơn hàng. Hãy xử lý các đơn còn mở và tắt chia sẻ các trang kỷ niệm QR đang mở trước khi xóa.';
    field('[data-unlink-fields]').hidden = !unlink;
    field('[data-delete-fields]').hidden = !verify;
    password.disabled = !unlink || busy;
    otp.disabled = !verify || busy;
    cancel.disabled = confirm.disabled = busy;
    confirm.textContent = busy ? 'Đang xử lý…' : unlink ? 'Hủy liên kết' : verify ? 'Xác nhận xóa' : 'Gửi mã xác nhận';
    form.setAttribute('aria-busy', String(busy));
    updateResend();
  }

  // Tính thời gian còn lại từ mốc gửi để bộ đếm vẫn đúng khi quay lại thẻ trình duyệt.
  function updateResend() {
    const seconds = Math.ceil((retryAt - Date.now()) / 1000);
    resend.disabled = busy || seconds > 0;
    resend.textContent = seconds > 0 ? 'Gửi lại mã sau ' + seconds + ' giây' : 'Gửi lại mã';
    if (seconds <= 0) clearInterval(timer);
  }

  // Mở cảnh báo trước. Chỉ gửi thư khi khách chủ động yêu cầu.
  function open(mode) {
    if (dialog.open || busy) return;
    // Cho nhập mã đến khi hết hạn, kể cả khi đã qua thời gian chờ gửi lại.
    step = mode === 'delete' && validUntil > Date.now() ? 'verify' : mode;
    form.reset();
    error.hidden = true;
    next.hidden = true;
    info.hidden = step !== 'verify';
    render();
    dialog.showModal();
    if (step === 'verify') timer = setInterval(updateResend, 1000);
    (step === 'unlink' ? password : step === 'verify' ? otp : cancel).focus();
  }

  // Khóa thao tác khi chờ phản hồi để tránh gửi hai yêu cầu cùng lúc.
  async function submit(sendCode) {
    if (busy || !dialog.open) return;
    busy = true;
    error.hidden = true;
    next.hidden = true;
    const requestedAt = Date.now();
    render();
    try {
      // Tách yêu cầu gửi mã khỏi hai yêu cầu xác nhận bằng mật khẩu hoặc OTP.
      const resource = sendCode ? 'auth/me/deletion-code' : step === 'unlink' ? 'auth/social/google' : 'auth/me';
      const body = sendCode ? {} : step === 'unlink' ? { current_password: password.value } : { otp: otp.value };
      const result = await request(resource, {
        method: sendCode ? 'POST' : 'DELETE', body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
      });
      // Mỗi API xác nhận một kết quả riêng. Gửi được mã chưa có nghĩa là tài khoản đã bị xóa.
      const flag = sendCode ? 'sent' : step === 'unlink' ? 'unlinked' : 'deleted';
      if (!result?.success || result.data?.[flag] !== true) throw new Error('Chưa xác nhận được kết quả. Vui lòng tải lại trang.');
      if (sendCode) {
        step = 'verify';
        otp.value = '';
        info.textContent = 'Đã gửi mã đến email của bạn. Mã có hiệu lực 5 phút trong phiên này, tối đa 5 lần thử.';
        info.hidden = false;
        // Khi gửi lại thành công, xóa mã cũ trên biểu mẫu và bắt đầu lượt chờ mới.
        retryAt = requestedAt + 60_000;
        validUntil = requestedAt + 300_000;
        clearInterval(timer);
        timer = setInterval(updateResend, 1000);
      } else {
        dialog.close();
        // Sau khi gỡ Google, đọc lại hồ sơ. Sau khi xóa, chuyển về trang đăng nhập.
        navigate(step === 'unlink' ? 'account.html?social=unlinked#profile' : 'login.html?deleted=1');
      }
    } catch (failure) {
      // Nếu mất kết nối, chưa thể kết luận giao dịch ở máy chủ đã hoàn tất.
      error.hidden = false;
      error.textContent = failure.status ? failure.message : 'Chưa xác nhận được kết quả. Vui lòng kiểm tra kết nối và tải lại trang.';
      if (failure.code === 'ACCOUNT_ORDERS_PENDING' || failure.code === 'ACCOUNT_MEMORIES_SHARED') {
        const shared = failure.code === 'ACCOUNT_MEMORIES_SHARED';
        next.href = shared ? '#designs' : '#orders';
        next.textContent = shared ? 'Mở Thiết kế của tôi' : 'Mở Đơn hàng của tôi';
        next.hidden = false;
      }
    } finally {
      // Mở lại biểu mẫu để khách có thể sửa dữ liệu hoặc thử lại.
      busy = false;
      render();
      if (dialog.open) (step === 'verify' ? otp : step === 'unlink' ? password : cancel).focus();
    }
  }

  // Hai nút dùng chung hộp thoại nhưng mở ở hai bước xác nhận khác nhau.
  doc.querySelector('[data-delete-account]').addEventListener('click', () => open('delete'));
  doc.querySelector('[data-social="link"]').addEventListener('memoria:unlink-google', () => open('unlink'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    submit(step === 'delete');
  });
  resend.addEventListener('click', () => submit(true));
  cancel.addEventListener('click', () => dialog.close());
  next.addEventListener('click', () => dialog.close());
  // Chặn Escape khi đang gửi và xóa dữ liệu nhạy cảm khi đóng.
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => {
    clearInterval(timer);
    form.reset();
  });
}

if (typeof document !== 'undefined') mountRemoval(document);
