/* Memoria Lab: Danh sách giỏ, trạng thái rỗng và tổng hiển thị. */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  const { formatMoney } = window.MemoriaFormat;
  function renderCartPage() {
    api.syncHeaderCartIcon();
    const content = document.getElementById("cart-content");
    const empty = document.getElementById("cart-empty");
    const list = document.getElementById("cart-items-list");
    const totalQty = document.getElementById("summary-total-qty");
    const totalPrice = document.getElementById("summary-total-price");
    if (!content || !empty || !list) return;

    const summary = getCartSummary();
    if (!summary.items.length) {
      content.hidden = true;
      empty.hidden = false;
      list.replaceChildren();
      if (totalQty) totalQty.textContent = "0";
      if (totalPrice) totalPrice.textContent = formatMoney(0);
      return;
    }

    empty.hidden = true;
    content.hidden = false;
    list.innerHTML = summary.items.map(api.renderCartItem).join("");

    if (totalQty) totalQty.textContent = String(summary.totalQuantity);
    if (totalPrice) totalPrice.textContent = formatMoney(summary.totalPrice);
  }
  api.renderCartPage = renderCartPage;
})();
