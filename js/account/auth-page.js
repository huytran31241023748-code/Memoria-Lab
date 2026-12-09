import { submitRegistration } from './registration.js';
import { submitLogin } from './login.js';
import { validateAuthForm } from './validation.js';
import { authErrorMessage } from './request.js';
import { mountAuthNavigation } from './navigation.js';

export function mountAuthPage(document, location = document.defaultView.location) {
  const form = document.querySelector('[data-auth-form]');
  if (!form || form.dataset.mounted) return;
  form.dataset.mounted = 'true';
  const view = document.defaultView;
  const mode = form.dataset.authForm;
  if (!['login', 'register'].includes(mode)) return;
  const params = new URL(location.href).searchParams;
  const next = mountAuthNavigation(document, location);
  const button = form.querySelector('[type="submit"]');
  const label = button.textContent;
  const status = document.querySelector('[data-form-status]');
  const success = document.querySelector('[data-auth-success]');
  const operations = { login: submitLogin, register: submitRegistration };
  const showStatus = message => { status.textContent = message; status.hidden = false; };
  if (mode === 'login' && params.get('registered') === '1') showStatus('Đăng ký thành công. Bạn hãy đăng nhập để tiếp tục.');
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
    button.disabled = true;
    button.textContent = 'Đang xử lý…';
    form.setAttribute('aria-busy', 'true');
    try {
      const data = await operations[mode](body);
      if (mode === 'register') {
        const url = new URL('login.html', location.href);
        url.searchParams.set('registered', '1');
        if (params.has('next')) url.searchParams.set('next', next);
        form.reset();
        location.assign(url.pathname + url.search);
        return;
      }
      form.hidden = true;
      success.hidden = false;
      const message = `Đăng nhập thành công. Chào ${data.user.display_name}!`;
      success.querySelector('p').textContent = message;
      if (mode === 'login') {
        const link = success.querySelector('a');
        link.href = next;
        link.textContent = 'Tiếp tục khám phá →';
      }
      success.focus();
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
