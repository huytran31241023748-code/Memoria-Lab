/* Memoria Lab: Thông báo thêm giỏ, live region và khôi phục focus. */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  let showCartFeedback;
  function initCartFeedback() {
    const announcement = document.createElement("div");
    announcement.className = "cart-toast-announcement";
    announcement.setAttribute("role", "status");
    announcement.setAttribute("aria-atomic", "true");

    const toast = document.createElement("aside");
    toast.className = "cart-toast";
    toast.setAttribute("aria-label", "Thông báo giỏ hàng");
    toast.hidden = true;
    toast.innerHTML = `
      <div class="cart-toast__body">
        <p class="cart-toast__title"></p>
        <p class="cart-toast__message"></p>
        <a class="cart-toast__link" href="cart.html">Xem giỏ hàng</a>
      </div>
      <button class="cart-toast__close" type="button" aria-label="Đóng thông báo">×</button>`;
    document.body.append(announcement, toast);

    let trigger = null;
    toast.querySelector(".cart-toast__close").addEventListener("click", () => {
      const shouldRestoreFocus = toast.contains(document.activeElement);
      toast.hidden = true;
      announcement.textContent = "";
      if (shouldRestoreFocus && trigger?.isConnected)
        trigger.focus({ preventScroll: true });
    });

    const title = toast.querySelector(".cart-toast__title");
    const message = toast.querySelector(".cart-toast__message");
    const link = toast.querySelector(".cart-toast__link");
    return (success, productName, quantity, button, errorMessage) => {
      trigger = button;
      title.textContent = success
        ? "Đã thêm vào giỏ hàng"
        : "Chưa thể thêm vào giỏ";
      message.textContent = success
        ? `Đã thêm ${quantity} × ${productName} vào giỏ hàng.`
        : errorMessage || "Vui lòng thử lại.";
      link.hidden = !success;
      toast.dataset.state = success ? "success" : "error";
      toast.hidden = false;
      announcement.textContent = `${title.textContent}. ${message.textContent}`;
    };
  }

  window.addToCartWithFeedback = async (
    product,
    quantity,
    button,
    customization = {},
  ) => {
    if (button?.disabled) return false;
    if (button) button.disabled = true;
    let success = false;
    let errorMessage;
    try {
      const { optionCodes, optionLabels } = window.MemoriaCartOptions;
      const options = optionCodes(product, customization.options || {});
      const response = await fetch("/api/cart/items", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, quantity, options, personal_note: customization.personalNote || "" }),
      });
      if (response.status === 401) {
        success = window.addToCart(product.id, quantity, { ...customization, options: optionLabels(product, options) });
      } else {
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true) {
          throw new Error(payload?.error?.message || "Giỏ hàng chưa xác nhận đã lưu. Vui lòng thử lại.");
        }
        success = true;
      }
    } catch (error) {
      errorMessage = error.message;
    } finally {
      if (button) button.disabled = false;
    }
    showCartFeedback ||= initCartFeedback();
    showCartFeedback(success, product.name, quantity, button, errorMessage);
    return success;
  };

  function prepareFeedback() {
    showCartFeedback ||= initCartFeedback();
  }
  api.prepareFeedback = prepareFeedback;
})();
