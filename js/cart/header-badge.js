/* Memoria Lab: Biểu tượng và số lượng giỏ ở đầu trang. */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  function syncHeaderCartIcon() {
    const button = document.querySelector(
      '.header-actions [aria-label*="Giỏ hàng"]',
    );
    if (!button) return;
    let badge = button.querySelector(".cart-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "cart-badge";
      badge.id = "header-cart-count";
      badge.setAttribute("aria-live", "polite");
      button.appendChild(badge);
    }
    if (button.tagName === "BUTTON" && !button.dataset.cartNavBound) {
      button.dataset.cartNavBound = "true";
      button.addEventListener("click", () => {
        if (!window.location.pathname.endsWith("cart.html"))
          window.location.href = "cart.html";
      });
    }
    const { totalQuantity } = getCartSummary();
    badge.textContent = String(totalQuantity);
    badge.hidden = totalQuantity === 0;
    button.setAttribute("aria-label", `Giỏ hàng (${totalQuantity} sản phẩm)`);
  }
  api.syncHeaderCartIcon = syncHeaderCartIcon;
})();
