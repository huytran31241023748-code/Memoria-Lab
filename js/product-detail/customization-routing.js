/* Memoria Lab: mở chế độ tải ảnh trong Studio từ chi tiết sản phẩm. */
(() => {
  "use strict";

  const PRODUCT_IDS = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
  const FIXED_LAYOUT_PRODUCTS = new Set([4, 6, 7, 8]);
  const STUDIO_PAGE = "studio.html";
  const ENTRY_KEY = "memoria:customization-entry";

  function getDestination(productId, currentUrl = window.location.href) {
    const id = Number(productId);
    if (!PRODUCT_IDS.has(id)) {
      throw new Error("Không xác định được luồng tùy chỉnh của sản phẩm.");
    }

    const destination = new URL(STUDIO_PAGE, currentUrl);
    destination.searchParams.set("product_id", String(id));
    destination.searchParams.set("source", "product-detail");
    if (FIXED_LAYOUT_PRODUCTS.has(id)) destination.searchParams.set("layout", "fixed");

    const current = new URL(currentUrl);
    for (const key of ["cart_item_id", "guest_cart_item_id"]) {
      const value = current.searchParams.get(key);
      if (value) destination.searchParams.set(key, value);
    }

    return { productId: id, url: destination.href, page: STUDIO_PAGE };
  }

  async function checkUploadEditor(destination) {
    const response = await fetch(new URL(destination.page, destination.url), { cache: "no-cache" });
    if (!response.ok) return false;
    // Cho phép triển khai trang chi tiết trong khi màn tải ảnh của Studio còn nằm trên PR riêng.
    const studio = new DOMParser().parseFromString(await response.text(), "text/html");
    return Boolean(studio.querySelector("#slot-list"));
  }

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
    checkUploadEditor,
    restoreEntry,
    ENTRY_KEY,
  });
})();
