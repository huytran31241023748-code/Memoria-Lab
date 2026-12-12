import { apiRequest } from '../core/api-client.js';

export function openReviewDialog(document, order, item, {request = apiRequest, onSaved = () => {}, review = null} = {}) {
  const make = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
  const overlay = make('div', '', 'review-overlay');
  const dialog = make('section', '', 'review-dialog');
  dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-label', review ? 'Xem đánh giá' : 'Đánh giá sản phẩm');
  const title = make('h2', review ? 'Đánh giá của bạn' : 'Đánh giá sản phẩm');
  const close = make('button', '×', 'review-close'); close.type = 'button'; close.setAttribute('aria-label', 'Đóng');
  const identity = make('p', `${item.product_name} · Đơn hàng #${order.order_code}`, 'review-product');
  const form = make('form');
  const stars = make('fieldset', '', 'review-stars'); stars.append(make('legend', 'Chất lượng sản phẩm'));
  for (let i = 1; i <= 5; i++) {
    const label = make('label'); const input = make('input'); input.type = 'radio'; input.name = 'rating'; input.value = String(i); input.required = true;
    input.checked = review?.rating === i; input.disabled = Boolean(review);
    input.setAttribute('aria-label', `${i} sao`);
    const star = make('span', '★'); star.setAttribute('aria-hidden', 'true');
    label.append(input, star); stars.append(label);
  }
  const label = make('label', 'Nhận xét của bạn (tùy chọn)'); const comment = make('textarea'); comment.maxLength = 2000; comment.value = review?.comment || ''; comment.readOnly = Boolean(review); label.append(comment);
  const imageArea = make('div', '', 'review-images');
  const pickerLabel = make('label', 'Thêm hình ảnh thực tế (tùy chọn, tối đa 3 ảnh PNG/JPG)', 'review-image-note');
  const picker = make('input'); picker.type = 'file'; picker.accept = 'image/jpeg,image/png'; picker.multiple = true;
  pickerLabel.append(make('span', 'Tải ảnh lên (tối đa 3 ảnh, PNG/JPG)', 'review-upload-prompt'));
  let chosen = []; let uploaded = [];
  pickerLabel.append(picker);
  if (!review) imageArea.append(pickerLabel);
  else for (const fileId of review.image_ids || []) {
    if (!Number.isSafeInteger(fileId) || fileId < 1) continue;
    const img = make('img'); img.src = `/api/reviews/images/${fileId}/mine`; img.alt = 'Ảnh đánh giá'; img.loading = 'lazy'; imageArea.append(img);
  }
  const error = make('p', '', 'review-error'); error.setAttribute('role', 'alert');
  const actions = make('div', '', 'review-dialog-actions');
  const cancel = make('button', review ? 'Đóng' : 'Hủy', 'account-action'); cancel.type = 'button'; actions.append(cancel);
  const submit = make('button', 'Gửi đánh giá', 'btn btn--primary'); submit.type = 'submit'; if (!review) actions.append(submit);
  form.append(stars, label, imageArea, error, actions);
  dialog.append(title, close, identity, form); overlay.append(dialog); document.body.append(overlay);
  const previousFocus = document.activeElement;
  const notify = message => {
    const toast = make('div', message, 'review-toast');
    toast.setAttribute('role', 'status'); document.body.append(toast);
    document.defaultView.setTimeout(() => toast.remove(), 6000);
  };
  const dismiss = () => { overlay.remove(); document.removeEventListener('keydown', escape); previousFocus?.focus?.(); };
  const escape = event => { if (event.key === 'Escape' && !submit.disabled) dismiss(); };
  document.addEventListener('keydown', escape); close.addEventListener('click', dismiss); cancel.addEventListener('click', dismiss);
  picker.addEventListener('change', () => { chosen = [...picker.files]; uploaded = []; error.textContent = ''; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const checked = form.querySelector('input[name="rating"]:checked');
    const rating = Number(checked?.value); const text = comment.value.trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) { error.textContent = 'Vui lòng chọn từ 1 đến 5 sao.'; return; }
    if ([...text].length > 2000) { error.textContent = 'Nhận xét không vượt quá 2.000 ký tự.'; return; }
    if (chosen.length > 3 || chosen.some(file => !['image/jpeg','image/png'].includes(file.type) || file.size < 1 || file.size > 10000000)) { error.textContent = 'Chọn tối đa 3 ảnh PNG/JPG, mỗi ảnh không quá 10 MB.'; return; }
    submit.disabled = true; close.disabled = true; cancel.disabled = true; picker.disabled = true; error.textContent = '';
    try {
      while (uploaded.length < chosen.length) {
        const file = chosen[uploaded.length];
        const start = await request('uploads', {method:'POST',body:JSON.stringify({purpose:'source',mime_type:file.type,size_bytes:file.size})});
        const data = start?.data;
        if (!start?.success || !Number.isSafeInteger(data?.file_id) || data.file_id < 1 || data.upload_method !== 'PUT' || new URL(data.upload_url).protocol !== 'https:') throw new Error('INVALID_UPLOAD');
        const result = await document.defaultView.fetch(data.upload_url, {method:'PUT',headers:data.upload_headers,body:file,credentials:'omit'});
        if (!result.ok) throw new Error('UPLOAD_FAILED');
        const done = await request(`uploads/${data.file_id}/complete`, {method:'POST',body:'{}'});
        if (!done?.success || done.data?.file_id !== data.file_id || done.data?.status !== 'ready') throw new Error('UPLOAD_NOT_READY');
        uploaded.push(data.file_id);
      }
      const body = {order_item_id:item.order_item_id,rating,comment:text};
      if (uploaded.length) body.file_ids = uploaded;
      const response = await request(`reviews/products/${item.product_id}`, { method:'POST', body:JSON.stringify(body) });
      if (!response?.success || !response.data?.review_id) throw new Error('INVALID_REVIEW');
      onSaved(response.data); dismiss();
      notify('Cảm ơn bạn! Đánh giá đã được ghi nhận.');
    } catch (failure) {
      error.textContent = failure.code === 'REVIEW_ALREADY_EXISTS' ? 'Bạn đã đánh giá sản phẩm này. Vui lòng tải lại đơn hàng.' : 'Không thể gửi đánh giá. Vui lòng thử lại.';
      notify(error.textContent);
    } finally { submit.disabled = false; close.disabled = false; cancel.disabled = false; picker.disabled = false; }
  });
  close.focus();
  return {close:dismiss};
}
