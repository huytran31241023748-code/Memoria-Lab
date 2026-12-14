/* Memoria Lab: client gọi API danh mục sản phẩm. */
(() => {
  "use strict";
  const base = "/api/products";
  async function request(url, signal) {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      signal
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
  function list(filters = {}, options = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    return request(params.size ? base + "?" + params.toString() : base, options.signal);
  }
  function detail(productId, options = {}) {
    return request(base + "/" + encodeURIComponent(productId), options.signal);
  }
  function categories(options = {}) {
    return request(base + "/categories", options.signal);
  }
  function printLineTotal(firstPrice, additionalCopyPrice, quantity, surcharge = 0) {
    return Number(firstPrice) + Number(additionalCopyPrice ?? firstPrice) * (quantity - 1) + surcharge * quantity;
  }
  function renderPrice(element, product, format, surcharge = 0) {
    const price = Number(product.price);
    const original = Number(product.originalPrice);
    if (original <= price || !Number.isFinite(original)) {
      element.textContent = format(price + surcharge);
      return;
    }
    const previous = document.createElement("del");
    previous.className = "product-price-original";
    previous.textContent = format(original + surcharge);
    previous.setAttribute("aria-label", "Giá gốc " + previous.textContent);
    const current = document.createElement("span");
    current.className = "product-price-sale";
    current.textContent = format(price + surcharge);
    current.setAttribute("aria-label", "Giá khuyến mãi " + current.textContent);
    element.replaceChildren(previous, " ", current);
  }
  window.MemoriaProductApi = Object.freeze({ list, detail, categories, renderPrice, printLineTotal });
})();
