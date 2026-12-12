/* Điểm đánh giá công khai; không can thiệp tính giá sản phẩm. */
(() => {
  'use strict';
  const cache = new Map();
  const formatter = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function summary(id) {
    if (!cache.has(id)) {
      const pending = fetch(`/api/reviews/products/${id}?limit=1`, { credentials: 'same-origin' })
        .then(response => { if (!response.ok) throw new Error('REVIEW_UNAVAILABLE'); return response.json(); })
        .then(payload => {
          const data = payload?.data;
          if (!payload?.success || !Number.isInteger(data?.review_count) || data.review_count < 0 ||
              typeof data.average_rating !== 'number' || !Number.isFinite(data.average_rating) ||
              data.average_rating < 0 || data.average_rating > 5) throw new Error('REVIEW_INVALID');
          return data;
        }).catch(error => { cache.delete(id); throw error; });
      cache.set(id, pending);
    }
    return cache.get(id);
  }

  function attach(price, rawId, detail = false) {
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647 || price.dataset.ratingMounted) return;
    price.dataset.ratingMounted = 'true';
    const rating = document.createElement('span');
    rating.className = 'product-rating';
    rating.setAttribute('role', 'status');
    rating.textContent = 'Đang tải đánh giá…';
    if (detail) {
      price.classList.add('product-price--with-rating');
      price.insertAdjacentElement('afterend', rating);
    } else price.append(' ', rating);
    summary(id).then(data => {
      rating.textContent = data.review_count ? `★ ${formatter.format(data.average_rating)}` : 'Chưa có đánh giá';
      if (data.review_count) rating.setAttribute('aria-label', `${formatter.format(data.average_rating)} trên 5 sao, ${data.review_count} đánh giá`);
    }).catch(() => { rating.textContent = 'Không tải được đánh giá'; });
  }

  function start() {
    const scan = () => {
      document.querySelectorAll('.product-card[data-product-id]').forEach(card => {
        const price = card.querySelector('.product-card__price');
        if (price) attach(price, card.dataset.productId);
      });
      const price = document.querySelector('.product-info .product-price');
      if (price) attach(price, new URLSearchParams(window.location.search).get('id'), true);
    };
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
