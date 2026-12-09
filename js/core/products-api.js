/* Memoria Lab: client gọi API danh mục sản phẩm. */
(() => {
  "use strict";
  const base = "/api/products";
  async function request(url) {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin"
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success !== true) {
      const error = new Error(payload?.error?.message || "Không thể tải dữ liệu sản phẩm.");
      error.status = response.status;
      error.code = payload?.error?.code || "PRODUCT_API_ERROR";
      throw error;
    }
    return payload.data;
  }
  function list(filters = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    return request(params.size ? base + "?" + params.toString() : base);
  }
  function detail(productId) {
    return request(base + "/" + encodeURIComponent(productId));
  }
  window.MemoriaProductApi = Object.freeze({ list, detail });
})();
