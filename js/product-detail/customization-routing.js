/* Memoria Lab: mọi sản phẩm bắt đầu cá nhân hóa tại trang chi tiết.
 * SP1/2/3/5 tiếp tục sang Studio sau khi ảnh đã được tải và xác minh.
 * SP4/6/7/8 giữ nguyên trang để hoàn thiện theo công cụ được bàn giao.
 */
(() => {
  "use strict";

  const STUDIO_PRODUCTS = Object.freeze([1, 2, 3, 5]);
  const PRODUCT_PAGE_PRODUCTS = Object.freeze([4, 6, 7, 8]);
  const PRODUCT_IDS = new Set([...STUDIO_PRODUCTS, ...PRODUCT_PAGE_PRODUCTS]);

  function getDestination(productId, currentUrl = window.location.href) {
    const id = Number(productId);
    if (!Number.isSafeInteger(id) || !PRODUCT_IDS.has(id)) {
      throw new Error("Không xác định được luồng tùy chỉnh của sản phẩm.");
    }

    const destination = new URL(currentUrl);
    destination.hash = "photo-customizer";

    return {
      productId: id,
      flow: "product-page",
      ready: true,
      page: destination.pathname.split("/").pop(),
      url: destination.href,
      nextStep: STUDIO_PRODUCTS.includes(id) ? "studio-after-upload" : "finish-on-product-page",
    };
  }

  const ENTRY_KEY = "memoria:customization-entry";

  function restoreEntry(productId, currentUrl = window.location.href) {
    const params = new URL(currentUrl).searchParams;
    let entry;
    try {
      entry = JSON.parse(window.sessionStorage.getItem(ENTRY_KEY));
    } catch {
      return;
    }
    if (entry?.product_id !== Number(productId)
      || entry.cart_item_id !== params.get("cart_item_id")
      || entry.guest_cart_item_id !== params.get("guest_cart_item_id")
      || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1) return;

    document.querySelector("#quantity").value = String(entry.quantity);
    document.querySelector("#personal-note").value =
      typeof entry.personal_note === "string" ? entry.personal_note.slice(0, 500) : "";
    for (const select of document.querySelectorAll("#detail-choices select")) {
      const value = entry.options?.[select.dataset.optionLabel || select.id];
      if (!Array.from(select.options).some(option => option.value === value)) continue;
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  window.MemoriaCustomizationRouting = Object.freeze({
    getDestination,
    restoreEntry,
    ENTRY_KEY,
    studioProducts: STUDIO_PRODUCTS,
    productPageProducts: PRODUCT_PAGE_PRODUCTS,
  });
})();
