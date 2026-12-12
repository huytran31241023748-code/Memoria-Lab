/* Memoria Lab: HTML hiển thị một dòng giỏ và nội dung cá nhân hóa. */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  const { formatMoney, escapeHtml } = window.MemoriaFormat;
  function renderCartItem(item) {
    const id = escapeHtml(item.cartItemId);
    const productId = escapeHtml(item.productId);
    const name = escapeHtml(item.name);
    const image = escapeHtml(item.image);
    const options =
      item.options && typeof item.options === "object"
        ? Object.entries(item.options)
        : [];
    const optionMarkup = options
      .map(
        ([label, value]) =>
          `<li><span>${escapeHtml(label)}:</span> ${escapeHtml(value)}</li>`,
      )
      .join("");
    const noteMarkup = item.personalNote
      ? `<p class="cart-item__note"><strong>Ghi chú:</strong> ${escapeHtml(item.personalNote)}</p>`
      : "";
    const product = (window.products || []).find(value => String(value.id) === String(item.productId));
    const requiresPhotos = Array.isArray(product?.photoUploadGroups) && product.photoUploadGroups.length > 0;
    const photoStatusMarkup = requiresPhotos
      ? `<p class="cart-item__status">Chưa có ảnh · ${product.photoUploadGroups.reduce((sum, group) => sum + (Number(group.count) || 0), 0)} ảnh cần bổ sung</p><a class="text-link" href="product-detail.html?id=${encodeURIComponent(item.productId)}&guest_cart_item_id=${encodeURIComponent(item.cartItemId)}">Bổ sung ảnh</a>`
      : "";
    const customizationMarkup =
      optionMarkup || noteMarkup || photoStatusMarkup
        ? `<div class="cart-item__customization">${optionMarkup ? `<ul>${optionMarkup}</ul>` : ""}${noteMarkup}${photoStatusMarkup}</div>`
        : "";
    return `
        <li class="cart-item" data-cart-item-id="${id}">
          <div class="cart-item__info">
            <a class="cart-item__thumb-link" href="product-detail.html?id=${productId}" aria-label="Xem chi tiết ${name}">
              <img class="cart-item__thumb" src="${image}" alt="${name}" width="76" height="95" loading="lazy" decoding="async">
            </a>
            <div class="cart-item__meta">
              <h3 class="cart-item__name"><a href="product-detail.html?id=${productId}">${name}</a></h3>
              ${customizationMarkup}
            </div>
          </div>
          <div class="cart-item__price"><span class="cart-item__mobile-label">Đơn giá:</span><span>${formatMoney(item.price)}</span></div>
          <div class="cart-item__qty">
            <div class="qty-control" role="group" aria-label="Số lượng của ${name}">
              <button type="button" class="qty-btn js-qty-decrease" data-cart-item-id="${id}" aria-label="Giảm số lượng ${name}" ${item.quantity <= 1 ? "disabled" : ""}>−</button>
              <input type="number" class="qty-input js-qty-input" data-cart-item-id="${id}" value="${item.quantity}" min="1" step="1" inputmode="numeric" aria-label="Số lượng ${name}">
              <button type="button" class="qty-btn js-qty-increase" data-cart-item-id="${id}" aria-label="Tăng số lượng ${name}">+</button>
            </div>
          </div>
          <div class="cart-item__subtotal"><span class="cart-item__mobile-label">Thành tiền:</span><span>${formatMoney(item.subtotal)}</span></div>
          <div class="cart-item__remove"><button type="button" class="btn-remove js-remove-item" data-cart-item-id="${id}" aria-label="Xóa ${name} khỏi giỏ hàng">✕</button></div>
        </li>`;
  }
  api.renderCartItem = renderCartItem;
})();
