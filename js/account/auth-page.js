import { submitRegistration } from './registration.js';
import { submitLogin } from './login.js';
import { submitPasswordReset, completePasswordReset } from './password-reset.js';
import { validateAuthForm } from './validation.js';
import { authErrorMessage } from './request.js';
import { loginDestination, mountAuthNavigation } from './navigation.js';

export function mountAuthPage(document, location = document.defaultView.location) {
  const form = document.querySelector('[data-auth-form]');
  if (!form || form.dataset.mounted) return;
  form.dataset.mounted = 'true';
  const view = document.defaultView;
  let mode = form.dataset.authForm;
  const params = new URL(location.href).searchParams;
  let resetToken = null;
  // Lien kết reset thực dùng token; mode=new chỉ để xem màn hình, không xác nhận email.
  if (mode === 'password-reset' && (params.has('token') || params.get('mode') === 'new')) {
    mode = 'new-password';
    resetToken = params.get('token');
    form.querySelector('[data-reset-request]').hidden = true;
    form.querySelector('[data-reset-complete]').hidden = false;
    document.querySelector('#auth-title').textContent = 'Đặt lại mật khẩu';
    document.querySelector('[data-auth-description]').textContent = 'Tạo mật khẩu mới để tiếp tục lưu giữ những khoảnh khắc của bạn.';
    document.title = 'Đặt lại mật khẩu | Memoria Lab';
    form.querySelector('[type="submit"]').textContent = 'Cập nhật mật khẩu';
    // Không giữ token trong URL/referrer khi người dùng điều hướng khỏi trang.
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
  code?.querySelector('[data-edit-email]').addEventListener('click', () => {
    if (!button.disabled) verification(false);
  });
  resend?.addEventListener('click', () => {
    if (button.disabled) return;
    form.dataset.resending = 'true';
    form.requestSubmit(button);
    delete form.dataset.resending;
  });
  const status = document.querySelector('[data-form-status]');
  const success = document.querySelector('[data-auth-success]');
  const operations = { login: submitLogin, register: submitRegistration, 'password-reset': submitPasswordReset, 'new-password': completePasswordReset };
  const showStatus = message => { status.textContent = message; status.hidden = false; };
  if (mode === 'login' && params.get('registered') === '1') showStatus('Đăng ký thành công. Bạn hãy đăng nhập để tiếp tục.');
  if (mode === 'login' && params.get('password_changed') === '1') showStatus('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.');
  button.disabled = false;
  for (const toggle of form.querySelectorAll('[data-toggle-password]')) {
    toggle.addEventListener('click', () => {
      const input = form.elements.namedItem(toggle.dataset.togglePassword);
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(visible));
      toggle.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  }
  function clearError(input) {
    input.removeAttribute('aria-invalid');
    const error = document.getElementById(`${input.id}-error`);
    if (error) { error.hidden = true; error.textContent = ''; }
  }
  form.addEventListener('input', event => {
    clearError(event.target);
    if (event.target.name === 'password') clearError(form.elements.namedItem('confirm_password') || event.target);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    for (const input of form.querySelectorAll('input')) clearError(input);
    status.hidden = true;
    const body = Object.fromEntries(new view.FormData(form));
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
    if (Object.keys(errors).length) {
      showStatus('Vui lòng kiểm tra những thông tin được đánh dấu bên dưới.');
      form.elements.namedItem(Object.keys(errors)[0]).focus();
      return;
    }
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
      form.hidden = true;
      success.hidden = false;
      const message = mode === 'login' ? `Đăng nhập thành công. Chào ${data.user.display_name}!`
        : mode === 'new-password' ? (data.notification === 'accepted'
          ? 'Mật khẩu đã được cập nhật. Email thông báo đã được hệ thống gửi email tiếp nhận. Bạn hãy đăng nhập lại.'
          : 'Mật khẩu đã được cập nhật. Email thông báo đang chờ gửi lại. Bạn hãy đăng nhập bằng mật khẩu mới.')
          : 'Nếu email đã được đăng ký và tài khoản có thể khôi phục, hệ thống sẽ gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư đến và thư mục spam.';
      success.querySelector('p').textContent = message;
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
      form.removeAttribute('aria-busy');
      button.disabled = false;
      button.textContent = label;
    }
  });
}
