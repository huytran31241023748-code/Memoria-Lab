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
  const reset = () => {
    form.reset();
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
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!userId || busy) return;
    const data = Object.fromEntries(new document.defaultView.FormData(form));
    if (!data.current_password) {
      say('Vui lòng nhập mật khẩu hiện tại.');
      fields.namedItem('current_password').focus();
      return;
    }
    const errors = validateAuthForm('new-password', data);
    if (Object.keys(errors).length) {
      const [name, message] = Object.entries(errors)[0];
      say(message);
      fields.namedItem(name).focus();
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
  const genderLabels = new Map([...gender.options].filter(option => option.value)
    .map(option => [option.value, option.textContent]));
  const controls = [name, phone, birthDate, gender, cancel, save];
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
