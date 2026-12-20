/* Memoria Lab: Biểu tượng và số trên giỏ ở đầu trang (Quyên).
 * Số hiển thị = số DÒNG trong giỏ (mỗi sản phẩm/thiết kế khác nhau là một dòng), không theo số lượng,
 * không phụ thuộc dòng đã chọn hay đã hoàn thiện. Đã đăng nhập: dòng giỏ tài khoản + dòng còn ở giỏ trình duyệt.
 * Tự chạy trên mọi trang có nút giỏ ở đầu trang; chỉ cần một thẻ <script> trỏ tới file này.
 */
(() => {
  "use strict";
  const api = (window.MemoriaCartUI ||= {});
  const KEY = () => window.CART_STORAGE_KEY || "memoria_cart";
  let serverLines = null; // null: chưa biết hoặc chưa đăng nhập
  let fetching = null;

  function localLines() {
    try {
      const items = JSON.parse(window.localStorage.getItem(KEY()) || "[]");
      return Array.isArray(items) ? items.length : 0;
    } catch {
      return 0;
    }
  }

  function findButton() {
    return document.querySelector('.header-actions [aria-label*="Giỏ hàng"]');
  }

  function paint(total) {
    const button = findButton();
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
        if (!window.location.pathname.endsWith("cart.html")) window.location.href = "cart.html";
      });
    }
    badge.textContent = String(total);
    badge.hidden = total === 0;
    button.setAttribute("aria-label", `Giỏ hàng (${total} sản phẩm)`);
  }

  // Đọc số dòng giỏ tài khoản; chưa đăng nhập (401) thì chỉ đếm giỏ trình duyệt.
  function loadServerLines() {
    if (typeof fetch !== "function") return Promise.resolve();
    fetching ||= fetch("/api/cart", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } })
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => {
        const items = payload?.success === true ? payload.data?.items : null;
        serverLines = Array.isArray(items) ? items.length : null;
      })
      .catch(() => { /* mất mạng: giữ số cũ */ })
      .finally(() => { fetching = null; });
    return fetching;
  }

  function syncHeaderCartIcon() {
    paint((serverLines || 0) + localLines());
    if (!findButton()) return;
    loadServerLines().then(() => {
      if (api.syncHeaderCartIcon === syncHeaderCartIcon) paint((serverLines || 0) + localLines());
    });
  }
  api.syncHeaderCartIcon = syncHeaderCartIcon;
  // Trang giỏ ghi đè syncHeaderCartIcon bằng số dòng đang hiển thị; luôn gọi qua api để dùng bản mới nhất.
  const sync = () => api.syncHeaderCartIcon();

  // Thêm/sửa/xóa giỏ tài khoản ở bất kỳ trang nào (chi tiết sản phẩm, Studio…): cập nhật số ngay khi server nhận.
  const originalFetch = window.fetch;
  if (typeof originalFetch === "function" && !originalFetch.memoriaBadge) {
    const wrapped = function (input, init) {
      const result = originalFetch.apply(this, arguments);
      try {
        const url = typeof input === "string" ? input : input?.url || "";
        const method = String(init?.method || input?.method || "GET").toUpperCase();
        if (method !== "GET" && /\/api\/cart(\/|\?|$)/.test(url)) {
          result.then((response) => { if (response?.ok) setTimeout(sync, 0); }, () => {});
        }
      } catch { /* chỉ để đếm, không ảnh hưởng yêu cầu gốc */ }
      return result;
    };
    wrapped.memoriaBadge = true;
    window.fetch = wrapped;
  }

  window.addEventListener("cartUpdated", sync);
  window.addEventListener("pageshow", (event) => { if (event.persisted) sync(); });
  window.addEventListener("storage", (event) => { if (event.key === KEY() || event.key === null) sync(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync, { once: true });
  else sync();
})();
