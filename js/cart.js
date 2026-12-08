/* Điểm nối giỏ hiện có; xử lý nằm trong js/cart/. */
(() => {
  "use strict";
  const cart = window.MemoriaCart;
  window.CART_STORAGE_KEY = "memoria_cart";
  window.getCart = cart.getCart;
  window.saveCart = cart.saveCart;
  window.addToCart = cart.addToCart;
  window.updateCartQuantity = cart.updateCartQuantity;
  window.updateCartItemQuantity = cart.updateCartItemQuantity;
  window.removeFromCart = cart.removeFromCart;
  window.removeCartItem = cart.removeCartItem;
  window.clearCart = cart.clearCart;
  window.getCartSummary = cart.getCartSummary;
})();
