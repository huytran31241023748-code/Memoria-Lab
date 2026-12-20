import { apiRequest } from '../core/api-client.js';

// Dùng chung hộp thoại cho lần gửi mới và lúc xem lại đánh giá đã lưu.
export function openReviewDialog(document, order, item, {request = apiRequest, onSaved = () => {}, review = null} = {}) {
  const make = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
  const overlay = make('div', '', 'review-overlay');
  const dialog = make('section', '', 'review-dialog');
  dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-label', review ? 'Xem đánh giá' : 'Đánh giá sản phẩm');
  const title = make('h2', review ? 'Đánh giá của bạn' : 'Đánh giá sản phẩm');
  const close = make('button', '×', 'review-close'); close.type = 'button'; close.setAttribute('aria-label', 'Đóng');
  const identity = make('p', `${item.product_name} · Đơn hàng #${order.order_code}`, 'review-product');
  const form = make('form');
  // Mỗi mức sao là một lựa chọn. Khi xem lại, giữ nguyên điểm đã chấm.
  const stars = make('fieldset', '', 'review-stars'); stars.append(make('legend', 'Chất lượng sản phẩm'));
  for (let i = 1; i <= 5; i++) {
    const label = make('label'); const input = make('input'); input.type = 'radio'; input.name = 'rating'; input.value = String(i); input.required = true;
    input.checked = review?.rating === i; input.disabled = Boolean(review);
    input.setAttribute('aria-label', `${i} sao`);
    const star = make('span', '★'); star.setAttribute('aria-hidden', 'true');
    label.append(input, star); stars.append(label);
  }
  const label = make('label', 'Nhận xét của bạn (tùy chọn)'); const comment = make('textarea'); comment.maxLength = 2000; comment.value = review?.comment || ''; comment.readOnly = Boolean(review); label.append(comment);
  // Tách ảnh đang chọn, ảnh đã tải và đường dẫn xem trước để xử lý khi gửi lại.
  const imageArea = make('div', '', 'review-images');
  const pickerLabel = make('label', 'Thêm hình ảnh thực tế (tùy chọn, tối đa 3 ảnh PNG/JPG)', 'review-image-note');
  const picker = make('input'); picker.type = 'file'; picker.accept = 'image/jpeg,image/png'; picker.multiple = true;
  pickerLabel.append(make('span', 'Tải ảnh lên (tối đa 3 ảnh, PNG/JPG)', 'review-upload-prompt'));
  let chosen = []; let uploaded = []; let previewUrls = []; let stream = null; let cameraVersion = 0; let closed = false;
  pickerLabel.append(picker);
  const preview = make('div', '', 'review-image-previews');
  preview.setAttribute('aria-live', 'polite');
  // Chuẩn bị vùng camera nhưng chỉ mở khi khách yêu cầu chụp.
  const cameraButton = make('button', 'Chụp ảnh', 'account-action'); cameraButton.type = 'button';
  const cameraArea = make('div', '', 'review-camera'); cameraArea.hidden = true;
  const video = make('video'); video.autoplay = true; video.playsInline = true; video.muted = true;
  const capture = make('button', 'Chụp', 'btn btn--primary'); capture.type = 'button';
  const stopCameraButton = make('button', 'Đóng camera', 'account-action'); stopCameraButton.type = 'button';
  cameraArea.append(video, capture, stopCameraButton);
  // Hiện công cụ thêm ảnh khi viết mới hoặc đọc ảnh của chính người mua khi xem lại.
  if (!review) imageArea.append(pickerLabel, cameraButton, cameraArea, preview);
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
  // Thông báo kết quả ở ngoài biểu mẫu để vẫn đọc được sau khi đóng.
  const notify = message => {
    const toast = make('div', message, 'review-toast');
    toast.setAttribute('role', 'status'); document.body.append(toast);
    document.defaultView.setTimeout(() => toast.remove(), 6000);
  };
  // Dừng luồng camera và thu hồi đường dẫn ảnh tạm khi đóng hộp thoại.
  const stopCamera = () => { cameraVersion++; stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; cameraArea.hidden = true; };
  const clearPreview = () => { previewUrls.forEach(url => document.defaultView.URL.revokeObjectURL(url)); previewUrls = []; preview.replaceChildren(); };
  const dismiss = () => { closed = true; stopCamera(); clearPreview(); overlay.remove(); document.removeEventListener('keydown', escape); previousFocus?.focus?.(); };
  const escape = event => { if (event.key === 'Escape' && !submit.disabled) dismiss(); };
  document.addEventListener('keydown', escape); close.addEventListener('click', dismiss); cancel.addEventListener('click', dismiss);
  // Vẽ lại danh sách ảnh sau mỗi lần thêm hoặc bỏ một ảnh.
  function renderPreview() {
    clearPreview();
    chosen.forEach((file, index) => {
      const wrapper = make('div', '', 'review-image-preview');
      const image = make('img'); image.alt = `Ảnh đã chọn ${index + 1}`;
      image.src = document.defaultView.URL.createObjectURL(file); previewUrls.push(image.src);
      const remove = make('button', '×', 'review-image-remove'); remove.type = 'button';
      remove.setAttribute('aria-label', `Xóa ảnh ${index + 1}`);
      remove.addEventListener('click', () => { chosen.splice(index, 1); uploaded = []; renderPreview(); });
      wrapper.append(image, remove); preview.append(wrapper);
    });
  }
  // Kiểm tra giới hạn ảnh cho cả tệp có sẵn và ảnh vừa chụp.
  function addFiles(files) {
    if (chosen.length + files.length > 3 || files.some(file => !['image/jpeg', 'image/png'].includes(file.type) || file.size < 1 || file.size > 10000000)) {
      error.textContent = 'Chọn tối đa 3 ảnh PNG/JPG, mỗi ảnh không quá 10 MB.'; return;
    }
    chosen.push(...files); uploaded = []; error.textContent = ''; renderPreview();
  }
  picker.addEventListener('change', () => { addFiles([...picker.files]); picker.value = ''; });
  // Bỏ qua quyền camera được cấp muộn nếu người dùng đã đóng hoặc đang gửi đánh giá.
  cameraButton.addEventListener('click', async () => {
    if (chosen.length >= 3) { error.textContent = 'Bạn đã chọn đủ 3 ảnh.'; return; }
    if (!document.defaultView.navigator.mediaDevices?.getUserMedia) { error.textContent = 'Camera không khả dụng. Bạn có thể tải ảnh lên từ thiết bị.'; return; }
    stopCamera();
    const version = cameraVersion;
    cameraButton.disabled = true;
    try {
      const next = await document.defaultView.navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (closed || version !== cameraVersion) { next.getTracks().forEach(track => track.stop()); return; }
      stream = next; video.srcObject = stream; cameraArea.hidden = false; error.textContent = '';
      await video.play();
    } catch {
      if (!closed && version === cameraVersion) { stopCamera(); error.textContent = 'Không mở được camera. Vui lòng cấp quyền hoặc tải ảnh từ thiết bị.'; }
    } finally {
      if (!closed) cameraButton.disabled = submit.disabled;
    }
  });
  stopCameraButton.addEventListener('click', stopCamera);
  // Chuyển khung hình hiện tại thành tệp để dùng chung quy trình tải ảnh.
  capture.addEventListener('click', () => {
    if (!stream || !video.videoWidth || !video.videoHeight) { error.textContent = 'Camera chưa sẵn sàng. Vui lòng thử lại.'; return; }
    const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) { error.textContent = 'Không thể chụp ảnh trên thiết bị này.'; return; }
    context.drawImage(video, 0, 0); capture.disabled = true;
    canvas.toBlob(blob => {
      capture.disabled = false;
      if (closed || !stream) return;
      if (!blob) { error.textContent = 'Không thể chụp ảnh. Vui lòng thử lại.'; return; }
      addFiles([new document.defaultView.File([blob], 'anh-danh-gia.jpg', { type: 'image/jpeg' })]); stopCamera();
    }, 'image/jpeg', .9);
  });
  // Chặn gửi lặp và tải ảnh trước khi gửi mã tệp cùng số sao, nhận xét.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const checked = form.querySelector('input[name="rating"]:checked');
    const rating = Number(checked?.value); const text = comment.value.trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) { error.textContent = 'Vui lòng chọn từ 1 đến 5 sao.'; return; }
    if ([...text].length > 2000) { error.textContent = 'Nhận xét không vượt quá 2.000 ký tự.'; return; }
    if (chosen.length > 3 || chosen.some(file => !['image/jpeg','image/png'].includes(file.type) || file.size < 1 || file.size > 10000000)) { error.textContent = 'Chọn tối đa 3 ảnh PNG/JPG, mỗi ảnh không quá 10 MB.'; return; }
    stopCamera(); submit.disabled = true; close.disabled = true; cancel.disabled = true; picker.disabled = true; cameraButton.disabled = true;
    preview.querySelectorAll('button').forEach(button => { button.disabled = true; }); error.textContent = '';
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
    } finally { submit.disabled = false; close.disabled = false; cancel.disabled = false; picker.disabled = false; cameraButton.disabled = false; preview.querySelectorAll('button').forEach(button => { button.disabled = false; }); }
  });
  close.focus();
  return {close:dismiss};
}
