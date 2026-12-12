import { apiRequest } from '../core/api-client.js';
import { authErrorMessage } from './request.js';

export function mountAccountAvatarDisplay(document) {
  const image = document.querySelector('[data-avatar-image]');
  const fallback = image?.parentElement?.querySelector('svg');
  if (!image || !fallback || image.dataset.avatarDisplayMounted === 'true') return;
  image.dataset.avatarDisplayMounted = 'true';
  let userId = null;
  let generation = 0;
  const clearImage = () => { image.removeAttribute('src'); image.hidden = true; fallback.hidden = false; };
  image.addEventListener('error', clearImage);

  async function refresh(version) {
    const response = await apiRequest('auth/avatar', { cache: 'no-store', signal: AbortSignal.timeout(120000) });
    if (version !== generation || !userId) return;
    if (!response?.data?.url) { clearImage(); return; }
    const url = new URL(response.data.url);
    if (url.protocol !== 'https:') throw new Error('INVALID_AVATAR_URL');
    image.src = url.href;
    image.hidden = false;
    fallback.hidden = true;
  }

  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id === userId) return;
    userId = id;
    const version = ++generation;
    clearImage();
    if (id) refresh(version).catch(() => { if (version === generation) clearImage(); });
  });
}

export function mountAccountAvatar(document) {
  const dialog = document.querySelector('[data-avatar-dialog]');
  if (!dialog) return;
  const view = document.defaultView;
  const open = document.querySelector('[data-avatar-open]');
  const pick = dialog.querySelector('[data-avatar-pick]');
  const input = dialog.querySelector('[data-avatar-file]');
  const drop = dialog.querySelector('[data-avatar-drop]');
  const preview = dialog.querySelector('[data-avatar-preview]');
  const save = dialog.querySelector('[data-avatar-save]');
  const cancel = dialog.querySelector('[data-avatar-cancel]');
  const status = dialog.querySelector('[data-avatar-status]');
  const image = document.querySelector('[data-avatar-image]');
  const fallback = image.parentElement.querySelector('svg');
  let userId = null;
  let generation = 0;
  let chosen = null;
  let blobUrl = null;
  let busy = false;
  const say = text => { status.textContent = text; status.hidden = !text; };
  const reset = () => {
    if (blobUrl) view.URL.revokeObjectURL(blobUrl);
    blobUrl = null; chosen = null; input.value = '';
    preview.removeAttribute('src'); preview.hidden = true; save.disabled = true; say('');
  };
  const clearImage = () => { image.removeAttribute('src'); image.hidden = true; fallback.removeAttribute('hidden'); };
  image.addEventListener('error', clearImage);
  async function refresh(version) {
    const response = await apiRequest('auth/avatar', { cache: 'no-store', signal: AbortSignal.timeout(120000) });
    if (version !== generation || !userId) return;
    if (!response?.data?.url) { clearImage(); return; }
    const url = new URL(response.data.url);
    if (url.protocol !== 'https:') throw new Error('INVALID_AVATAR_URL');
    image.src = url.href; image.hidden = false; fallback.setAttribute('hidden', '');
  }
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id === userId) return;
    userId = id; const version = ++generation;
    clearImage(); reset();
    if (dialog.open) dialog.close();
    if (id) refresh(version).catch(() => { if (version === generation) clearImage(); });
  });
  open.addEventListener('click', () => {
    if (!userId || busy) return;
    reset(); dialog.showModal();
  });
  cancel.addEventListener('click', () => { if (!busy) dialog.close(); });
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => { reset(); open.focus(); });
  pick.addEventListener('click', () => input.click());
  function choose(files) {
    if (busy) return;
    reset();
    if (files.length !== 1) { say('Vui lòng chọn đúng một ảnh.'); return; }
    const file = files[0];
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      say('Chỉ nhận ảnh JPEG, PNG hoặc WebP.'); return;
    }
    if (file.size < 1 || file.size > 10000000) { say('Ảnh phải lớn hơn 0 và không vượt quá 10 MB.'); return; }
    chosen = file; blobUrl = view.URL.createObjectURL(file);
    preview.src = blobUrl; preview.hidden = false; save.disabled = false;
  }
  input.addEventListener('change', () => { const files = [...input.files]; if (files.length) choose(files); });
  for (const name of ['dragenter', 'dragover']) drop.addEventListener(name, event => {
    event.preventDefault(); if (!busy) drop.classList.add('is-dragging');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-dragging'));
  drop.addEventListener('drop', event => {
    event.preventDefault(); drop.classList.remove('is-dragging'); choose([...event.dataTransfer.files]);
  });
  save.addEventListener('click', async () => {
    if (!chosen || !userId || busy) return;
    const file = chosen; const version = generation;
    busy = true; dialog.setAttribute('aria-busy', 'true');
    for (const element of [save, cancel, pick, input]) element.disabled = true;
    say('Đang tải ảnh đại diện…');
    try {
      const result = await apiRequest('auth/avatar/uploads', {
        method: 'POST', body: JSON.stringify({ mime_type: file.type, size_bytes: file.size }),
        signal: AbortSignal.timeout(120000),
      });
      if (version !== generation) return;
      const upload = result?.data;
      if (!Number.isSafeInteger(upload?.file_id) || upload.file_id < 1
        || new URL(upload.upload_url).protocol !== 'https:' || upload.upload_method !== 'PUT') throw new Error('INVALID_UPLOAD_RESPONSE');
      const sent = await view.fetch(upload.upload_url, {
        method: 'PUT', headers: upload.upload_headers, body: file, credentials: 'omit',
        signal: AbortSignal.timeout(120000),
      });
      if (!sent.ok) throw new Error('AVATAR_UPLOAD_FAILED');
      if (version !== generation) return;
      const completed = await apiRequest(`auth/avatar/uploads/${upload.file_id}/complete`, {
        method: 'POST', body: '{}', signal: AbortSignal.timeout(120000),
      });
      if (version !== generation) return;
      if (completed?.data?.avatarChanged !== true) throw new Error('INVALID_UPLOAD_RESPONSE');
      document.dispatchEvent(new view.CustomEvent('memoria:avatar-changed'));
      await refresh(version);
      dialog.close();
    } catch (error) {
      if (version !== generation) return;
      const messages = {
        FILE_STORAGE_NOT_CONFIGURED: 'Chưa thể tải ảnh lên lúc này. Vui lòng thử lại sau.',
        AVATAR_UPLOAD_FAILED: 'Không tải được ảnh lên. Vui lòng thử lại.',
      };
      say(messages[error.code || error.message] || authErrorMessage(error));
    } finally {
      busy = false; dialog.removeAttribute('aria-busy');
      for (const element of [cancel, pick, input]) element.disabled = false;
      save.disabled = !chosen;
    }
  });
}
