import { apiRequest } from '../core/api-client.js';
import { authErrorMessage } from './request.js';
import { validateAuthForm } from './validation.js';

export function mountPasswordChange(document, location = document.defaultView.location) {
  const form = document.querySelector('[data-password-change-form]');
  if (!form) return;
  const fields = form.elements;
  const status = form.querySelector('[data-password-status]');
  const show = form.querySelector('[data-password-show]');
  const button = form.querySelector('[type="submit"]');
  let userId = null;
  let generation = 0;
  let busy = false;
  const say = message => { status.textContent = message; status.hidden = !message; };
  const inputs = [...form.querySelectorAll('input[required]')];
  const confirmation = fields.namedItem('confirm_password');
  const touched = new Set();
  const hints = new Map();
  form.noValidate = true;

  function validateFields() {
    const data = Object.fromEntries(new document.defaultView.FormData(form));
    const errors = validateAuthForm('new-password', data);
    if (!data.password) errors.password = 'Vui lòng nhập mật khẩu mới.';
    if (!data.confirm_password) errors.confirm_password = 'Vui lòng xác nhận mật khẩu mới.';
    if (!data.current_password) errors.current_password = 'Vui lòng nhập mật khẩu hiện tại.';
    else if (data.current_password.length > 256 || !data.current_password.isWellFormed()) {
      errors.current_password = 'Mật khẩu hiện tại không hợp lệ.';
    }
    return { data, errors };
  }

  function displayError(input, message) {
    const hint = hints.get(input);
    // Mật khẩu cũ có thể được tạo theo chính sách trước đây. Chỉ nhắc định dạng, để máy chủ xác thực.
    const warn = input.name === 'current_password' && input.value && !message
      && validateAuthForm('login', { password: input.value }).password;
    hint.textContent = message || (warn ? 'Mật khẩu không theo định dạng hiện hành. Vui lòng kiểm tra lại.' : '');
    hint.hidden = !hint.textContent;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  for (const input of inputs) {
    const hint = document.createElement('small');
    hint.id = 'change-error-' + input.name;
    hint.className = 'account-profile-status--error';
    hint.setAttribute('aria-live', 'polite');
    hint.hidden = true;
    input.after(hint);
    hints.set(input, hint);
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '));
    input.addEventListener('blur', () => {
      if (busy) return;
      touched.add(input);
      displayError(input, validateFields().errors[input.name]);
    });
    input.addEventListener('input', () => {
      if (busy) return;
      say('');
      const { errors } = validateFields();
      if (input === confirmation) touched.add(input);
      if (touched.has(input)) displayError(input, errors[input.name]);
      if (input.name === 'password' && (confirmation.value || touched.has(confirmation))) {
        displayError(confirmation, errors.confirm_password);
      }
    });
  }
  const reset = () => {
    form.reset();
    touched.clear();
    for (const input of inputs) displayError(input, '');
    for (const input of form.querySelectorAll('[autocomplete]')) input.type = 'password';
    say('');
  };
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id !== userId) { userId = id; generation++; reset(); }
  });
  document.defaultView.addEventListener('hashchange', () => {
    if (location.hash !== '#password') reset();
  });
  show.addEventListener('change', () => {
    for (const input of form.querySelectorAll('[autocomplete]')) input.type = show.checked ? 'text' : 'password';
  });
  // Chặn gửi lặp khi đang đổi mật khẩu. Giữ dữ liệu biểu mẫu cho lỗi có thể sửa và xử lý riêng khi máy chủ báo phiên hết hiệu lực.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!userId || busy) return;
    const { data, errors } = validateFields();
    say('');
    for (const input of inputs) {
      touched.add(input);
      displayError(input, errors[input.name]);
    }
    const firstError = inputs.find(input => errors[input.name]);
    if (firstError) {
      firstError.focus();
      return;
    }
    busy = true;
    const version = generation;
    const controls = [...form.querySelectorAll('input, button')];
    for (const control of controls) control.disabled = true;
    form.setAttribute('aria-busy', 'true');
    say('Đang cập nhật mật khẩu…');
    try {
      const result = await apiRequest('auth/password-change', {
        method: 'POST', body: JSON.stringify(data), cache: 'no-store',
        signal: AbortSignal.timeout(120000),
      });
      if (!result?.success || result.data?.passwordChanged !== true) throw new Error('INVALID_AUTH_RESPONSE');
      if (version !== generation) return;
      reset();
      location.assign('/login.html?password_changed=1');
    } catch (error) {
      if (version !== generation) return;
      const messages = {
        CURRENT_PASSWORD_INVALID: 'Mật khẩu hiện tại không đúng.',
        PASSWORD_CHANGE_CONFLICT: 'Thông tin đăng nhập đã thay đổi. Vui lòng đăng nhập lại.',
      };
      say(messages[error.code] || (error.code === 'VALIDATION_ERROR' ? error.message : authErrorMessage(error)));
      if (error.status === 401) {
        reset();
        document.dispatchEvent(new document.defaultView.CustomEvent('memoria:auth-changed'));
      }
    } finally {
      busy = false;
      form.removeAttribute('aria-busy');
      for (const control of controls) control.disabled = false;
    }
  });
}

