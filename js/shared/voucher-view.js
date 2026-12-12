// Dùng chung cho giỏ hàng và thanh toán. Giá trị giảm do từng trang lấy từ server.
window.MemoriaVoucherView = function renderVoucherView({
  id, code = "", discount = null, guest = false, loading = false, error = "", escapeHtml, formatMoney,
}) {
  const applied = discount != null;
  const value = escapeHtml(code);
  const disabled = guest || loading;
  return `<form class="cart-voucher${guest ? " cart-voucher--guest" : ""}" data-voucher-form novalidate>
    <label class="cart-voucher__label" for="${id}">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6Z M9 16l6-8"/>
        <circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/>
      </svg>Mã giảm giá
    </label>
    <div class="cart-voucher__row">
      <input id="${id}" class="cart-voucher__input" name="code" placeholder="Mã giảm giá" maxlength="64" autocomplete="off"
        value="${value}" ${disabled ? "disabled" : ""}
        ${error ? 'aria-invalid="true" aria-describedby="cart-voucher-error"' : ""}>
      ${applied
        ? '<button type="button" class="cart-voucher__apply" data-voucher-remove>Gỡ</button>'
        : `<button type="submit" class="cart-voucher__apply" ${disabled ? "disabled" : ""}>${loading ? "Đang kiểm tra…" : "Áp dụng"}</button>`}
    </div>
    ${applied ? `<div class="cart-voucher__success" role="status">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>
      </svg>
      <strong>Đã áp dụng ${value}</strong><span>−${formatMoney(discount)}</span>
    </div>` : ""}
    ${error ? `<p class="cart-voucher__error" id="cart-voucher-error" role="alert">${escapeHtml(error)}</p>` : ""}
  </form>`;
};

window.MemoriaVoucherView.refreshWhileEditing = (input, render) => {
  const { selectionStart, selectionEnd, selectionDirection, ownerDocument } = input;
  const focused = ownerDocument.activeElement === input;
  render();
  const next = ownerDocument.getElementById(input.id);
  if (focused && next) {
    next.focus({ preventScroll: true });
    next.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  }
};
