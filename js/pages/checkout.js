// Điểm vào trang checkout.html và order-result.html; các phần được thực hiện trong js/checkout/.
import { mountCheckout, mountOrderResult } from "../checkout/index.js";
export * from "../checkout/index.js";

if (typeof document !== "undefined") {
  // Nút giỏ ở đầu trang dẫn về cart.html (các trang này không nạp script giỏ trình duyệt cũ).
  const bindCartButton = () => {
    const button = document.querySelector('.header-actions [aria-label*="Giỏ hàng"]');
    if (button && button.tagName === "BUTTON") button.addEventListener("click", () => { window.location.href = "cart.html"; });
  };
  const start = () => {
    bindCartButton();
    mountCheckout(document);
    mountOrderResult(document);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}
