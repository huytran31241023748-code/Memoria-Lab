// Quyên: khung tóm tắt đơn ở trang thanh toán – dòng giỏ, tiền hàng, giảm giá, phí giao, tổng.
// Mọi số đều lấy từ server (giỏ, phí giao, voucher); trình duyệt chỉ cộng trừ để hiển thị trước khi đặt.
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
export const formatVnd = (value) => money.format(Number(value) || 0);
export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

// totals: { subtotal, discountTotal, shippingFee (null = chưa chọn tỉnh), grandTotal (null nếu chưa đủ) }
export function computeTotals(cart, voucher, shippingFee) {
  const subtotal = Number(cart?.subtotal) || 0;
  const discountTotal = voucher ? Math.min(voucher.discountTotal, subtotal) : 0;
  const grandTotal = shippingFee === null || shippingFee === undefined ? null : subtotal - discountTotal + shippingFee;
  return { subtotal, discountTotal, shippingFee: shippingFee ?? null, grandTotal };
}

function thumbnails(item) {
  const parts = item.components?.length ? item.components : [item];
  const ids = parts.map(part => Number(part.preview_file_id)).filter(id => Number.isSafeInteger(id) && id > 0);
  const src = item.image_path ? ` src="${escapeHtml(item.image_path)}"` : "";
  const images = ids.length
    ? ids.map(id => `<img${src} data-preview-file="${id}" alt="">`).join("")
    : src ? `<img${src} alt="">` : "";
  return `<div class="checkout-line__images" aria-hidden="true">${images}</div>`;
}

export function renderCheckoutSummary(cart, totals, voucherCode = "", shippingHint = "Chọn địa chỉ để tính phí", linesExpanded = false) {
  const items = (cart?.items || []).map((item) => {
    const options = (item.options || []).map((o) => `${escapeHtml(o.option_label)}: ${escapeHtml(o.value_label)}`).join(" · ");
    const quantity = Number(item.quantity);
    const surcharge = Number(item.surcharge_per_unit ?? 0);
    const originalUnitPrice = Number(item.original_unit_price);
    const original = originalUnitPrice + Number(item.additional_copy_unit_price ?? originalUnitPrice) * (quantity - 1) + surcharge * quantity;
    const copyPricing = quantity > 1 && item.additional_copy_unit_price != null
      ? `<p class="checkout-line__meta">Bản đầu ${formatVnd(Number(item.unit_price) + surcharge)} + ${quantity - 1} bản thêm × ${formatVnd(Number(item.additional_copy_unit_price) + surcharge)}</p>`
      : "";
    const linePrice = item.original_unit_price == null ? formatVnd(item.line_total)
      : `<del class="product-price-original">${formatVnd(original)}</del> <span class="product-price-sale">${formatVnd(item.line_total)}</span>`;
    return `
      <li class="checkout-line">
        ${thumbnails(item)}
        <div class="checkout-line__info">
          <p class="checkout-line__name">${escapeHtml(item.product_name)}</p>
          ${options ? `<p class="checkout-line__meta">${options}</p>` : ""}
          ${copyPricing}
          ${item.components?.length ? '<p class="checkout-line__meta">Combo 2 thiết kế</p>' : ""}
        </div>
        <span class="checkout-line__qty">× ${quantity}</span>
        <span class="checkout-line__total">${linePrice}</span>
      </li>`;
  });
  // Hai dòng đầu luôn hiện. Các dòng còn lại vẫn nằm trong giỏ dùng để tính tiền và tạo đơn.
  const previewCount = 2;
  const extraItems = items.slice(previewCount);
  // Phân biệt chưa có báo phí với đơn đã được miễn phí vận chuyển.
  const fee = totals.shippingFee === null
    ? `<span class="checkout-shipping-hint">${escapeHtml(shippingHint)}</span>`
    : totals.shippingFee === 0 ? "Miễn phí" : formatVnd(totals.shippingFee);
  return `
    <div class="checkout-order-items">
      <ul class="checkout-lines">${items.slice(0, previewCount).join("")}</ul>
      ${extraItems.length ? `
        <details class="checkout-extra-lines"${linesExpanded ? " open" : ""}>
          <summary>
            <span class="checkout-lines-more">Xem thêm ${extraItems.length} sản phẩm</span>
            <span class="checkout-lines-less">Thu gọn danh sách</span>
          </summary>
          <ul class="checkout-lines">${extraItems.join("")}</ul>
        </details>` : ""}
    </div>
    <div id="checkout-voucher" class="checkout-voucher"></div>
    <dl class="cart-summary__list">
      <div class="cart-summary__row"><dt>Tổng tiền sản phẩm</dt><dd>${formatVnd(totals.subtotal)}</dd></div>
      <div class="cart-summary__row cart-summary__row--discount"><dt>Giảm giá${voucherCode ? " (" + escapeHtml(voucherCode) + ")" : ""}</dt><dd>${totals.discountTotal ? "−" : ""}${formatVnd(totals.discountTotal)}</dd></div>
      <div class="cart-summary__row"><dt>Phí vận chuyển</dt><dd>${fee}</dd></div>
      <div class="cart-summary__row cart-summary__row--total"><dt>Tổng thanh toán</dt>
        <dd>${totals.grandTotal === null ? "—" : formatVnd(totals.grandTotal)}</dd></div>
    </dl>`;
}