export async function editAccountProfile(profile) {
  const result = await apiRequest('auth/me', {
    method: 'PATCH',
    body: JSON.stringify(profile),
    cache: 'no-store',
    signal: AbortSignal.timeout(120000),
  });
  if (!result?.success || typeof result.data?.display_name !== 'string') throw new Error('INVALID_AUTH_RESPONSE');
  return result.data;
}

export function mountAccountProfile(document) {
  const form = document.querySelector('[data-profile-form]');
  if (!form) return;
  const summary = document.querySelector('[data-profile-summary]');
  const edit = document.querySelector('[data-profile-edit]');
  const cancel = document.querySelector('[data-profile-cancel]');
  const save = form.querySelector('[type="submit"]');
  const status = document.querySelector('[data-profile-status]');
  const name = form.elements.namedItem('display_name');
  const phone = form.elements.namedItem('phone');
  const birthDate = form.elements.namedItem('birth_date');
  const gender = form.elements.namedItem('gender');
  const genderLabels = new Map([['male', 'Nam'], ['female', 'Nữ'], ['other', 'Khác']]);
  const controls = [name, phone, birthDate, ...gender, cancel, save];
  birthDate.max = new Date().toISOString().slice(0, 10);
  let current = null;
  let sessionVersion = 0;

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.hidden = !message;
    status.classList.toggle('account-profile-status--error', isError);
  }

  function render(profile) {
    const fields = {
      name: profile?.display_name,
      email: profile?.email,
      phone: profile ? (profile.phone || 'Chưa cập nhật') : '',
      'birth-date': profile?.birth_date?.split('-').reverse().join('/'),
      'created-at': profile?.created_at?.split('-').reverse().join('/'),
      gender: genderLabels.get(profile?.gender),
    };
    for (const [field, value] of Object.entries(fields)) {
      for (const element of document.querySelectorAll(`[data-profile-${field}]`)) {
        element.textContent = value ?? '';
      }
    }
  }

  function toggleEdit(editing) {
    form.hidden = !editing;
    summary.hidden = editing;
    edit.hidden = editing;
  }

  document.addEventListener('memoria:account-profile', event => {
    if (current?.id !== event.detail?.id) {
      sessionVersion++;
      toggleEdit(false);
      form.reset();
      showStatus('');
    }
    current = event.detail;
    render(current);
  });

  edit.addEventListener('click', () => {
    if (!current) return;
    name.value = current.display_name;
    phone.value = current.phone ?? '';
    birthDate.value = current.birth_date ?? '';
    gender.value = current.gender ?? '';
    showStatus('');
    toggleEdit(true);
    name.focus();
  });

  cancel.addEventListener('click', () => {
    toggleEdit(false);
    showStatus('');
    edit.focus();
  });

  // Khóa thao tác hồ sơ trong lúc lưu, phản ánh dữ liệu do máy chủ trả về rồi mới cập nhật trạng thái hiển thị.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!current || save.disabled) return;
    const version = sessionVersion;
    const profile = {
      display_name: name.value.trim(),
      phone: phone.value.trim(),
      birth_date: birthDate.value || null,
      gender: gender.value || null,
    };
    if (!profile.display_name || [...profile.display_name].length > 100) {
      showStatus('Họ và tên phải có 1–100 ký tự.', true);
      name.focus();
      return;
    }
    for (const control of controls) control.disabled = true;
    form.setAttribute('aria-busy', 'true');
    showStatus('Đang lưu thông tin…');
    try {
      const updated = await editAccountProfile(profile);
      if (version !== sessionVersion) return;
      current = updated;
      render(updated);
      document.dispatchEvent(new document.defaultView.CustomEvent('memoria:profile-name-changed', { detail: updated }));
      toggleEdit(false);
      showStatus('Đã lưu thông tin tài khoản.');
      edit.focus();
    } catch (error) {
      if (version !== sessionVersion) return;
      showStatus(error.code === 'VALIDATION_ERROR' ? error.message : authErrorMessage(error), true);
      if (error.status === 401) {
        document.dispatchEvent(new document.defaultView.CustomEvent('memoria:auth-changed'));
      }
    } finally {
      for (const control of controls) control.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}
