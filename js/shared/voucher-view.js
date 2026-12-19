// Dùng chung cho giỏ hàng và thanh toán. Giá trị giảm do từng trang lấy từ server.
// wallet (tùy chọn, chỉ giỏ hàng dùng): { open, panel } – dòng "Mã giảm giá" thành nút sổ ra danh sách mã.
window.MemoriaVoucherView = function renderVoucherView({
  id, code = "", discount = null, guest = false, loading = false, error = "", escapeHtml, formatMoney, wallet = null,
}) {
  const applied = discount != null;
  const value = escapeHtml(code);
  const disabled = guest || loading;
  const icon = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6Z M9 16l6-8"/>
        <circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/>
      </svg>`;
  const label = wallet
    ? `<div class="cart-voucher__heading">
    <button type="button" class="cart-voucher__toggle" data-wallet-toggle${guest ? " disabled" : ""} aria-expanded="${wallet.open ? "true" : "false"}" aria-controls="${id}-wallet">
      ${icon}<span class="cart-voucher__toggle-title">Mã giảm giá</span>
      <svg class="cart-voucher__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    <button type="button" class="cart-voucher__expand" data-wallet-expand aria-haspopup="dialog"
      aria-label="Phóng to ví mã giảm giá" title="Phóng to ví mã giảm giá"${guest ? " disabled" : ""}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M4 4l6 6m10-6-6 6M4 20l6-6m10 6-6-6"/>
      </svg>
    </button>
    </div>
    <div class="cart-voucher__wallet" id="${id}-wallet"${wallet.open ? "" : " hidden"}>${wallet.panel || ""}</div>
    <label class="sr-only" for="${id}">Nhập mã giảm giá</label>`
    : `<label class="cart-voucher__label" for="${id}">
      ${icon}Mã giảm giá
    </label>`;
  return `<form class="cart-voucher${guest ? " cart-voucher--guest" : ""}${wallet ? " cart-voucher--wallet" : ""}" data-voucher-form novalidate>
    ${label}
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
