import { submitRegistration } from './registration.js';
import { submitLogin } from './login.js';
import { submitPasswordReset, completePasswordReset } from './password-reset.js';
import { validateAuthForm } from './validation.js';
import { authErrorMessage } from './request.js';
import { loginDestination, mountAuthNavigation } from './navigation.js';

// Chỉ gắn sự kiện một lần cho biểu mẫu xác thực hiện có trên trang.
export function mountAuthPage(document, location = document.defaultView.location) {
  const form = document.querySelector('[data-auth-form]');
  if (!form || form.dataset.mounted) return;
  form.dataset.mounted = 'true';
  const view = document.defaultView;
  let mode = form.dataset.authForm;
  const params = new URL(location.href).searchParams;
  let resetToken = null;
  // Liên kết khôi phục cần mã xác thực. Tham số mode=new chỉ mở giao diện nhập mật khẩu mới.
  if (mode === 'password-reset' && (params.has('token') || params.get('mode') === 'new')) {
    mode = 'new-password';
    resetToken = params.get('token');
    form.querySelector('[data-reset-request]').hidden = true;
    form.querySelector('[data-reset-complete]').hidden = false;
    document.querySelector('#auth-title').textContent = 'Đặt lại mật khẩu';
    document.querySelector('[data-auth-description]').textContent = 'Tạo mật khẩu mới để tiếp tục lưu giữ những khoảnh khắc của bạn.';
    document.title = 'Memoria Lab | Đặt lại mật khẩu';
    form.querySelector('[type="submit"]').textContent = 'Cập nhật mật khẩu';
    // Gỡ mã khôi phục khỏi thanh địa chỉ để hạn chế mã xuất hiện trong đường dẫn giới thiệu.
    if (params.has('token')) {
      const clean = new URL(location.href);
      clean.searchParams.delete('token');
      clean.searchParams.set('mode', 'new');
      view.history.replaceState(null, '', clean.pathname + clean.search);
    }
  }
  const next = mountAuthNavigation(document, location);
  const button = form.querySelector('[type="submit"]');
  let label = button.textContent;
  const code = form.querySelector('[data-code]');
  const resend = code?.querySelector('[data-resend]');
  const otp = code?.querySelector('input');
  let timer;
  // Chuyển giữa bước nhập hồ sơ và bước nhập mã mà vẫn giữ thông tin đăng ký.
  function verification(active, email) {
    view.clearInterval(timer);
    code.hidden = !active;
    otp.disabled = !active;
    otp.value = '';
    for (const field of form.querySelectorAll('.auth-field')) field.hidden = active;
    label = active ? 'Xác nhận đăng ký' : 'Đăng ký';
    button.textContent = label;
    if (!active) {
      status.hidden = true;
      form.elements.email.focus();
      return;
    }
    code.querySelector('[data-recipient]').textContent = 'Nhập 6 số đã gửi đến ' + email + '. Mã có hiệu lực 5 phút.';
    const until = Date.now() + 60000;
    // Cập nhật thời gian chờ trên nút gửi lại và dừng bộ đếm khi hết hạn.
    function countdown() {
      const seconds = Math.ceil((until - Date.now()) / 1000);
      resend.disabled = seconds > 0;
      resend.textContent = seconds > 0 ? 'Gửi lại sau ' + seconds + 's' : 'Gửi lại mã';
      if (seconds <= 0) view.clearInterval(timer);
    }
    timer = view.setInterval(countdown, 1000);
    countdown();
    otp.focus();
  }
  // Cho phép quay lại sửa email trước khi yêu cầu mã mới.
  code?.querySelector('[data-edit-email]').addEventListener('click', () => {
    if (!button.disabled) verification(false);
  });
  resend?.addEventListener('click', () => {
    if (button.disabled) return;
    // Đánh dấu lần gửi lại để biểu mẫu bỏ qua mã đã nhập trước đó.
    form.dataset.resending = 'true';
    form.requestSubmit(button);
    delete form.dataset.resending;
  });
  const status = document.querySelector('[data-form-status]');
  const success = document.querySelector('[data-auth-success]');
  const operations = { login: submitLogin, register: submitRegistration, 'password-reset': submitPasswordReset, 'new-password': completePasswordReset };
  // Hiển thị kết quả đăng ký hoặc đặt lại mật khẩu khi trở về trang đăng nhập.
  const showStatus = message => { status.textContent = message; status.hidden = false; };
  // Thông báo sau khi khách xác nhận xóa và được chuyển về trang đăng nhập.
  if (mode === 'login' && params.get('deleted') === '1') showStatus('Tài khoản đã được xóa. Bạn đã đăng xuất trên tất cả thiết bị.');
  if (mode === 'login' && params.get('registered') === '1') showStatus('Đăng ký thành công. Bạn hãy đăng nhập để tiếp tục.');
  if (mode === 'login' && params.get('password_changed') === '1') showStatus('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
  button.disabled = false;
  for (const toggle of form.querySelectorAll('[data-toggle-password]')) {
    // Đồng bộ cách hiển thị mật khẩu với trạng thái nút bật hoặc tắt.
    toggle.addEventListener('click', () => {
      const input = form.elements.namedItem(toggle.dataset.togglePassword);
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  }
  // Xóa lỗi của trường đang sửa và kiểm tra lại xác nhận khi mật khẩu thay đổi.
  function clearError(input) {
    input.removeAttribute('aria-invalid');
    const error = document.getElementById(`${input.id}-error`);
    if (error) { error.hidden = true; error.textContent = ''; }
  }
  form.addEventListener('input', event => {
    clearError(event.target);
    if (event.target.name === 'password') clearError(form.elements.namedItem('confirm_password') || event.target);
  });
  // Chặn gửi trùng và thu thập dữ liệu theo bước hiện tại.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    for (const input of form.querySelectorAll('input')) clearError(input);
    status.hidden = true;
    const body = Object.fromEntries(new view.FormData(form));
    // Phân biệt yêu cầu cấp mã mới với lần gửi mã để xác minh.
    if (code && !code.hidden) {
      if (form.dataset.resending) delete body.otp;
      else if (!/^\d{6}$/.test(body.otp)) {
        showStatus('Vui lòng nhập đủ 6 chữ số.');
        otp.focus();
        return;
      }
    }
    const errors = validateAuthForm(mode, body);
    for (const [field, message] of Object.entries(errors)) {
      const input = form.elements.namedItem(field);
      input.setAttribute('aria-invalid', 'true');
      const error = document.getElementById(`${input.id}-error`);
      error.textContent = message;
      error.hidden = false;
    }
    // Dừng ở biểu mẫu khi còn lỗi để người dùng sửa trước khi gọi API.
    if (Object.keys(errors).length) {
      showStatus('Vui lòng kiểm tra những thông tin được đánh dấu bên dưới.');
      form.elements.namedItem(Object.keys(errors)[0]).focus();
      return;
    }
    // Yêu cầu mã từ liên kết khôi phục trước khi gửi mật khẩu mới.
    if (mode === 'new-password') {
      if (!resetToken) {
        showStatus('Vui lòng mở liên kết đặt lại mật khẩu từ email. Bạn có thể yêu cầu liên kết mới ở trang quên mật khẩu.');
        status.focus();
        return;
      }
      body.token = resetToken;
    }
    button.disabled = true;
    button.textContent = 'Đang xử lý…';
    form.setAttribute('aria-busy', 'true');
    try {
      const data = await operations[mode](body);
      // Chờ máy chủ xác nhận đã tạo tài khoản trước khi chuyển sang đăng nhập.
      if (mode === 'register') {
        if (data.otp_required) {
          verification(true, body.email.trim());
          return;
        }
        view.clearInterval(timer);
        const url = new URL('login.html', location.href);
        url.searchParams.set('registered', '1');
        if (params.has('next')) url.searchParams.set('next', next);
        form.reset();
        location.assign(url.pathname + url.search);
        return;
      }
      // Hiển thị kết quả theo thao tác, dùng thông báo chung khi yêu cầu thư khôi phục.
      form.hidden = true;
      success.hidden = false;
      const message = mode === 'login' ? `Đăng nhập thành công. Chào ${data.user.display_name}!`
        : mode === 'new-password' ? (data.notification === 'accepted'
          ? 'Mật khẩu đã được cập nhật. Email thông báo đã được hệ thống gửi email tiếp nhận. Bạn hãy đăng nhập lại.'
          : 'Mật khẩu đã được cập nhật. Email thông báo đang chờ gửi lại. Bạn hãy đăng nhập bằng mật khẩu mới.')
          : 'Nếu email đã được đăng ký và tài khoản có thể khôi phục, hệ thống sẽ gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư đến và thư mục spam.';
      success.querySelector('p').textContent = message;
      // Xác định trang tiếp theo theo vai trò và đường dẫn quay lại đã kiểm tra.
      if (mode === 'login') {
        const link = success.querySelector('a');
        const destination = loginDestination(data.user.role, params.get('next'), location.href);
        link.href = destination;
        link.textContent = data.user.role === 'admin' ? 'Vào trang quản trị' : 'Tiếp tục khám phá';
        if (data.user.role === 'admin') {
          form.reset();
          location.assign(destination);
          return;
        }
      }
      success.focus();
      resetToken = null;
      form.reset();
      if (mode === 'login') document.dispatchEvent(new view.CustomEvent('memoria:auth-changed'));
    } catch (error) {
      showStatus(authErrorMessage(error));
      status.focus();
    } finally {
      // Khôi phục nút gửi ngay cả khi máy chủ trả lỗi.
      form.removeAttribute('aria-busy');
      button.disabled = false;
      button.textContent = label;
    }
  });
}
