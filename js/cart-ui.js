/* Điểm nối giao diện giỏ; xử lý nằm trong js/cart/. */
(() => {
  "use strict";
  const ui = window.MemoriaCartUI;
  // Gọi qua ui.renderCartPage mỗi lần: trang giỏ theo tài khoản (server-cart.js) thay hàm này để không vẽ đè giỏ cũ.
  window.addEventListener("cartUpdated", () => ui.renderCartPage());
  window.addEventListener("storage", (event) => {
    if (
      event.key === (window.CART_STORAGE_KEY || "memoria_cart") ||
      event.key === null
    )
      // Giỏ đổi ở tab khác: trang giỏ theo tài khoản đọc lại từ server (onExternalCartChange).
      (ui.onExternalCartChange || ui.renderCartPage)();
  });

  document.addEventListener("DOMContentLoaded", () => {
    ui.initCartEvents();
    if (
      document.querySelector(
        "#detail-add-to-cart, #product-list, #featured-product-list",
      )
    ) {
      ui.prepareFeedback();
    }
    ui.renderCartPage();
  });
})();
