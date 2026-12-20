/* Memoria Lab: Sự kiện tăng/giảm, nhập số lượng, xóa dòng và xóa giỏ. */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  function initCartEvents() {
    const list = document.getElementById("cart-items-list");
    const clearButton = document.getElementById("btn-clear-cart");
    if (list) {
      list.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-cart-item-id]");
        if (!button) return;
        const id = button.dataset.cartItemId;
        const item = getCart().find((entry) => entry.cartItemId === id);
        if (!item) return;
        if (button.classList.contains("js-qty-increase"))
          updateCartItemQuantity(id, item.quantity + 1);
        else if (
          button.classList.contains("js-qty-decrease") &&
          item.quantity > 1
        )
          updateCartItemQuantity(id, item.quantity - 1);
        else if (button.classList.contains("js-remove-item"))
          removeCartItem(id);
      });
      list.addEventListener("change", (event) => {
        const input = event.target.closest(".js-qty-input");
        if (!input) return;
        const quantity = Number(input.value);
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
          api.renderCartPage();
          return;
        }
        updateCartItemQuantity(input.dataset.cartItemId, quantity);
      });
    }
    if (clearButton) clearButton.addEventListener("click", clearCart);
  }
  api.initCartEvents = initCartEvents;
})();
