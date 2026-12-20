/* Review công khai trong vị trí tích hợp của trang chi tiết sản phẩm. */
(() => {
  'use strict';
  const mount = document.querySelector('[data-review-mount]');
  if (!mount) return;
  const rawId = new URLSearchParams(window.location.search).get('id');
  const id = /^\d+$/.test(rawId || '') ? Number(rawId) : 0;
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) {
    mount.textContent = 'Không tìm thấy sản phẩm để tải đánh giá.';
    return;
  }
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = String(text);
    return element;
  };
  const format = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let page = 1;
  // Giữ riêng trạng thái đang tải, lỗi và danh sách rỗng. Trang hiện tại và thứ tự các đánh giá đi theo dữ liệu phản hồi.
  async function load() {
    mount.replaceChildren(node('p', 'review-notice', 'Đang tải đánh giá…'));
    try {
      const response = await fetch(`/api/reviews/products/${id}?page=${page}&limit=10`, { credentials: 'same-origin' });
      if (!response.ok) throw new Error('REVIEW_UNAVAILABLE');
      const payload = await response.json();
      const data = payload?.data;
      if (!payload?.success || !Array.isArray(data?.reviews) || !Number.isInteger(data.total) ||
          data.total < 0 || typeof data.average_rating !== 'number' || !Number.isFinite(data.average_rating)) throw new Error('REVIEW_INVALID');
      const fragment = document.createDocumentFragment();
      if (!data.total) fragment.append(node('p', 'review-notice', 'Chưa có đánh giá.'));
      else {
        fragment.append(node('p', 'review-summary', `★ ${format.format(data.average_rating)} / 5 · ${data.total} đánh giá`));
        for (const review of data.reviews) {
          if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5 || typeof review.comment !== 'string') continue;
          const article = node('article', 'product-review');
          article.append(node('strong', 'product-review__name', review.display_name || 'Khách hàng'),
            node('span', 'product-review__stars', `★ ${review.rating} / 5`),
            node('p', 'product-review__comment', review.comment));
          if (typeof review.admin_reply === 'string' && review.admin_reply) {
            article.append(node('p', 'product-review__reply', `Memoria Lab phản hồi: ${review.admin_reply}`));
          }
          if (Array.isArray(review.image_ids)) {
            const images = node('div', 'review-images');
            for (const fileId of review.image_ids.slice(0, 3)) {
              if (!Number.isSafeInteger(fileId) || fileId < 1) continue;
              const img = node('img'); img.src = `/api/reviews/images/${fileId}`;
              img.alt = 'Ảnh khách hàng đánh giá sản phẩm'; img.loading = 'lazy'; images.append(img);
            }
            if (images.childElementCount) article.append(images);
          }
          if (review.created_at) {
            const date = new Date(review.created_at);
            if (Number.isFinite(date.getTime())) article.append(node('time', 'product-review__date', new Intl.DateTimeFormat('vi-VN', {dateStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(date)));
          }
          fragment.append(article);
        }
        const nav = node('nav', 'product-review__pagination');
        nav.setAttribute('aria-label', 'Trang đánh giá');
        if (page > 1) {
          const prev = node('button', 'account-action', 'Trang trước');
          prev.type = 'button'; prev.addEventListener('click', () => { page--; load(); }); nav.append(prev);
        }
        if (page * 10 < data.total) {
          const next = node('button', 'account-action', 'Trang sau');
          next.type = 'button'; next.addEventListener('click', () => { page++; load(); }); nav.append(next);
        }
        if (nav.childElementCount) fragment.append(nav);
      }
      mount.replaceChildren(fragment);
    } catch {
      const message = node('p', 'review-notice', 'Không tải được đánh giá. Vui lòng thử lại.');
      message.setAttribute('role', 'status');
      const retry = node('button', 'account-action', 'Thử lại');
      retry.type = 'button'; retry.addEventListener('click', load);
      mount.replaceChildren(message, retry);
    }
  }
  load();
})();
