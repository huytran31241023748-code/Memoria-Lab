/* Memoria Lab: Đọc, ghi giỏ localStorage và phát sự kiện. */
(() => {
  "use strict";
  const api = (window.MemoriaCart ||= {});
  const CART_STORAGE_KEY = "memoria_cart";
  function getCart() {
    try {
      if (
        window.MemoriaCartStorage &&
        typeof window.MemoriaCartStorage.load === "function"
      ) {
        return window.MemoriaCartStorage.load();
      }
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Memoria Lab: không đọc được giỏ hàng.", error);
      return [];
    }
  }

  function saveCart(cart) {
    try {
      if (
        window.MemoriaCartStorage &&
        typeof window.MemoriaCartStorage.save === "function"
      ) {
        return window.MemoriaCartStorage.save(cart);
      }
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      return true;
    } catch (error) {
      console.error("Memoria Lab: không lưu được giỏ hàng.", error);
      return false;
    }
  }

  function notifyCartUpdated(cart) {
    window.dispatchEvent(new CustomEvent("cartUpdated", { detail: { cart } }));
  }
  api.getCart = getCart;
  api.saveCart = saveCart;
  api.notifyCartUpdated = notifyCartUpdated;
})();
