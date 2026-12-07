/* Memoria Lab: Tổng số lượng và tổng tiền hiển thị của bản nền. */
(() => {
  "use strict";
  const api = (window.MemoriaCart ||= {});
  const { getCart } = api;
  function getCartSummary() {
    const items = getCart().map((item) => ({
      ...item,
      subtotal: Number(item.price) * Number(item.quantity),
    }));
    return {
      items,
      totalQuantity: items.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0,
      ),
      totalPrice: items.reduce((sum, item) => sum + item.subtotal, 0),
    };
  }
  api.getCartSummary = getCartSummary;
})();
