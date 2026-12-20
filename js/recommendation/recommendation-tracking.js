/* Memoria Lab – Vũ Huy: ghi lịch sử hành vi cho đề xuất trang chủ.
 * Sự kiện: view (chi tiết sản phẩm), search (form tìm kiếm của trang Sản phẩm), cart_add, wishlist_add.
 * Chỉ LẮNG NGHE sự kiện sẵn có của giỏ hàng (cartUpdated) và yêu thích (memoria:wishlist-change);
 * không sửa xử lý của các module đó. Chỉ gửi loại sự kiện + mã sản phẩm/từ khóa; danh tính do server
 * xác định từ phiên/cookie. Bật Global Privacy Control hoặc Do Not Track thì không gửi gì. */
(() => {
  "use strict";
  const ENDPOINT = "/api/recommendations/events";
  const CART_KEY = "memoria_cart";
  const sent = new Set();
  const optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1";

  function track(type, data = {}) {
    if (optedOut) return Promise.resolve(false);
    const key = type + ":" + (data.productId ?? String(data.searchTerm || "").toLowerCase());
    // Trong một lần mở trang không gửi lặp cùng sự kiện (server vẫn tự chống trùng theo cửa sổ thời gian).
    if (sent.has(key)) return Promise.resolve(false);
    sent.add(key);
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      keepalive: true,
      body: JSON.stringify({ eventType: type, ...data })
    }).then((response) => response.ok).catch(() => false);
  }

  function trackSearch(value) {
    const searchTerm = String(value || "").replace(/\s+/g, " ").trim().slice(0, 100);
    return searchTerm.length >= 2 ? track("search", { searchTerm }) : Promise.resolve(false);
  }

  function positiveId(value) {
    const raw = String(value ?? "").trim();
    return /^\d{1,9}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
  }

  // Giỏ hàng: so số lượng theo sản phẩm trước/sau mỗi lần cartUpdated; tăng lên = cart_add.
  function cartQuantities(cart) {
    const totals = new Map();
    for (const line of Array.isArray(cart) ? cart : []) {
      const id = positiveId(line?.productId ?? line?.id);
      if (id) totals.set(id, (totals.get(id) || 0) + (Number(line.quantity) || 1));
    }
    return totals;
  }
  function storedCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; }
  }
  let cartSnapshot = cartQuantities(storedCart());
  window.addEventListener("cartUpdated", (event) => {
    const next = cartQuantities(event.detail?.cart ?? storedCart());
    for (const [id, quantity] of next) {
      if (quantity > (cartSnapshot.get(id) || 0)) track("cart_add", { productId: id });
    }
    cartSnapshot = next;
  });

  // Yêu thích: ghi nhận nút chưa bật lúc bấm (pha capture vì nút chặn lan truyền),
  // chỉ gửi khi danh sách xác nhận đã bật (aria-pressed="true") sau memoria:wishlist-change.
  const pendingWishlist = new Set();
  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-wishlist-button]") : null;
    if (!button || button.getAttribute("aria-pressed") === "true") return;
    const id = positiveId(button.dataset.wishlistButton);
    if (id) pendingWishlist.add(id);
  }, true);
  document.addEventListener("memoria:wishlist-change", () => {
    for (const id of [...pendingWishlist]) {
      const button = document.querySelector(`[data-wishlist-button="${id}"][aria-pressed="true"]`);
      if (!button) continue;
      pendingWishlist.delete(id);
      track("wishlist_add", { productId: id });
    }
  });

  // Tìm kiếm: form của trang Sản phẩm (#product-search-form) — chỉ lắng nghe submit.
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== "product-search-form") return;
    trackSearch(form.querySelector("#product-search")?.value);
  });

  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(location.search);
    if (document.getElementById("product-search-form")) trackSearch(params.get("q"));
    if (/\/product-detail\.html$/.test(location.pathname)) {
      const productId = positiveId(params.get("id"));
      if (productId) track("view", { productId });
    }
  });

  window.MemoriaRecommendation = Object.freeze({ track, trackSearch });
})();
