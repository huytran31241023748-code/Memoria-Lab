import { apiRequest } from '../core/api-client.js';
import { authErrorMessage } from './request.js';

// Hiển thị ảnh ở những vị trí chỉ cần đọc thông tin tài khoản.
export function mountAccountAvatarDisplay(document) {
  const image = document.querySelector('[data-avatar-image]');
  const fallback = image?.parentElement?.querySelector('svg');
  if (!image || !fallback || image.dataset.avatarDisplayMounted === 'true') return;
  image.dataset.avatarDisplayMounted = 'true';
  let userId = null;
  let generation = 0;
  const clearImage = () => { image.removeAttribute('src'); image.hidden = true; fallback.hidden = false; };
  image.addEventListener('error', clearImage);

  // Bỏ qua ảnh trả về muộn nếu phiên trên trang đã thay đổi.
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

// Khởi tạo hộp đổi ảnh riêng cho khu vực quản lý hồ sơ.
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
  const remove = dialog.querySelector('[data-avatar-remove]');
  let confirming = false;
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
  // Dọn lựa chọn và ảnh xem trước để lần mở sau bắt đầu với dữ liệu mới.
  const reset = () => {
    confirming = false;
    dialog.removeAttribute('data-confirm-remove');
    remove.classList.remove('account-action');
    if (remove.previousElementSibling === cancel) cancel.before(remove);
    remove.textContent = 'Xóa avatar';
    if (blobUrl) view.URL.revokeObjectURL(blobUrl);
    blobUrl = null; chosen = null; input.value = '';
    preview.removeAttribute('src'); preview.hidden = true; save.disabled = true; say('');
  };
  const clearImage = () => { image.removeAttribute('src'); image.hidden = true; fallback.removeAttribute('hidden'); };
  image.addEventListener('error', clearImage);
  async function refresh(version) {
    const response = await apiRequest('auth/avatar', { cache: 'no-store', signal: AbortSignal.timeout(120000) });
    if (version !== generation || !userId) return;
    remove.hidden = !response?.data?.url;
    if (!response?.data?.url) { clearImage(); return; }
    const url = new URL(response.data.url);
    if (url.protocol !== 'https:') throw new Error('INVALID_AVATAR_URL');
    image.src = url.href; image.hidden = false; fallback.setAttribute('hidden', '');
    if (dialog.open && !chosen) { preview.src = url.href; preview.hidden = false; }
  }
  // Đồng bộ ảnh đang hiển thị khi tài khoản trên trang thay đổi.
  document.addEventListener('memoria:account-profile', event => {
    const id = event.detail?.id ?? null;
    if (id === userId) return;
    userId = id; const version = ++generation;
    remove.hidden = true; clearImage(); reset();
    if (dialog.open) dialog.close();
    if (id) refresh(version).catch(() => { if (version === generation) clearImage(); });
  });
  // Chuẩn bị hộp thoại theo tình trạng ảnh hiện có của tài khoản.
  open.addEventListener('click', () => {
    if (!userId || busy) return;
    reset();
    if (!image.hidden) { preview.src = image.src; preview.hidden = false; }
    dialog.showModal();
  });
  cancel.addEventListener('click', () => { if (!busy) dialog.close(); });
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  dialog.addEventListener('close', () => { reset(); open.focus(); });
  pick.addEventListener('click', () => input.click());
  // Kiểm tra tệp từ cả hộp chọn ảnh và thao tác kéo thả.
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
  // Yêu cầu xác nhận trước khi gửi lệnh xóa ảnh hiện tại.
  remove.addEventListener('click', () => {
    if (busy || remove.hidden || !userId) return;
    if (confirming) return update(true);
    reset();
    confirming = true;
    dialog.setAttribute('data-confirm-remove', '');
    remove.classList.add('account-action');
    cancel.after(remove);
    cancel.focus();
    if (!image.hidden) { preview.src = image.src; preview.hidden = false; }
    remove.textContent = 'Xác nhận xóa';
    say('Xóa ảnh đại diện hiện tại và dùng ảnh mặc định?');
  });
  save.addEventListener('click', () => update(false));
  // Ghi nhớ lần mở hiện tại để bỏ qua kết quả cũ trong lúc chờ máy chủ.
  async function update(deleting) {
    if ((!deleting && !chosen) || !userId || busy) return;
    const file = chosen; const version = generation;
    busy = true; dialog.setAttribute('aria-busy', 'true');
    for (const element of [save, cancel, pick, input, remove]) element.disabled = true;
    say(deleting ? 'Đang xóa ảnh đại diện…' : 'Đang tải ảnh đại diện…');
    try {
      // Chỉ báo cho các khu vực khác xóa ảnh sau khi máy chủ xác nhận.
      if (deleting) {
        const result = await apiRequest('auth/avatar', { method: 'DELETE', signal: AbortSignal.timeout(15000) });
        if (version !== generation) return;
        if (!result?.success || result.data?.file_id !== null) throw new Error('INVALID_RESPONSE');
        remove.hidden = true;
        clearImage();
        document.dispatchEvent(new view.CustomEvent('memoria:avatar-changed'));
        dialog.close();
        return;
      }
      // Xin địa chỉ tải lên và kiểm tra phương thức, giao thức cùng mã tệp được cấp.
      const result = await apiRequest('auth/avatar/uploads', {
        method: 'POST', body: JSON.stringify({ mime_type: file.type, size_bytes: file.size }),
        signal: AbortSignal.timeout(120000),
      });
      if (version !== generation) return;
      const upload = result?.data;
      if (!Number.isSafeInteger(upload?.file_id) || upload.file_id < 1
        || new URL(upload.upload_url).protocol !== 'https:' || upload.upload_method !== 'PUT') throw new Error('INVALID_UPLOAD_RESPONSE');
      // Gửi ảnh trực tiếp đến kho lưu trữ và loại cookie tài khoản khỏi yêu cầu.
      const sent = await view.fetch(upload.upload_url, {
        method: 'PUT', headers: upload.upload_headers, body: file, credentials: 'omit',
        signal: AbortSignal.timeout(120000),
      });
      if (!sent.ok) throw new Error('AVATAR_UPLOAD_FAILED');
      if (version !== generation) return;
      // Yêu cầu máy chủ kiểm tra và gắn tệp đã tải vào hồ sơ trước khi báo đổi ảnh thành công.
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
      // Phân biệt lỗi cấu hình kho tệp với lỗi truyền ảnh để hướng dẫn khách thử lại.
      const messages = {
        FILE_STORAGE_NOT_CONFIGURED: 'Chưa thể tải ảnh lên lúc này. Vui lòng thử lại sau.',
        AVATAR_UPLOAD_FAILED: 'Không tải được ảnh lên. Vui lòng thử lại.',
      };
      say(messages[error.code || error.message] || authErrorMessage(error));
    } finally {
      busy = false; dialog.removeAttribute('aria-busy');
      for (const element of [cancel, pick, input, remove]) element.disabled = false;
      save.disabled = !chosen;
    }
  }
}
